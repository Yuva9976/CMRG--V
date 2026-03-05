const pool = require('./db');

async function run() {
    try {
        // 1. All Student_PI users
        const [students] = await pool.query(
            "SELECT id, email, role, name, is_active FROM users WHERE role = 'Student_PI'"
        );
        console.log('\n=== STUDENT_PI USERS ===');
        students.forEach(u => console.log(JSON.stringify(u)));

        // 2. Users with "student" in email
        const [byEmail] = await pool.query(
            "SELECT id, email, role, name FROM users WHERE email LIKE '%student%'"
        );
        console.log('\n=== USERS WITH student IN EMAIL ===');
        byEmail.forEach(u => console.log(JSON.stringify(u)));

        // 3. All proposals with owner role
        const [props] = await pool.query(`
            SELECT p.id, p.status, p.budget_total, p.user_id,
                   u.email, u.role
            FROM proposals p
            JOIN users u ON u.id = p.user_id
            ORDER BY p.id DESC LIMIT 20
        `);
        console.log('\n=== RECENT PROPOSALS (id, status, user_id, email, role) ===');
        props.forEach(p => console.log(JSON.stringify(p)));

        // 4. Count per user
        const [counts] = await pool.query(`
            SELECT u.id, u.email, u.role, COUNT(p.id) AS cnt
            FROM users u
            LEFT JOIN proposals p ON p.user_id = u.id
            GROUP BY u.id
            ORDER BY cnt DESC
        `);
        console.log('\n=== PROPOSAL COUNT PER USER ===');
        counts.forEach(c => console.log(JSON.stringify(c)));

    } catch (e) {
        console.error('ERROR:', e.message);
    } finally {
        process.exit();
    }
}
run();
