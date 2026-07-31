const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const expenseRoutes = require('./routes/expenses');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(cors());
app.use(express.json());

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/** Health-check endpoint */
app.get('/', (_req, res) => {
  res.json({
    message: 'Smart Expense Tracker API',
    version: '1.0.0',
    docs: '/api-docs',
  });
});

/** Swagger UI (bonus feature) */
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/** Expense CRUD routes */
app.use('/expenses', expenseRoutes);

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------
app.use(errorHandler);

module.exports = app;
