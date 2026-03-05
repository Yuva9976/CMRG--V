const pool = require('./db');

async function run() {
    try {
        const [users] = await pool.query('SELECT id, email, role FROM users WHERE email = "faculty@cmrg.edu.in"');
        if (!users.length) { console.log('No faculty user found'); process.exit(); }
        const user = users[0];
        console.log('Faculty user:', user);

        const [proposals] = await pool.query('SELECT id, title, status FROM proposals WHERE user_id = ?', [user.id]);
        console.log(`\nProposals for user ${user.id}:`, JSON.stringify(proposals, null, 2));

        // Also show all proposals with their user_ids
        const [all] = await pool.query('SELECT id, user_id, title, status FROM proposals ORDER BY id DESC LIMIT 10');
        console.log('\nAll recent proposals:', JSON.stringify(all, null, 2));
    } catch (e) {
        console.error(e.message);
    } finally {
        process.exit();
    }
}
run();
