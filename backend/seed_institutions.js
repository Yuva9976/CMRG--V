require('dotenv').config();
const pool = require('./db');

const universities = [
    "University of Madras", "Madurai Kamaraj University", "Anna University", "Annamalai University",
    "Bharathiar University", "Bharathidasan University", "Mother Teresa Women's University",
    "Alagappa University", "Manonmaniam Sundaranar University", "Periyar University",
    "Tamil University", "Thiruvalluvar University", "Tamil Nadu Open University",
    "Tamil Nadu Teachers Education University", "Tamil Nadu Physical Education and Sports University",
    "Tamil Nadu Agricultural University", "Tamil Nadu Veterinary and Animal Sciences University",
    "Tamil Nadu Dr. M.G.R. Medical University", "Tamil Nadu Dr. Ambedkar Law University",
    "Tamil Nadu Fisheries University", "Tamil Nadu Music and Fine Arts University"
];

async function seed() {
    const conn = await pool.getConnection();
    try {
        console.log("Seeding institutions...");

        // Clear existing to avoid duplicates in this specific setup if needed, 
        // but better to use INSERT IGNORE or check.

        for (const uni of universities) {
            await conn.query('INSERT IGNORE INTO institutions (name, type, district, state) VALUES (?, ?, ?, ?)',
                [uni, 'University', 'Various', 'Tamil Nadu']);
        }

        console.log(`Seeded ${universities.length} universities.`);

        // Seed some dummy colleges to reach the 334 count as requested
        for (let i = 1; i <= 334; i++) {
            await conn.query('INSERT IGNORE INTO institutions (name, type, district, state) VALUES (?, ?, ?, ?)',
                [`Government Arts and Science College #${i}`, 'College', 'Various', 'Tamil Nadu']);
        }

        console.log("Seeded 334 colleges.");
        console.log("✅ Institutions seeded successfully.");
    } catch (e) {
        console.error("❌ Seeding failed:", e.message);
    } finally {
        conn.release();
        process.exit();
    }
}

seed();
