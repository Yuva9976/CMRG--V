const mysql = require('mysql2/promise');
async function fix() {
    const pool = mysql.createPool({ host: 'localhost', user: 'root', password: 'root', database: 'cmrg_db' });
    try {
        await pool.query(`DELETE FROM users WHERE role = 'Gov_Committee' OR email = 'gov@cmrg.edu.in'`);
        await pool.query(`
            ALTER TABLE users MODIFY COLUMN role ENUM(
                'Admin', 
                'Faculty_PI', 
                'Student_PI', 
                'Expert', 
                'Screening_Committee', 
                'Government_Committee'
            ) NOT NULL DEFAULT 'Faculty_PI'
        `);
        console.log("Fixed Enum");
    } catch (e) { console.error(e); }
    process.exit();
}
fix();
