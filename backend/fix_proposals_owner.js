const pool = require('./db');

async function run() {
    try {
        // Update all seeded test proposals to belong to faculty@cmrg.edu.in (id=5)
        const [result] = await pool.query(
            "UPDATE proposals SET user_id = 5 WHERE title IN ('AI-Based Crop Disease Detection System', 'Solar Energy Optimization for Rural Tamil Nadu', 'Blockchain for Land Records Management', 'NLP for Tamil Language Processing', 'Drone-Based Pest Control in Agriculture', 'Water Quality Monitoring IoT System', 'Smart Grid Load Balancing Algorithm')"
        );
        console.log(`Updated ${result.affectedRows} proposals to user_id=5 (faculty@cmrg.edu.in)`);

        // Confirm
        const [rows] = await pool.query('SELECT id, title, status, user_id FROM proposals WHERE user_id = 5');
        console.log('Proposals now owned by faculty:', JSON.stringify(rows, null, 2));
    } catch (e) {
        console.error(e.message);
    } finally {
        process.exit();
    }
}
run();
