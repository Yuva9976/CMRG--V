const pool = require('./db');

async function seedStudentOngoing() {
    try {
        const [students] = await pool.query("SELECT id, email FROM users WHERE role='Student_PI' LIMIT 1");
        if (!students.length) { console.error('No Student_PI user found!'); process.exit(1); }
        const { id: userId, email } = students[0];
        console.log(`Seeding Ongoing for Student_PI user_id=${userId}, email=${email}`);

        const proposals = [
            { title: 'Renewable Biomass Briquettes for Cooking', status: 'Ongoing', type: 'Student-led', discipline: 'Chemical Engineering', budget: 1800000 },
        ];

        for (const p of proposals) {
            const [res] = await pool.query(
                `INSERT INTO proposals (user_id, title, type, discipline, abstract, budget_total, status, submitted_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
                [userId, p.title, p.type, p.discipline, 'Test student ongoing proposal.', p.budget, p.status]
            );

            // monitoring.js also JOINS with government_decisions d ON p.id = d.proposal_id 
            // It's a LEFT JOIN so it's not strictly required, but adding one makes it more realistic
            await pool.query(
                `INSERT INTO government_decisions (proposal_id, decision, comments) VALUES (?, ?, ?)`,
                [res.insertId, 'Approve', 'Seed data for ongoing monitoring']
            );

            console.log(`  OK [${p.status}] ${p.title}`);
        }

        console.log(`\nDone: ${proposals.length} ongoing student proposal inserted.`);
    } catch (e) {
        console.error('Error:', e.message);
    } finally {
        process.exit();
    }
}

seedStudentOngoing();
