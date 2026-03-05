const pool = require('./db');

async function seedProposals() {
    try {
        // Get the faculty user id
        const [faculty] = await pool.query("SELECT id FROM users WHERE role='Faculty_PI' LIMIT 1");
        const userId = faculty[0]?.id;
        if (!userId) { console.error('No Faculty_PI user found!'); process.exit(1); }

        console.log(`Using Faculty_PI user id: ${userId}`);

        // Proposals needed for each dashboard:
        // Admin Dashboard:           Submitted, Under_Scrutiny, Return_for_Correction
        // Screening Dashboard:       Expert_Review_Complete, Screening_Complete
        // Government Dashboard:      Screening_Complete, Ongoing, Rejected, Approved
        // Monitoring Dashboard:      Ongoing

        // Using only valid ENUM values:
        // enum('Draft','Submitted','Under_Scrutiny','Under_Expert_Review',
        //      'Expert_Review_Complete','Screening_Complete','Ongoing','Completed','Approved','Rejected')
        const proposals = [
            { title: 'AI-Based Crop Disease Detection System', status: 'Submitted', type: 'Faculty-led', discipline: 'Computer Science', budget: 1500000 },
            { title: 'Solar Energy Optimization for Rural Tamil Nadu', status: 'Under_Scrutiny', type: 'Faculty-led', discipline: 'Electrical Engineering', budget: 2000000 },
            { title: 'Blockchain for Land Records Management', status: 'Under_Expert_Review', type: 'Student-led', discipline: 'Information Technology', budget: 800000 },
            { title: 'NLP for Tamil Language Processing', status: 'Expert_Review_Complete', type: 'Faculty-led', discipline: 'Linguistics', budget: 1200000 },
            { title: 'Drone-Based Pest Control in Agriculture', status: 'Screening_Complete', type: 'Faculty-led', discipline: 'Agriculture', budget: 1800000 },
            { title: 'Water Quality Monitoring IoT System', status: 'Ongoing', type: 'Faculty-led', discipline: 'Environmental Science', budget: 2500000 },
            { title: 'Smart Grid Load Balancing Algorithm', status: 'Approved', type: 'Student-led', discipline: 'Electrical Engineering', budget: 900000 },
        ];

        for (const p of proposals) {
            await pool.query(`
                INSERT INTO proposals (user_id, title, type, discipline, abstract, budget_total, status, submitted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
            `, [userId, p.title, p.type, p.discipline, 'Test proposal for dashboard verification.', p.budget, p.status]);
            console.log(`✅ Created [${p.status}]: ${p.title}`);
        }

        console.log('\n✅ All test proposals seeded successfully!');
        console.log('\nDashboard Summary:');
        console.log('  Admin Dashboard      → Submitted, Under_Scrutiny, Return_for_Correction');
        console.log('  Screening Dashboard  → Expert_Review_Complete, Screening_Complete');
        console.log('  Government Dashboard → Screening_Complete, Approved, Ongoing');
        console.log('  Monitoring Dashboard → Ongoing');
    } catch (e) {
        console.error('❌ Error:', e.message);
    } finally {
        process.exit();
    }
}

seedProposals();
