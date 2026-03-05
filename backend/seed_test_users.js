const pool = require('./db');

async function fixRolesAndSeed() {
    try {
        console.log("Fixing User roles ENUM in database...");
        // Update the ENUM to allow all roles needed by the frontend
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
        console.log("✅ Roles updated in DB.");

        console.log("Setting up standard test accounts...");
        const bcrypt = require('bcryptjs');
        const passwordHash = await bcrypt.hash('password123', 10);

        // Use exact roles from the enum
        const testUsers = [
            { name: "Tester Faculty", email: "faculty@cmrg.edu.in", role: "Faculty_PI" },
            { name: "Tester Student", email: "student@cmrg.edu.in", role: "Student_PI" },
            { name: "Tester Admin", email: "admin@cmrg.edu.in", role: "Admin" },
            { name: "Tester Expert", email: "expert@cmrg.edu.in", role: "Expert" },
            { name: "Tester Screening", email: "screening@cmrg.edu.in", role: "Screening_Committee" },
            { name: "Tester Gov", email: "gov@cmrg.edu.in", role: "Government_Committee" }
        ];

        for (const user of testUsers) {
            await pool.query(`
                INSERT INTO users (name, email, mobile_number, role, institution_id, password) 
                VALUES (?, ?, '9999999999', ?, 1, ?)
                ON DUPLICATE KEY UPDATE 
                    password = VALUES(password),
                    role = VALUES(role)
            `, [user.name, user.email, user.role, passwordHash]);
            console.log(`✅ Set up ${user.role} (${user.email} / password123)`);
        }
    } catch (e) {
        console.error("❌ Setup failed:", e.message);
    } finally {
        process.exit();
    }
}

fixRolesAndSeed();
