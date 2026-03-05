const pool = require('./db');

async function fixUsersTable() {
    try {
        console.log("Checking for profile_image_path column...");
        await pool.query(`
            ALTER TABLE users 
            ADD COLUMN profile_image_path VARCHAR(255) NULL DEFAULT NULL;
        `);
        console.log("✅ Successfully added profile_image_path column to users table.");
    } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
            console.log("Column profile_image_path already exists.");
        } else {
            console.error("❌ Error modifying users table:", error.message);
        }
    } finally {
        process.exit();
    }
}

fixUsersTable();
