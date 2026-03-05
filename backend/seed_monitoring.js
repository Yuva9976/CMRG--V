require('dotenv').config();
const pool = require('./db');

async function seed() {
    try {
        console.log("Seeding Ongoing and Completed proposals for Monitoring testing...");
        const [users] = await pool.query(`SELECT id FROM users LIMIT 1`);
        if (users.length === 0) {
            console.error("No users found to attach proposals to.");
            return;
        }
        const userId = users[0].id;

        // Ongoing Project
        const [ongoing] = await pool.query(
            `INSERT INTO proposals (title, user_id, type, discipline, abstract, budget_total, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            ['AI in Tamil Nadu Healthcare (Monitoring Test)', userId, 'Faculty-led', 'Medical', 'An intensive study on AI application in healthcare.', 1500000, 'Ongoing']
        );
        const ongoingId = ongoing.insertId;

        await pool.query(
            `INSERT INTO government_decisions (proposal_id, decision, comments, sanction_order_url) VALUES (?, ?, ?, ?)`,
            [ongoingId, 'Approve', 'Approved for immediate monitoring testing', '/uploads/dummy_sanction.pdf']
        );

        // Completed Project
        const [completed] = await pool.query(
            `INSERT INTO proposals (title, user_id, type, discipline, abstract, budget_total, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            ['Smart Agriculture IoT Sensors (Closeout Test)', userId, 'Faculty-led', 'Engineering', 'Implementation of robust IoT solutions for modern farming.', 2000000, 'Completed']
        );
        const completedId = completed.insertId;

        await pool.query(
            `INSERT INTO project_closeouts (proposal_id, patents_generated, products_developed) VALUES (?, ?, ?)`,
            [completedId, 3, 2]
        );

        console.log("✅ Seed complete! Application successfully populated with testing data.");
    } catch (e) {
        console.error("❌ Seed failed:", e);
    } finally {
        process.exit();
    }
}
seed();
