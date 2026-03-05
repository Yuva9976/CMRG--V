const mysql = require('mysql2/promise');

async function run() {
    const pool = mysql.createPool({ host: 'localhost', user: 'root', password: 'root', database: 'cmrg_db' });
    try {
        const [rows] = await pool.query('SELECT id, name, email, role, password FROM users WHERE role = "Government_Committee"');
        console.log("Government Committee Users:");
        console.log(rows);
    } catch (e) {
        console.error(e);
    } finally {
        process.exit(0);
    }
}
run();
