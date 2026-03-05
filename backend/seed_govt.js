require('dotenv').config();
const pool = require('./db');

async function run() {
    try {
        console.log("Updating proposal 1 to Screening_Complete for Government Testing...");
        await pool.query("UPDATE proposals SET status = 'Screening_Complete' WHERE id = 1");

        // Also ensure some dummy Expert/Screening scores exist for UI validation
        await pool.query(`INSERT IGNORE INTO expert_evaluations (proposal_id, expert_id, innovation_score, feasibility_score, budget_score, final_recommendation) VALUES (1, 1, 9, 8, 9, 'Recommended')`);

        await pool.query(`INSERT IGNORE INTO screening_scores (proposal_id, member1_score, member2_score, member3_score, member4_score, average_score, comments) VALUES (1, 8, 8.5, 9, 8, 8.37, 'Good proposal')`);

        const [rows] = await pool.query(`
            SELECT p.id, p.status, ee.innovation_score, sc.average_score 
            FROM proposals p 
            LEFT JOIN expert_evaluations ee ON p.id = ee.proposal_id 
            LEFT JOIN screening_scores sc ON p.id = sc.proposal_id 
            WHERE p.id = 1
        `);
        console.log("Proposal ready for Government view:", rows);
    } catch (e) {
        console.error("Error:", e);
    } finally {
        process.exit();
    }
}

run();
