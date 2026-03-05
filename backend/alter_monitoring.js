require('dotenv').config();
const pool = require('./db');

async function run() {
    try {
        console.log("Altering the proposals table to add Completed...");
        await pool.query("ALTER TABLE proposals MODIFY COLUMN status ENUM('Draft', 'Submitted', 'Under_Scrutiny', 'Under_Expert_Review', 'Expert_Review_Complete', 'Screening_Complete', 'Ongoing', 'Completed', 'Approved', 'Rejected') NOT NULL DEFAULT 'Draft'");
        console.log("Database altered successfully.");
    } catch (e) {
        console.error("Error:", e);
    } finally {
        process.exit();
    }
}

run();
