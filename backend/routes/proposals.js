// routes/proposals.js
// Endpoints:
//   POST /apply          – Submit a new research proposal (with file uploads)
//   GET  /proposals      – Admin: list all Submitted / Under_Scrutiny proposals
//   PUT  /status/:id     – Admin: advance proposal status

const express = require('express');
const router = express.Router();
const path = require('path');
const pool = require('../db');
const upload = require('../middleware/upload');
const { authMiddleware, roleMiddleware } = require('../middleware/authMiddleware');

// ─── Constants ────────────────────────────────────────────────────────────────

const BUDGET_LIMITS = {
    'Faculty-led': 4_000_000,   // ₹40 Lakhs  (stored in rupees)
    'Student-led': 2_000_000,   // ₹20 Lakhs
};

// Valid status transitions allowed via PUT /status/:id
const ALLOWED_TRANSITIONS = {
    Submitted: ['Under_Scrutiny'],
    Under_Scrutiny: ['Under_Expert_Review', 'Approved', 'Rejected', 'Return_for_Correction'],
    Under_Expert_Review: ['Approved', 'Rejected', 'Return_for_Correction'],
    Return_for_Correction: ['Submitted'],   // PI may re-submit after correction
};

// Document types accepted via multipart field names
const DOC_FIELD_MAP = {
    resume: 'Resume',
    id_proof: 'ID_Proof',
    proposal_document: 'Proposal_Document',
    budget_justification: 'Budget_Justification',
    ethics_clearance: 'Ethics_Clearance',
    noc: 'NOC',
    publication: 'Publication',
    other: 'Other',
};

// multer: accept multiple named file fields
const uploadFields = upload.fields(
    Object.keys(DOC_FIELD_MAP).map((f) => ({ name: f, maxCount: 5 }))
);

// ─── Helper ────────────────────────────────────────────────────────────────────

const parseNumber = (val) => {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
};

// ─── POST /apply ───────────────────────────────────────────────────────────────
/**
 * Body (multipart/form-data):
 *   user_id, institution_id?, title, type, discipline, abstract
 *   budget_items  – JSON string, e.g.:
 *     [{"head":"Equipment","amount":500000,"description":"..."},...]
 *
 * Files (optional, any combination of DOC_FIELD_MAP keys):
 *   resume, id_proof, proposal_document, budget_justification,
 *   ethics_clearance, noc, publication, other
 */
router.post('/apply', authMiddleware, roleMiddleware(['Faculty_PI', 'Student_PI']), uploadFields, async (req, res, next) => {
    const conn = await pool.getConnection();
    try {
        // ── 1. Parse & validate required fields ───────────────────────────────────
        const {
            user_id,
            institution_id,
            title,
            type,
            discipline,
            abstract,
            budget_items: budget_items_raw,
        } = req.body;

        const missing = [];
        if (!user_id) missing.push('user_id');
        if (!title) missing.push('title');
        if (!type) missing.push('type');
        if (!discipline) missing.push('discipline');
        if (!abstract) missing.push('abstract');

        if (missing.length) {
            return res.status(400).json({
                success: false,
                error: `Missing required fields: ${missing.join(', ')}`,
            });
        }

        if (!['Faculty-led', 'Student-led'].includes(type)) {
            return res.status(400).json({
                success: false,
                error: "type must be 'Faculty-led' or 'Student-led'",
            });
        }

        if (title.length > 300) {
            return res.status(400).json({
                success: false,
                error: 'title must not exceed 300 characters',
            });
        }

        // ── 2. Parse budget line items ─────────────────────────────────────────────
        let budgetItems = [];
        if (budget_items_raw) {
            try {
                budgetItems = JSON.parse(budget_items_raw);
                if (!Array.isArray(budgetItems)) throw new Error();
            } catch {
                return res.status(400).json({
                    success: false,
                    error: 'budget_items must be a valid JSON array',
                });
            }
        }

        // ── 3. Calculate & enforce budget cap ─────────────────────────────────────
        const budgetTotal = budgetItems.reduce((sum, item) => {
            const amt = parseNumber(item.amount);
            if (amt === null || amt < 0) {
                throw Object.assign(new Error(`Invalid amount in budget item: ${JSON.stringify(item)}`), { status: 400 });
            }
            return sum + amt;
        }, 0);

        const maxBudget = BUDGET_LIMITS[type];
        if (budgetTotal > maxBudget) {
            return res.status(422).json({
                success: false,
                error: `Budget ₹${budgetTotal.toLocaleString('en-IN')} exceeds the ${type} limit of ₹${maxBudget.toLocaleString('en-IN')} (${maxBudget / 100000} Lakhs)`,
                budget_total: budgetTotal,
                limit: maxBudget,
            });
        }

        // ── 4. Verify user exists ──────────────────────────────────────────────────
        const [[user]] = await conn.query(
            'SELECT id, role FROM users WHERE id = ? AND is_active = 1',
            [user_id]
        );
        if (!user) {
            return res.status(404).json({ success: false, error: `User ${user_id} not found or inactive` });
        }

        // ── 5. Begin transaction ───────────────────────────────────────────────────
        await conn.beginTransaction();

        // ── 6. Insert Proposal ─────────────────────────────────────────────────────
        const [propResult] = await conn.query(
            `INSERT INTO proposals
         (user_id, institution_id, title, type, discipline, abstract, budget_total, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted', NOW())`,
            [
                user_id,
                institution_id || null,
                title,
                type,
                discipline,
                abstract,
                budgetTotal,
            ]
        );
        const proposalId = propResult.insertId;

        // ── 7. Insert budget_details ───────────────────────────────────────────────
        if (budgetItems.length > 0) {
            const budgetValues = budgetItems.map((item) => [
                proposalId,
                item.head || 'Other',
                item.description || null,
                parseNumber(item.amount),
            ]);
            await conn.query(
                'INSERT INTO budget_details (proposal_id, head, description, amount) VALUES ?',
                [budgetValues]
            );
        }

        // ── 8. Insert documents ────────────────────────────────────────────────────
        const files = req.files || {};
        const docInserts = [];

        for (const [fieldName, docType] of Object.entries(DOC_FIELD_MAP)) {
            if (files[fieldName]) {
                for (const file of files[fieldName]) {
                    docInserts.push([
                        proposalId,
                        file.path,
                        file.originalname,
                        Math.round(file.size / 1024),
                        file.mimetype,
                        docType,
                        user_id,
                    ]);
                }
            }
        }

        if (docInserts.length > 0) {
            await conn.query(
                `INSERT INTO documents
           (proposal_id, file_path, original_name, file_size_kb, mime_type, doc_type, uploaded_by)
         VALUES ?`,
                [docInserts]
            );
        }

        await conn.commit();

        return res.status(201).json({
            success: true,
            message: 'Proposal submitted successfully',
            proposal_id: proposalId,
            budget_total: budgetTotal,
            budget_limit: maxBudget,
            documents_uploaded: docInserts.length,
        });

    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});


// ─── GET /my-proposals ────────────────────────────────────────────────────────
/**
 * Applicant (Faculty_PI / Student_PI) view – returns their own proposals.
 *
 * Returns:
 *   proposals[]  – list of the user's proposals (most recent first)
 *   stats        – { total, submitted, under_scrutiny, under_expert_review,
 *                    approved, rejected, return_for_correction, total_budget }
 */
router.get('/my-proposals', authMiddleware, roleMiddleware(['Faculty_PI', 'Student_PI']), async (req, res, next) => {
    try {
        const userId = req.user.id;

        const [rows] = await pool.query(
            `SELECT
               p.id,
               p.title,
               p.type,
               p.discipline,
               p.status,
               p.budget_total,
               p.submitted_at,
               p.created_at,
               i.name AS institution_name
             FROM   proposals p
             LEFT JOIN institutions i ON i.id = p.institution_id
             WHERE  p.user_id = ?
             ORDER BY p.created_at DESC`,
            [userId]
        );

        // Build summary stats
        const stats = {
            total: rows.length,
            submitted: 0,
            under_scrutiny: 0,
            under_expert_review: 0,
            approved: 0,
            rejected: 0,
            return_for_correction: 0,
            total_budget: 0,
        };

        for (const p of rows) {
            stats.total_budget += Number(p.budget_total) || 0;
            switch (p.status) {
                case 'Submitted': stats.submitted++; break;
                case 'Under_Scrutiny': stats.under_scrutiny++; break;
                case 'Under_Expert_Review': stats.under_expert_review++; break;
                case 'Approved': stats.approved++; break;
                case 'Rejected': stats.rejected++; break;
                case 'Return_for_Correction': stats.return_for_correction++; break;
                default: break;
            }
        }

        return res.json({ success: true, stats, proposals: rows });
    } catch (err) {
        next(err);
    }
});


// ─── GET /proposals ────────────────────────────────────────────────────────────
/**
 * Admin view – returns all proposals with status Submitted or Under_Scrutiny.
 *
 * Query params (all optional):
 *   status    – filter by exact status  (e.g. ?status=Submitted)
 *   type      – filter by proposal type (e.g. ?type=Faculty-led)
 *   page      – page number (default 1)
 *   limit     – rows per page (default 20, max 100)
 *   sort      – column to sort by: created_at|budget_total|title (default created_at)
 *   order     – ASC|DESC (default DESC)
 */
router.get('/proposals', authMiddleware, roleMiddleware(['Admin']), async (req, res, next) => {
    try {
        const {
            status,
            type,
            page = 1,
            limit = 20,
            sort = 'created_at',
            order = 'DESC',
        } = req.query;

        // ── Validate pagination ───────────────────────────────────────────────────
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const offset = (pageNum - 1) * limitNum;

        // ── Whitelist sort / order to prevent SQL injection ───────────────────────
        const ALLOWED_SORTS = ['created_at', 'budget_total', 'title', 'submitted_at'];
        const ALLOWED_ORDERS = ['ASC', 'DESC'];
        const safeSort = ALLOWED_SORTS.includes(sort) ? sort : 'created_at';
        const safeOrder = ALLOWED_ORDERS.includes(order.toUpperCase()) ? order.toUpperCase() : 'DESC';

        // ── Default to scrutiny-relevant statuses ─────────────────────────────────
        const DEFAULT_STATUSES = ['Submitted', 'Under_Scrutiny', 'Under_Expert_Review', 'Return_for_Correction'];
        const VALID_STATUSES = ['Draft', 'Submitted', 'Under_Scrutiny', 'Under_Expert_Review', 'Approved', 'Rejected', 'Return_for_Correction'];
        const VALID_TYPES = ['Faculty-led', 'Student-led'];

        const conditions = [];
        const params = [];

        if (status) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({ success: false, error: `Invalid status: ${status}` });
            }
            conditions.push('p.status = ?');
            params.push(status);
        } else {
            conditions.push(`p.status IN (${DEFAULT_STATUSES.map(() => '?').join(',')})`);
            params.push(...DEFAULT_STATUSES);
        }

        if (type) {
            if (!VALID_TYPES.includes(type)) {
                return res.status(400).json({ success: false, error: `Invalid type: ${type}` });
            }
            conditions.push('p.type = ?');
            params.push(type);
        }

        const WHERE = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        // ── Count query for pagination meta ───────────────────────────────────────
        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total
       FROM   proposals p
       ${WHERE}`,
            params
        );

        // ── Data query ────────────────────────────────────────────────────────────
        const [rows] = await pool.query(
            `SELECT
           p.id,
           p.title,
           p.type,
           p.discipline,
           p.status,
           p.budget_total,
           p.submitted_at,
           p.created_at,
           u.id   AS user_id,
           u.name AS user_name,
           u.email AS user_email,
           u.role  AS user_role,
           i.name  AS institution_name,
           i.district,
           (SELECT COUNT(*) FROM budget_details bd WHERE bd.proposal_id = p.id) AS budget_line_items,
           (SELECT COUNT(*) FROM documents      d  WHERE d.proposal_id  = p.id) AS document_count
       FROM   proposals    p
       JOIN   users        u ON u.id = p.user_id
       LEFT JOIN institutions i ON i.id = p.institution_id
       ${WHERE}
       ORDER BY p.${safeSort} ${safeOrder}
       LIMIT  ? OFFSET ?`,
            [...params, limitNum, offset]
        );

        return res.json({
            success: true,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                pages: Math.ceil(total / limitNum),
            },
            proposals: rows,
        });

    } catch (err) {
        next(err);
    }
});


// ─── PUT /status/:id ───────────────────────────────────────────────────────────
/**
 * Body (JSON):
 *   { "status": "Under_Scrutiny" | "Under_Expert_Review" | "Approved" | "Rejected",
 *     "remarks": "optional admin remarks"  }
 *
 * Rules:
 *   Submitted         → Under_Scrutiny
 *   Under_Scrutiny    → Under_Expert_Review | Approved | Rejected
 *   Under_Expert_Review → Approved | Rejected
 */
router.put('/status/:id', authMiddleware, roleMiddleware(['Admin']), async (req, res, next) => {
    try {
        const proposalId = parseInt(req.params.id, 10);
        const { status: newStatus, remarks } = req.body;

        if (!Number.isFinite(proposalId) || proposalId < 1) {
            return res.status(400).json({ success: false, error: 'Invalid proposal id' });
        }

        if (!newStatus) {
            return res.status(400).json({ success: false, error: 'status is required in request body' });
        }

        // ── Fetch current proposal ────────────────────────────────────────────────
        const [[proposal]] = await pool.query(
            'SELECT id, title, status FROM proposals WHERE id = ?',
            [proposalId]
        );

        if (!proposal) {
            return res.status(404).json({ success: false, error: `Proposal ${proposalId} not found` });
        }

        // ── Validate transition ───────────────────────────────────────────────────
        const allowedNext = ALLOWED_TRANSITIONS[proposal.status] || [];
        if (!allowedNext.includes(newStatus)) {
            return res.status(422).json({
                success: false,
                error: `Cannot transition from '${proposal.status}' to '${newStatus}'`,
                current_status: proposal.status,
                allowed_next: allowedNext,
            });
        }

        // ── Apply update ──────────────────────────────────────────────────────────
        await pool.query(
            'UPDATE proposals SET status = ?, updated_at = NOW() WHERE id = ?',
            [newStatus, proposalId]
        );

        return res.json({
            success: true,
            message: `Proposal status updated to '${newStatus}'`,
            proposal_id: proposalId,
            previous_status: proposal.status,
            new_status: newStatus,
            ...(remarks ? { remarks } : {}),
        });

    } catch (err) {
        next(err);
    }
});


// ─── GET /proposals/:id/documents ─────────────────────────────────────────────
/**
 * Returns document list for a specific proposal.
 * Used by Admin to open/preview uploaded files.
 */
router.get('/proposals/:id/documents', authMiddleware, roleMiddleware(['Admin']), async (req, res, next) => {
    try {
        const proposalId = parseInt(req.params.id, 10);
        if (!Number.isFinite(proposalId) || proposalId < 1) {
            return res.status(400).json({ success: false, error: 'Invalid proposal id' });
        }

        const [[proposal]] = await pool.query(
            'SELECT id, title FROM proposals WHERE id = ?', [proposalId]
        );
        if (!proposal) {
            return res.status(404).json({ success: false, error: `Proposal ${proposalId} not found` });
        }

        const [docs] = await pool.query(
            `SELECT id, doc_type, original_name, file_path, file_size_kb, mime_type, uploaded_at
             FROM documents WHERE proposal_id = ? ORDER BY doc_type, uploaded_at`,
            [proposalId]
        );

        return res.json({ success: true, proposal_id: proposalId, documents: docs });
    } catch (err) {
        next(err);
    }
});


module.exports = router;
