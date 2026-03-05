const pool = require('./db');

async function seedStudentProposals() {
    try {
        const [students] = await pool.query("SELECT id, email FROM users WHERE role='Student_PI' LIMIT 1");
        if (!students.length) { console.error('No Student_PI user found!'); process.exit(1); }
        const { id: userId, email } = students[0];
        console.log(`Seeding for Student_PI user_id=${userId}, email=${email}`);

        const proposals = [
            { title: 'Machine Learning for Early Diabetes Detection', status: 'Submitted', type: 'Student-led', discipline: 'Biomedical Engineering', budget: 800000 },
            { title: 'IoT-Based Smart Campus Energy Management', status: 'Under_Scrutiny', type: 'Student-led', discipline: 'Electrical Engineering', budget: 950000 },
            { title: 'Sentiment Analysis of Tamil Social Media', status: 'Under_Expert_Review', type: 'Student-led', discipline: 'Computer Science', budget: 600000 },
            { title: 'Affordable Water Purification for Rural Areas', status: 'Expert_Review_Complete', type: 'Student-led', discipline: 'Environmental Science', budget: 1200000 },
            { title: 'Microplastics in Coastal Tamil Nadu Waters', status: 'Approved', type: 'Student-led', discipline: 'Marine Biology', budget: 1500000 },
        ];

        for (const p of proposals) {
            await pool.query(
                `INSERT INTO proposals (user_id, title, type, discipline, abstract, budget_total, status, submitted_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
                [userId, p.title, p.type, p.discipline, 'Test student proposal.', p.budget, p.status]
            );
            console.log(`  OK [${p.status}] ${p.title}`);
        }

        console.log(`\nDone: ${proposals.length} student proposals inserted.`);
    } catch (e) {
        console.error('Error:', e.message);
    } finally {
        process.exit();
    }
}

seedStudentProposals();
