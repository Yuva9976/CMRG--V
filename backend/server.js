// server.js – CMRG Express API entry point
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

// ── Import Routes ──────────────────────────────────────────────
const proposalsRoute = require('./routes/proposals');
const expertRoute = require('./routes/expert');
const screeningRoute = require('./routes/screening');
const governmentRoute = require('./routes/government');
const monitoringRoute = require('./routes/monitoring');
const authRoute = require('./routes/auth');
const userRoute = require('./routes/user');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Global middleware ─────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically (optional – protect in production)
app.use('/uploads', express.static('uploads'));

// ── Routes ───────────────────────────────────────────────────
app.use(proposalsRoute);
app.use('/api/expert', expertRoute);
app.use('/api/screening', screeningRoute);
app.use('/api/government', governmentRoute);
app.use('/api/monitoring', monitoringRoute);
app.use('/api/auth', authRoute);
app.use('/api/user', userRoute);


// ── Health check ──────────────────────────────────────────────
app.get('/health', (req, res) =>
    res.json({ status: 'ok', service: 'CMRG API', timestamp: new Date().toISOString() })
);

// ── 404 fallback ──────────────────────────────────────────────
app.use((req, res) =>
    res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.path}` })
);

// ── Central error handler (must be last) ──────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`✅  CMRG API running on http://localhost:${PORT}`);
});

module.exports = app;
