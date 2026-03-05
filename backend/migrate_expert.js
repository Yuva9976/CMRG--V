// migrate_expert.js  –  Run once to create the expert_evaluations table
require('dotenv').config();
const pool = require('./db');

async function migrate() {
    const conn = await pool.getConnection();
    try {
        await conn.query(`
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
                UNIQUE KEY uq_expert_proposal (expert_id, proposal_id),
                FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
        console.log('✅  expert_evaluations table ready.');

        // Also insert some proposals into Under_Expert_Review for demo
        await conn.query(`
            UPDATE proposals SET status = 'Under_Expert_Review'
            WHERE status = 'Under_Scrutiny' LIMIT 2
        `);
        console.log('✅  Demo: moved up to 2 proposals to Under_Expert_Review.');
    } finally {
        conn.release();
        process.exit(0);
    }
}

migrate().catch(e => { console.error('Migration failed:', e.message); process.exit(1); });
