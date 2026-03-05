require('dotenv').config();
const pool = require('./db');

async function migrate() {
    const conn = await pool.getConnection();
    try {
        console.log("Adding reset password columns to 'users' table...");

        await conn.query(`
            ALTER TABLE users 
            ADD COLUMN reset_password_token VARCHAR(255) DEFAULT NULL,
            ADD COLUMN reset_password_expires DATETIME DEFAULT NULL
        `).catch(err => {
            if (err.code === 'ER_DUP_COLUMN_NAME') {
                console.log("Columns already exist, skipping...");
            } else {
                throw err;
            }
        });

        console.log("✅ Users table updated with reset token columns.");
    } catch (e) {
        console.error("❌ Migration failed:", e.message);
    } finally {
        conn.release();
        process.exit();
    }
}

migrate();
