const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ─── Multer Setup for PPT Uploads ──────────────────────────────────────────────
const uploadDir = path.join(__dirname, '..', 'uploads', 'screening_ppts');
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
        cb(null, 'ppt-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.ppt', '.pptx', '.pdf'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedExtensions.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only .ppt, .pptx, or .pdf files are allowed for presentations.'));
        }
    }
});

// ─── Auto-migration: create tables if missing ─────────────────────────────────
(async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS screening_schedules (
                id INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id INT NOT NULL,
                meeting_date DATETIME NOT NULL,
                meeting_link VARCHAR(255),
                ppt_url VARCHAR(255),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_proposal (proposal_id),
                UNIQUE KEY uq_schedule_proposal (proposal_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS screening_scores (
                id INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id INT NOT NULL,
                member1_score DECIMAL(4,2) NOT NULL,
                member2_score DECIMAL(4,2) NOT NULL,
                member3_score DECIMAL(4,2) NOT NULL,
                member4_score DECIMAL(4,2) NOT NULL,
                average_score DECIMAL(4,2) NOT NULL,
                comments TEXT,
                evaluated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_proposal (proposal_id),
                UNIQUE KEY uq_score_proposal (proposal_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log('\u2705  screening_schedules & screening_scores tables ready.');
    } catch (e) {
        console.warn('[screening] Auto-migration warning:', e.message);
    }
})();

// ─── GET /api/screening/proposals ─────────────────────────────────────────────
// Fetch proposals that have completed Expert Review
router.get('/proposals', authMiddleware, roleMiddleware(['Screening_Committee']), async (req, res, next) => {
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
                -- Schedule info if exists
                ss.meeting_date,
                ss.meeting_link,
                ss.ppt_url,
                -- Score info if exists
                sc.id AS score_id,
                sc.member1_score,
                sc.member2_score,
                sc.member3_score,
                sc.member4_score,
                sc.average_score,
                sc.comments
            FROM proposals p
            LEFT JOIN users u ON u.id = p.user_id
            LEFT JOIN screening_schedules ss ON ss.proposal_id = p.id
            LEFT JOIN screening_scores sc ON sc.proposal_id = p.id
            WHERE p.status IN ('Expert_Review_Complete', 'Screening_Complete', 'Approved', 'Rejected')
            ORDER BY p.created_at DESC`
        );

        res.json({ success: true, data: rows });
    } catch (err) {
        next(err);
    }
});

// ─── POST /api/screening/proposals/:id/schedule ───────────────────────────────
// Schedule presentation and upload PPT
router.post('/proposals/:id/schedule', authMiddleware, roleMiddleware(['Screening_Committee']), upload.single('ppt_file'), async (req, res, next) => {
    const proposalId = parseInt(req.params.id, 10);
    const { meeting_date, meeting_link } = req.body;

    if (!meeting_date) {
        return res.status(400).json({ success: false, error: 'Meeting date is required.' });
    }

    let pptUrl = null;
    if (req.file) {
        pptUrl = '/uploads/screening_ppts/' + req.file.filename;
    }

    try {
        // Upsert schedule
        const query = `
            INSERT INTO screening_schedules (proposal_id, meeting_date, meeting_link, ppt_url)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                meeting_date = VALUES(meeting_date),
                meeting_link = VALUES(meeting_link),
                ppt_url = COALESCE(VALUES(ppt_url), ppt_url) -- Keep existing if no new file is uploaded
        `;
        await pool.query(query, [proposalId, meeting_date, meeting_link || null, pptUrl]);

        res.json({ success: true, message: 'Schedule and presentation details saved successfully.', ppt_url: pptUrl });
    } catch (err) {
        next(err);
    }
});

// ─── POST /api/screening/proposals/:id/score ──────────────────────────────────
// Submit combined scores and calculate average
router.post('/proposals/:id/score', authMiddleware, roleMiddleware(['Screening_Committee']), async (req, res, next) => {
    const proposalId = parseInt(req.params.id, 10);
    const { member1_score, member2_score, member3_score, member4_score, comments = '' } = req.body;

    if (member1_score === undefined || member2_score === undefined || member3_score === undefined || member4_score === undefined) {
        return res.status(400).json({ success: false, error: 'Scores from all 4 members are required.' });
    }

    const m1 = parseFloat(member1_score);
    const m2 = parseFloat(member2_score);
    const m3 = parseFloat(member3_score);
    const m4 = parseFloat(member4_score);

    if ([m1, m2, m3, m4].some(s => isNaN(s) || s < 0 || s > 10)) {
        return res.status(400).json({ success: false, error: 'Scores must be valid numbers between 0 and 10.' });
    }

    const averageScore = ((m1 + m2 + m3 + m4) / 4).toFixed(2);

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Upsert scores
        await conn.query(
            `INSERT INTO screening_scores 
                (proposal_id, member1_score, member2_score, member3_score, member4_score, average_score, comments)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                member1_score = VALUES(member1_score),
                member2_score = VALUES(member2_score),
                member3_score = VALUES(member3_score),
                member4_score = VALUES(member4_score),
                average_score = VALUES(average_score),
                comments = VALUES(comments),
                evaluated_at = CURRENT_TIMESTAMP`,
            [proposalId, m1, m2, m3, m4, averageScore, comments]
        );

        // Update proposal status visually
        await conn.query(
            `UPDATE proposals SET status = 'Screening_Complete' WHERE id = ? AND status IN ('Expert_Review_Complete', 'Screening_Complete')`,
            [proposalId]
        );

        await conn.commit();

        res.json({ success: true, message: 'Screening scores saved and average calculated.', average_score: averageScore });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
