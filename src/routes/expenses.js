const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const store = require('../models/expense');

const router = express.Router();

// ---------------------------------------------------------------------------
// Helper: return 400 with validation errors if any exist
// ---------------------------------------------------------------------------
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

// ---------------------------------------------------------------------------
// Helper: validate a YYYY-MM-DD date string is a real calendar date
// ---------------------------------------------------------------------------
function isValidDate(value) {
  // Must match YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  if (isNaN(date.getTime())) return false;
  // Guard against "2024-02-30" → Date silently rolls over
  const [y, m, d] = value.split('-').map(Number);
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() + 1 === m &&
    date.getUTCDate() === d
  );
}

// ---------------------------------------------------------------------------
// POST /expenses — Add a new expense
// ---------------------------------------------------------------------------
/**
 * @swagger
 * /expenses:
 *   post:
 *     summary: Add a new expense
 *     tags: [Expenses]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, amount, category, date]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Lunch
 *               amount:
 *                 type: number
 *                 example: 12.50
 *               category:
 *                 type: string
 *                 example: food
 *               date:
 *                 type: string
 *                 format: date
 *                 example: "2026-07-31"
 *     responses:
 *       201:
 *         description: Expense created
 *       400:
 *         description: Validation error
 */
router.post(
  '/',
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required'),
    body('amount')
      .isFloat({ gt: 0 })
      .withMessage('Amount must be a positive number'),
    body('category')
      .trim()
      .notEmpty()
      .withMessage('Category is required'),
    body('date')
      .custom((value) => {
        if (!isValidDate(value)) {
          throw new Error('Date must be a valid date in YYYY-MM-DD format');
        }
        return true;
      }),
  ],
  handleValidationErrors,
  (req, res) => {
    const { title, amount, category, date } = req.body;
    const expense = store.add({ title, amount, category, date });
    res.status(201).json(expense);
  }
);

// ---------------------------------------------------------------------------
// GET /expenses — List all expenses (with optional ?category= filter)
// ---------------------------------------------------------------------------
/**
 * @swagger
 * /expenses:
 *   get:
 *     summary: Get all expenses (optionally filter by category)
 *     tags: [Expenses]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter expenses by category (case-insensitive)
 *     responses:
 *       200:
 *         description: List of expenses
 */
router.get(
  '/',
  [
    query('category')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Category filter cannot be empty if provided'),
  ],
  handleValidationErrors,
  (req, res) => {
    const { category } = req.query;
    const expenses = store.getAll(category);
    res.json(expenses);
  }
);

// ---------------------------------------------------------------------------
// GET /expenses/summary — Total expenses overall and by category
// ---------------------------------------------------------------------------
/**
 * @swagger
 * /expenses/summary:
 *   get:
 *     summary: Get expense summary (total and by category)
 *     tags: [Expenses]
 *     responses:
 *       200:
 *         description: Expense summary with total and per-category breakdown
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total:
 *                   type: number
 *                 byCategory:
 *                   type: object
 *                   additionalProperties:
 *                     type: number
 */
router.get('/summary', (_req, res) => {
  const summary = store.getSummary();
  res.json(summary);
});

// ---------------------------------------------------------------------------
// GET /expenses/:id — Get a single expense by ID
// ---------------------------------------------------------------------------
/**
 * @swagger
 * /expenses/{id}:
 *   get:
 *     summary: Get a single expense by ID
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: The expense
 *       404:
 *         description: Expense not found
 */
router.get(
  '/:id',
  [param('id').isUUID().withMessage('ID must be a valid UUID')],
  handleValidationErrors,
  (req, res) => {
    const expense = store.getById(req.params.id);
    if (!expense) {
      return res.status(404).json({ error: { message: 'Expense not found' } });
    }
    res.json(expense);
  }
);

// ---------------------------------------------------------------------------
// DELETE /expenses/:id — Delete an expense
// ---------------------------------------------------------------------------
/**
 * @swagger
 * /expenses/{id}:
 *   delete:
 *     summary: Delete an expense
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Expense deleted
 *       404:
 *         description: Expense not found
 */
router.delete(
  '/:id',
  [param('id').isUUID().withMessage('ID must be a valid UUID')],
  handleValidationErrors,
  (req, res) => {
    const removed = store.remove(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: { message: 'Expense not found' } });
    }
    res.json({ message: 'Expense deleted', expense: removed });
  }
);

module.exports = router;
