const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'expenses.json');

/**
 * In-memory expense store with optional JSON file persistence.
 * 
 * Expenses are kept in an array in memory for fast access.
 * On every write operation, the array is flushed to a local JSON file
 * so data survives server restarts. On startup, existing data is loaded
 * from the file if it exists.
 */
class ExpenseStore {
  constructor() {
    this.expenses = [];
    this._loadFromFile();
  }

  /**
   * Load expenses from the JSON file if it exists.
   * Silently starts with an empty array if the file is missing or corrupt.
   */
  _loadFromFile() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.expenses = parsed;
        }
      }
    } catch {
      // If file is corrupt or unreadable, start fresh
      this.expenses = [];
    }
  }

  /**
   * Persist the current expenses array to the JSON file.
   */
  _saveToFile() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.expenses, null, 2), 'utf-8');
    } catch {
      // Log but don't crash if file write fails
      console.error('Warning: Could not persist expenses to file.');
    }
  }

  /**
   * Get all expenses, optionally filtered by category (case-insensitive).
   * @param {string} [category] - Optional category to filter by
   * @returns {Array} Array of expense objects
   */
  getAll(category) {
    if (category) {
      const lowerCat = category.toLowerCase();
      return this.expenses.filter(
        (e) => e.category.toLowerCase() === lowerCat
      );
    }
    return [...this.expenses];
  }

  /**
   * Get a single expense by its ID.
   * @param {string} id - The expense UUID
   * @returns {Object|null} The expense or null if not found
   */
  getById(id) {
    return this.expenses.find((e) => e.id === id) || null;
  }

  /**
   * Add a new expense. Auto-generates a UUID.
   * @param {Object} data - { title, amount, category, date }
   * @returns {Object} The created expense with generated id
   */
  add({ title, amount, category, date }) {
    const expense = {
      id: uuidv4(),
      title: title.trim(),
      amount: parseFloat(amount),
      category: category.trim(),
      date,
    };
    this.expenses.push(expense);
    this._saveToFile();
    return expense;
  }

  /**
   * Remove an expense by ID.
   * @param {string} id - The expense UUID
   * @returns {Object|null} The removed expense, or null if not found
   */
  remove(id) {
    const index = this.expenses.findIndex((e) => e.id === id);
    if (index === -1) return null;
    const [removed] = this.expenses.splice(index, 1);
    this._saveToFile();
    return removed;
  }

  /**
   * Calculate expense summary: overall total and per-category breakdown.
   * @returns {Object} { total, byCategory: { category: total, ... } }
   */
  getSummary() {
    const summary = {
      total: 0,
      byCategory: {},
    };

    for (const expense of this.expenses) {
      summary.total += expense.amount;
      const cat = expense.category.toLowerCase();
      if (!summary.byCategory[cat]) {
        summary.byCategory[cat] = 0;
      }
      summary.byCategory[cat] += expense.amount;
    }

    // Round to 2 decimal places to avoid floating-point drift
    summary.total = Math.round(summary.total * 100) / 100;
    for (const cat in summary.byCategory) {
      summary.byCategory[cat] = Math.round(summary.byCategory[cat] * 100) / 100;
    }

    return summary;
  }

  /**
   * Clear all expenses. Primarily used for test isolation.
   */
  clear() {
    this.expenses = [];
    this._saveToFile();
  }
}

// Singleton — one store instance shared across the app
module.exports = new ExpenseStore();
