const pool = require('./db');
async function inspect() {
    try {
        const [users] = await pool.query('DESCRIBE users');
        const [institutions] = await pool.query('DESCRIBE institutions').catch(() => [[]]);
        const [proposals] = await pool.query('DESCRIBE proposals').catch(() => [[]]);

        console.log(JSON.stringify({ users, institutions, proposals }, null, 2));
    } catch (e) {
        console.error(e);
    } finally {
        process.exit();
    }
}
inspect();
