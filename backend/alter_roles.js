require('dotenv').config();
const pool = require('./db');

async function migrate() {
    const conn = await pool.getConnection();
    try {
        console.log("Expanding 'role' enum in 'users' table...");

        // Current roles: Admin, Faculty_PI, Student_PI, Expert
        // Requested: Applicant (Faculty_PI/Student_PI), Staff (Admin), Expert, Committee (Screening_Committee/Government_Committee)

        await conn.query(`
            ALTER TABLE users 
            MODIFY COLUMN role ENUM('Admin', 'Faculty_PI', 'Student_PI', 'Expert', 'Screening_Committee', 'Government_Committee') NOT NULL
        `);

        console.log("✅ Roles expanded successfully.");
    } catch (e) {
        console.error("❌ Migration failed:", e.message);
    } finally {
        conn.release();
        process.exit();
    }
}

migrate();
