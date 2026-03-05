require('dotenv').config();
const pool = require('./db');

async function run() {
    try {
        console.log("Altering proposals table...");
        await pool.query("ALTER TABLE proposals MODIFY COLUMN status ENUM('Draft', 'Submitted', 'Under_Scrutiny', 'Under_Expert_Review', 'Expert_Review_Complete', 'Screening_Complete', 'Approved', 'Rejected') NOT NULL DEFAULT 'Draft'");

        console.log("Updating proposal 1...");
        await pool.query("UPDATE proposals SET status = 'Expert_Review_Complete' WHERE id = 1");

        const [rows] = await pool.query("SELECT id, status FROM proposals WHERE id = 1");
        console.log("Proposal updated:", rows);
    } catch (e) {
        console.error("Error:", e);
    } finally {
        process.exit();
    }
}

run();
