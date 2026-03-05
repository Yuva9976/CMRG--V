const pool = require('./db');

async function run() {
    try {
        const [cols] = await pool.query('SHOW COLUMNS FROM proposals LIKE "status"');
        console.log('Status ENUM:', cols[0].Type);
        process.exit();
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
}
run();
