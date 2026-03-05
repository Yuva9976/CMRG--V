require('dotenv').config();
const pool = require('./db');

async function migrate() {
    const conn = await pool.getConnection();
    try {
        console.log("Altering 'users' table...");

        // Add mobile_number and institution_id
        await conn.query(`
            ALTER TABLE users 
            ADD COLUMN mobile_number VARCHAR(15) AFTER email,
            ADD COLUMN institution_id INT UNSIGNED AFTER role,
            ADD CONSTRAINT fk_user_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL
        `).catch(err => {
            if (err.code === 'ER_DUP_COLUMN_NAME') {
                console.log("Columns already exist, skipping...");
            } else {
                throw err;
            }
        });

        console.log("✅ Users table updated successfully.");
    } catch (e) {
        console.error("❌ Migration failed:", e.message);
    } finally {
        conn.release();
        process.exit();
    }
}

migrate();
