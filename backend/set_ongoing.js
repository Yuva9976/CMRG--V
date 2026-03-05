const pool = require('./db');

async function run() {
    try {
        await pool.query("UPDATE proposals SET status = 'Ongoing' WHERE id = 2");
        const [rows] = await pool.query('SELECT id, title, status FROM proposals WHERE id = 2');
        console.log('✅ Updated proposal:', rows[0]);
    } catch (e) {
        console.error('❌ Error:', e.message);
    } finally {
        process.exit();
    }
}

run();
