require('dotenv').config();
const pool = require('./db');

async function run() {
    try {
        console.log("Altering the proposals table to add budget...");
        await pool.query("ALTER TABLE proposals ADD COLUMN budget DECIMAL(15,2) DEFAULT 1500000.00");
        console.log("Database altered successfully.");
    } catch (e) {
        console.error("Error:", e);
    } finally {
        process.exit();
    }
}

run();
