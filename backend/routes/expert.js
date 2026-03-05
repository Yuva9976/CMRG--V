// routes/expert.js
// Expert endpoints:
//   GET  /api/expert/proposals              – list proposals assigned to this expert
//   POST /api/expert/proposals/:id/evaluate – submit evaluation scores

const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');

// ─── Auto-migration: create expert_evaluations table if missing ───────────────
(async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS expert_evaluations (
                id                   INT AUTO_INCREMENT PRIMARY KEY,
                proposal_id          INT NOT NULL,
                expert_id            INT NOT NULL DEFAULT 1,
                innovation_score     TINYINT NOT NULL,
                feasibility_score    TINYINT NOT NULL,
                budget_score         TINYINT NOT NULL,
                final_recommendation ENUM('Recommended','Not_Recommended','Needs_Revision') NOT NULL,
                comments             TEXT,
                evaluated_at         DATETIME,
                INDEX idx_proposal (proposal_id),
                UNIQUE KEY uq_expert_proposal (expert_id, proposal_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        console.log('\u2705  expert_evaluations table ready.');
    } catch (e) {
        console.warn('[expert] Auto-migration warning:', e.message);
    }
})();


// ─── GET /proposals ────────────────────────────────────────────────
// In production, expert_id would come from a JWT or session.
// For now we accept ?expert_id=<n> (or default to 1 for demo).

router.get('/proposals', authMiddleware, roleMiddleware(['Expert']), async (req, res, next) => {
    try {
        const expertId = req.user.id;

        // Fetch proposals that are Under_Expert_Review (or already have an evaluation by this expert)
        // and were assigned to this expert (or all, in demo mode when no assignments table exists).
        const [rows] = await pool.query(
            `SELECT
                p.id,
                p.title,
                p.type            AS proposal_type,
                p.discipline,
                p.abstract,
                p.budget_total,
                p.status,
                p.created_at,
                u.name            AS pi_name,
                u.email           AS pi_email,
                -- existing evaluation if any
                e.id              AS eval_id,
                e.innovation_score,
                e.feasibility_score,
                e.budget_score,
                e.final_recommendation,
                e.comments,
                e.evaluated_at
            FROM proposals p
            LEFT JOIN users u  ON u.id = p.user_id
            LEFT JOIN expert_evaluations e
                   ON e.proposal_id = p.id AND e.expert_id = ?
            WHERE p.status IN ('Under_Expert_Review', 'Expert_Review_Complete', 'Approved', 'Rejected')
            ORDER BY p.created_at DESC`,
            [expertId]
        );

        res.json({ success: true, data: rows });
    } catch (err) {
        next(err);
    }
});

// ─── POST /proposals/:id/evaluate ──────────────────────────────────

router.post('/proposals/:id/evaluate', authMiddleware, roleMiddleware(['Expert']), async (req, res, next) => {
    const proposalId = parseInt(req.params.id, 10);
    const expert_id = req.user.id;
    const {
        innovation_score,
        feasibility_score,
        budget_score,
        final_recommendation,
        comments = '',
    } = req.body;

    // Validate required fields
    if (!innovation_score || !feasibility_score || !budget_score || !final_recommendation) {
        return res.status(400).json({
            success: false,
            error: 'All evaluation fields are required.',
        });
    }

    const inno = parseInt(innovation_score, 10);
    const feas = parseInt(feasibility_score, 10);
    const budg = parseInt(budget_score, 10);

    if ([inno, feas, budg].some(v => v < 1 || v > 10)) {
        return res.status(400).json({
            success: false,
            error: 'Scores must be between 1 and 10.',
        });
    }

    const validRecs = ['Recommended', 'Not_Recommended', 'Needs_Revision'];
    if (!validRecs.includes(final_recommendation)) {
        return res.status(400).json({
            success: false,
            error: `final_recommendation must be one of: ${validRecs.join(', ')}`,
        });
    }

    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // Upsert the evaluation (one expert → one evaluation per proposal)
        await conn.query(
            `INSERT INTO expert_evaluations
                 (proposal_id, expert_id, innovation_score, feasibility_score,
                  budget_score, final_recommendation, comments, evaluated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE
                 innovation_score    = VALUES(innovation_score),
                 feasibility_score   = VALUES(feasibility_score),
                 budget_score        = VALUES(budget_score),
                 final_recommendation = VALUES(final_recommendation),
                 comments            = VALUES(comments),
                 evaluated_at        = NOW()`,
            [proposalId, expert_id, inno, feas, budg, final_recommendation, comments]
        );

        // Advance proposal status to Expert_Review_Complete
        await conn.query(
            `UPDATE proposals SET status = 'Expert_Review_Complete' WHERE id = ? AND status IN ('Under_Expert_Review', 'Expert_Review_Complete')`,
            [proposalId]
        );

        await conn.commit();

        // Return updated proposal status
        const [[updated]] = await conn.query(
            'SELECT id, status FROM proposals WHERE id = ?',
            [proposalId]
        );

        res.json({
            success: true,
            message: 'Evaluation submitted and status updated to Expert Review Complete.',
            proposal: updated,
        });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
