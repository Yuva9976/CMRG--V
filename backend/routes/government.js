const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ─── Multer Setup for Sanction Order Uploads ──────────────────────────────────
const uploadDir = path.join(__dirname, '..', 'uploads', 'sanction_orders');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'sanction-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        if (path.extname(file.originalname).toLowerCase() === '.pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only .pdf files are allowed for Sanction Orders.'));
        }
    }
});

// ─── Auto-migration: create tables if missing ─────────────────────────────────
(async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS government_decisions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id INT NOT NULL,
                decision ENUM('Approve', 'Reject') NOT NULL,
                comments TEXT,
                sanction_order_url VARCHAR(255),
                decision_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_proposal (proposal_id),
                UNIQUE KEY uq_decision_proposal (proposal_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log('\u2705  government_decisions table ready.');
    } catch (e) {
        console.warn('[government] Auto-migration warning:', e.message);
    }
})();

// ─── GET /api/government/proposals ────────────────────────────────────────────
// Fetch proposals that have completed Screening
router.get('/proposals', authMiddleware, roleMiddleware(['Government_Committee']), async (req, res, next) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                p.id,
                p.title,
                p.type AS proposal_type,
                p.discipline,
                p.budget_total,
                p.status,
                u.name AS pi_name,
                -- Expert Scores
                ee.innovation_score AS expert_innovation,
                ee.feasibility_score AS expert_feasibility,
                ee.budget_score AS expert_budget,
                ee.final_recommendation AS expert_recommendation,
                -- Screening Scores
                sc.average_score AS screening_average,
                -- Govt Decision
                gd.decision,
                gd.sanction_order_url
            FROM proposals p
            LEFT JOIN users u ON u.id = p.user_id
            LEFT JOIN expert_evaluations ee ON ee.proposal_id = p.id
            LEFT JOIN screening_scores sc ON sc.proposal_id = p.id
            LEFT JOIN government_decisions gd ON gd.proposal_id = p.id
            WHERE p.status IN ('Screening_Complete', 'Ongoing', 'Rejected', 'Approved')
            ORDER BY p.created_at DESC`
        );

        res.json({ success: true, data: rows });
    } catch (err) {
        next(err);
    }
});

// ─── POST /api/government/proposals/:id/decision ──────────────────────────────
// Submit final decision and conditionally upload Sanction Order
router.post('/proposals/:id/decision', authMiddleware, roleMiddleware(['Government_Committee']), upload.single('sanction_order_pdf'), async (req, res, next) => {
    const proposalId = parseInt(req.params.id, 10);
    const { decision, comments } = req.body;

    if (!decision || !['Approve', 'Reject'].includes(decision)) {
        return res.status(400).json({ success: false, error: 'Valid decision (Approve or Reject) is required.' });
    }

    let sanctionUrl = null;
    if (req.file) {
        sanctionUrl = '/uploads/sanction_orders/' + req.file.filename;
    }

    if (decision === 'Approve' && !sanctionUrl) {
        return res.status(400).json({ success: false, error: 'Sanction Order PDF is required for Approval.' });
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Ensure status allows transition (needs Ongoing in proposals.status ENUM)
        // If the ALTER script failed previously, this query might fail. We assume Ongoing exists from earlier plan.
        const targetStatus = decision === 'Approve' ? 'Ongoing' : 'Rejected';

        // Upsert decision
        await conn.query(`
            INSERT INTO government_decisions (proposal_id, decision, comments, sanction_order_url)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                decision = VALUES(decision),
                comments = VALUES(comments),
                sanction_order_url = COALESCE(VALUES(sanction_order_url), sanction_order_url)
        `, [proposalId, decision, comments || null, sanctionUrl]);

        // Update proposal status
        await conn.query(`
            UPDATE proposals 
            SET status = ? 
            WHERE id = ? AND status IN ('Screening_Complete', 'Ongoing', 'Rejected', 'Approved')
        `, [targetStatus, proposalId]);

        await conn.commit();

        res.json({ success: true, message: `Proposal marked as ${targetStatus}.`, sanction_order_url: sanctionUrl });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
