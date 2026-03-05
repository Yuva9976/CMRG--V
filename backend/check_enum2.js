const pool = require('./db');
async function run() {
    const [r] = await pool.query('SHOW COLUMNS FROM proposals LIKE "status"');
    console.log('STATUS ENUM:', r[0].Type);
    process.exit();
}
run().catch(e => { console.error(e.message); process.exit(1); });
