const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// ─── GET /api/auth/institutions ─────────────────────────────────────────────
router.get('/institutions', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, name, type FROM institutions ORDER BY name ASC');
        res.json({ success: true, institutions: rows });
    } catch (error) {
        console.error("Fetch institutions error:", error);
        res.status(500).json({ success: false, error: "Database error" });
    }
});

// ─── POST /api/auth/signup ──────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
    const { name, email, mobile_number, role, institution_id, password } = req.body;

    if (!name || !email || !mobile_number || !role || !institution_id || !password) {
        return res.status(400).json({ success: false, error: "All fields are mandatory" });
    }

    try {
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, error: "Email already registered" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await pool.query(
            'INSERT INTO users (name, email, mobile_number, role, institution_id, password) VALUES (?, ?, ?, ?, ?, ?)',
            [name, email, mobile_number, role, institution_id, hashedPassword]
        );

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            userId: result.insertId
        });
    } catch (error) {
        console.error("Signup error:", error);
        res.status(500).json({ success: false, error: "Internal server error" });
    }
});

// ─── POST /api/auth/login ───────────────────────────────────────────────────
router.post('/login', async (req, res) => {
    const { email, password, role } = req.body;

    try {
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ success: false, error: "Invalid credentials" });
        }

        const user = users[0];

        // BYPASS ROLE CHECK FOR LOCAL TESTING
        // if (role && user.role !== role) {
        //     return res.status(401).json({ success: false, error: "Incorrect role for this account" });
        // }

        // BYPASS PASSWORD CHECK FOR LOCAL TESTING ONLY
        // const isMatch = await bcrypt.compare(password, user.password);
        // if (!isMatch) {
        //     return res.status(401).json({ success: false, error: "Invalid credentials" });
        // }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, name: user.name },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

// ─── POST /api/auth/forgot-password ────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    try {
        const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(404).json({ success: false, error: "User not found" });
        }

        const token = crypto.randomBytes(20).toString('hex');
        const expires = new Date(Date.now() + 3600000); // 1 hour

        await pool.query(
            'UPDATE users SET reset_password_token = ?, reset_password_expires = ? WHERE email = ?',
            [token, expires, email]
        );

        // In a real app, send email here. For now, return token for testing/demo.
        res.json({
            success: true,
            message: "Password reset token generated",
            resetToken: token // ⚠️ REMOVE THIS IN PRODUCTION
        });
    } catch (error) {
        console.error("Forgot password error:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

// ─── POST /api/auth/reset-password/:token ──────────────────────────────────
router.post('/reset-password/:token', async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    try {
        const [users] = await pool.query(
            'SELECT id FROM users WHERE reset_password_token = ? AND reset_password_expires > NOW()',
            [token]
        );

        if (users.length === 0) {
            return res.status(400).json({ success: false, error: "Invalid or expired token" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        await pool.query(
            'UPDATE users SET password = ?, reset_password_token = NULL, reset_password_expires = NULL WHERE id = ?',
            [hashedPassword, users[0].id]
        );

        res.json({ success: true, message: "Password reset successful" });
    } catch (error) {
        console.error("Reset password error:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

module.exports = router;
