// middleware/errorHandler.js – centralised error handling
const multer = require('multer');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    console.error('[CMRG Error]', err);

    if (err instanceof multer.MulterError) {
        const msgs = {
            LIMIT_FILE_SIZE: 'File too large. Check MAX_FILE_SIZE_MB in .env.',
            LIMIT_UNEXPECTED_FILE: err.message,
        };
        return res.status(400).json({ success: false, error: msgs[err.code] || err.message });
    }

    const status = err.status || 500;
    const message = err.message || 'Internal server error';
    return res.status(status).json({ success: false, error: message });
};

module.exports = errorHandler;
