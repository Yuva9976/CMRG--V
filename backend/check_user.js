const bcrypt = require('bcryptjs');
const pool = require('./db');

async function checkAndFixUser() {
    try {
        const email = 'faculty@cmrg.edu.in';
        const password = 'password123';

        console.log(`Checking user: ${email}`);

        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);

        if (users.length === 0) {
            console.log('User not found! Creating...');
            const hash = await bcrypt.hash(password, 10);
            await pool.query("INSERT INTO users (name, email, password, role) VALUES ('Tester Faculty', ?, ?, 'Faculty_PI')", [email, hash]);
            console.log('Created user.');
        } else {
            const user = users[0];
            console.log(`User found. Role: ${user.role}`);

            const isMatch = await bcrypt.compare(password, user.password);
            console.log(`Password matches 'password123': ${isMatch}`);

            if (!isMatch) {
                console.log('Updating password to password123...');
                const hash = await bcrypt.hash(password, 10);
                await pool.query('UPDATE users SET password = ? WHERE id = ?', [hash, user.id]);
                console.log('Password updated.');
            }
        }
    } catch (e) {
        console.error('Error:', e);
    } finally {
        process.exit();
    }
}

checkAndFixUser();
