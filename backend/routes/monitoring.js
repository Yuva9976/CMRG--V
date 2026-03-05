const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads/reports');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer generic config for reports
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed for reports/soe'), false);
        }
    }
});

// Auto-migration for required tables
async function migrateMonitoringTables() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS project_reports (
                id INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id INT NOT NULL,
                quarter INT NOT NULL,
                qpr_url VARCHAR(255) NOT NULL,
                soe_url VARCHAR(255) NOT NULL,
                expenditure_amount DECIMAL(15,2) DEFAULT 0.00,
                submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_proposal (proposal_id)
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS project_reviews (
                id INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id INT NOT NULL,
                year INT NOT NULL,
                remarks TEXT NOT NULL,
                reviewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_proposal (proposal_id)
            )
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS project_closeouts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id INT NOT NULL,
                patents_generated INT DEFAULT 0,
                products_developed INT DEFAULT 0,
                completion_report_url VARCHAR(255),
                closed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY uq_closeout (proposal_id)
            )
        `);
        console.log("✅ Monitoring tables (reports, reviews, closeouts) ready.");
    } catch (err) {
        console.error("❌ Error migrating monitoring tables:", err);
    }
}
migrateMonitoringTables();

// ==========================================
// APPLICANT ROUTES (Monitoring)
// ==========================================

// GET /api/monitoring/applicant/projects
router.get('/applicant/projects', authMiddleware, roleMiddleware(['Faculty_PI', 'Student_PI']), async (req, res) => {
    try {
        const userId = req.user.id;

        // Fetch proposals and their reports
        const [projects] = await pool.query(`
            SELECT p.id, p.title, p.status, p.budget, d.decision_date
            FROM proposals p
            LEFT JOIN government_decisions d ON p.id = d.proposal_id
            WHERE p.user_id = ? AND p.status IN ('Ongoing', 'Completed')
        `, [userId]);

        for (let proj of projects) {
            const [reports] = await pool.query(`
                SELECT quarter, qpr_url, soe_url, expenditure_amount, submitted_at 
                FROM project_reports WHERE proposal_id = ? ORDER BY quarter ASC
            `, [proj.id]);
            proj.reports = reports;
            proj.current_quarter = reports.length + 1;
        }

        res.json({ success: true, projects });
    } catch (error) {
        console.error("Error fetching applicant projects:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// POST /api/monitoring/applicant/projects/:id/reports
router.post('/applicant/projects/:id/reports', authMiddleware, roleMiddleware(['Faculty_PI', 'Student_PI']), upload.fields([
    { name: 'qpr_pdf', maxCount: 1 },
    { name: 'soe_pdf', maxCount: 1 }
]), async (req, res) => {
    try {
        const { id } = req.params;
        const { quarter, expenditure_amount } = req.body;

        const qpr_url = req.files['qpr_pdf'] ? `/uploads/reports/${req.files['qpr_pdf'][0].filename}` : null;
        const soe_url = req.files['soe_pdf'] ? `/uploads/reports/${req.files['soe_pdf'][0].filename}` : null;

        if (!qpr_url || !soe_url) {
            return res.status(400).json({ success: false, message: 'Both QPR and SoE PDFs are required' });
        }

        await pool.query(
            `INSERT INTO project_reports (proposal_id, quarter, qpr_url, soe_url, expenditure_amount) VALUES (?, ?, ?, ?, ?)`,
            [id, quarter, qpr_url, soe_url, expenditure_amount || 0]
        );

        res.json({ success: true, message: 'Report submitted successfully' });
    } catch (error) {
        console.error("Error submitting report:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});


// ==========================================
// ADMIN ROUTES (Monitoring)
// ==========================================

// GET /api/monitoring/admin/projects
router.get('/admin/projects', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
    try {
        const [projects] = await pool.query(`
            SELECT 
                p.id, p.title, p.budget, p.status, u.name as pi_name, d.decision_date,
                COALESCE(SUM(pr.expenditure_amount), 0) AS total_expended
            FROM proposals p
            JOIN users u ON p.user_id = u.id
            LEFT JOIN government_decisions d ON p.id = d.proposal_id
            LEFT JOIN project_reports pr ON p.id = pr.proposal_id
            WHERE p.status IN ('Ongoing')
            GROUP BY p.id
        `);

        // Embed reviews
        for (let proj of projects) {
            const [reviews] = await pool.query(`SELECT year, remarks, reviewed_at FROM project_reviews WHERE proposal_id = ? ORDER BY year DESC`, [proj.id]);
            proj.reviews = reviews;
        }

        res.json({ success: true, projects });
    } catch (error) {
        console.error("Error fetching admin projects:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// POST /api/monitoring/admin/projects/:id/review
router.post('/admin/projects/:id/review', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
    try {
        const { id } = req.params;
        const { year, remarks } = req.body;

        await pool.query(`INSERT INTO project_reviews (proposal_id, year, remarks) VALUES (?, ?, ?)`, [id, year, remarks]);
        res.json({ success: true, message: 'Annual review saved' });
    } catch (error) {
        console.error("Error saving review:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// POST /api/monitoring/admin/projects/:id/closeout
router.post('/admin/projects/:id/closeout', authMiddleware, roleMiddleware(['Admin']), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params;
        const { patents_generated, products_developed } = req.body;

        // Save closeout stats
        await connection.query(
            `INSERT INTO project_closeouts (proposal_id, patents_generated, products_developed) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE patents_generated=VALUES(patents_generated), products_developed=VALUES(products_developed)`,
            [id, patents_generated || 0, products_developed || 0]
        );

        // Update status to 'Completed'
        await connection.query(`UPDATE proposals SET status = 'Completed' WHERE id = ?`, [id]);

        await connection.commit();
        res.json({ success: true, message: 'Project successfully closed out' });
    } catch (error) {
        await connection.rollback();
        console.error("Error in project closeout:", error);
        res.status(500).json({ success: false, error: error.message });
    } finally {
        connection.release();
    }
});

// ==========================================
// PUBLIC ROUTES (Success Stories)
// ==========================================

// GET /api/monitoring/success-stories
router.get('/success-stories', async (req, res) => {
    try {
        const [stories] = await pool.query(`
            SELECT 
                p.id, p.title, p.discipline, u.name as pi_name, 
                c.patents_generated, c.products_developed, c.closed_at
            FROM proposals p
            JOIN users u ON p.user_id = u.id
            JOIN project_closeouts c ON p.id = c.proposal_id
            WHERE p.status = 'Completed'
            ORDER BY c.closed_at DESC
        `);
        res.json({ success: true, stories });
    } catch (error) {
        console.error("Error fetching success stories:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
