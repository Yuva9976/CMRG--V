const pool = require('./db');
async function run() {
    const tables = ['users', 'institutions', 'proposals'];
    for (const table of tables) {
        try {
            console.log(`--- TABLE: ${table} ---`);
            const [cols] = await pool.query(`DESCRIBE ${table}`);
            cols.forEach(c => {
                console.log(`${c.Field} | ${c.Type} | Null: ${c.Null} | Key: ${c.Key} | Default: ${c.Default}`);
            });
        } catch (e) {
            console.log(`Table ${table} error: ${e.message}`);
        }
    }
    process.exit();
}
run();
