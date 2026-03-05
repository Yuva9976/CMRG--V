const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { authMiddleware } = require('../middleware/authMiddleware');

// ─── GET /api/user/profile ──────────────────────────────────────────────────
router.get('/profile', authMiddleware, async (req, res) => {
    try {
        const [users] = await pool.query(
            `SELECT u.id, u.name, u.email, u.mobile_number, u.role, u.profile_image_path, i.name as institution_name 
             FROM users u 
             LEFT JOIN institutions i ON u.institution_id = i.id 
             WHERE u.id = ?`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({ success: false, error: "User not found" });
        }

        res.json({ success: true, user: users[0] });
    } catch (error) {
        console.error("Fetch profile error:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

// ─── PUT /api/user/update-profile ───────────────────────────────────────────
router.post('/update-profile', authMiddleware, async (req, res) => {
    const { mobile_number, profile_image_path } = req.body;

    try {
        await pool.query(
            'UPDATE users SET mobile_number = ?, profile_image_path = ? WHERE id = ?',
            [mobile_number, profile_image_path, req.user.id]
        );

        res.json({ success: true, message: "Profile updated successfully" });
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

// ─── PUT /api/user/change-password ──────────────────────────────────────────
router.post('/change-password', authMiddleware, async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    try {
        const [users] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, error: "User not found" });
        }

        const isMatch = await bcrypt.compare(currentPassword, users[0].password);
        if (!isMatch) {
            return res.status(400).json({ success: false, error: "Incorrect current password" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, req.user.id]);

        res.json({ success: true, message: "Password changed successfully" });
    } catch (error) {
        console.error("Change password error:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

module.exports = router;
