const request = require('supertest');
const app = require('../src/app');
const store = require('../src/models/expense');

// Reset the store before each test to ensure isolation
beforeEach(() => {
  store.clear();
});

// ---------------------------------------------------------------------------
// Helper: create an expense via the API and return the response body
// ---------------------------------------------------------------------------
async function createExpense(overrides = {}) {
  const defaults = {
    title: 'Lunch',
    amount: 12.5,
    category: 'food',
    date: '2026-07-31',
  };
  const data = { ...defaults, ...overrides };
  const res = await request(app).post('/expenses').send(data);
  return res;
}

// ===========================================================================
// POST /expenses
// ===========================================================================
describe('POST /expenses', () => {
  it('should create a new expense and return 201', async () => {
    const res = await createExpense();
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.title).toBe('Lunch');
    expect(res.body.amount).toBe(12.5);
    expect(res.body.category).toBe('food');
    expect(res.body.date).toBe('2026-07-31');
  });

  it('should auto-generate a UUID for the expense', async () => {
    const res = await createExpense();
    expect(res.body.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  it('should trim whitespace from title and category', async () => {
    const res = await createExpense({ title: '  Coffee  ', category: '  drinks  ' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Coffee');
    expect(res.body.category).toBe('drinks');
  });

  // --- Validation errors ---

  it('should return 400 when title is missing', async () => {
    const res = await request(app)
      .post('/expenses')
      .send({ amount: 10, category: 'food', date: '2026-07-31' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('should return 400 when amount is zero', async () => {
    const res = await createExpense({ amount: 0 });
    expect(res.status).toBe(400);
  });

  it('should return 400 when amount is negative', async () => {
    const res = await createExpense({ amount: -5 });
    expect(res.status).toBe(400);
  });

  it('should return 400 when amount is not a number', async () => {
    const res = await createExpense({ amount: 'abc' });
    expect(res.status).toBe(400);
  });

  it('should return 400 when category is missing', async () => {
    const res = await request(app)
      .post('/expenses')
      .send({ title: 'Test', amount: 10, date: '2026-07-31' });
    expect(res.status).toBe(400);
  });

  it('should return 400 when date is missing', async () => {
    const res = await request(app)
      .post('/expenses')
      .send({ title: 'Test', amount: 10, category: 'food' });
    expect(res.status).toBe(400);
  });

  it('should return 400 for an invalid date format', async () => {
    const res = await createExpense({ date: '31-07-2026' });
    expect(res.status).toBe(400);
  });

  it('should return 400 for an impossible date like Feb 30', async () => {
    const res = await createExpense({ date: '2026-02-30' });
    expect(res.status).toBe(400);
  });
});

// ===========================================================================
// GET /expenses
// ===========================================================================
describe('GET /expenses', () => {
  it('should return an empty array when no expenses exist', async () => {
    const res = await request(app).get('/expenses');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('should return all expenses', async () => {
    await createExpense({ title: 'Lunch' });
    await createExpense({ title: 'Taxi' });

    const res = await request(app).get('/expenses');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('should filter expenses by category (case-insensitive)', async () => {
    await createExpense({ title: 'Lunch', category: 'Food' });
    await createExpense({ title: 'Taxi', category: 'transport' });
    await createExpense({ title: 'Dinner', category: 'food' });

    const res = await request(app).get('/expenses?category=food');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((e) => e.category.toLowerCase() === 'food')).toBe(true);
  });

  it('should return empty array when filtering by non-existent category', async () => {
    await createExpense({ category: 'food' });

    const res = await request(app).get('/expenses?category=entertainment');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

// ===========================================================================
// GET /expenses/summary
// ===========================================================================
describe('GET /expenses/summary', () => {
  it('should return zero total when no expenses exist', async () => {
    const res = await request(app).get('/expenses/summary');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect(res.body.byCategory).toEqual({});
  });

  it('should return correct total and per-category breakdown', async () => {
    await createExpense({ title: 'Lunch', amount: 12.5, category: 'food' });
    await createExpense({ title: 'Dinner', amount: 25.0, category: 'food' });
    await createExpense({ title: 'Taxi', amount: 18.75, category: 'transport' });

    const res = await request(app).get('/expenses/summary');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(56.25);
    expect(res.body.byCategory.food).toBe(37.5);
    expect(res.body.byCategory.transport).toBe(18.75);
  });

  it('should handle floating-point precision correctly', async () => {
    // 0.1 + 0.2 is a classic floating-point issue
    await createExpense({ amount: 0.1, category: 'misc' });
    await createExpense({ amount: 0.2, category: 'misc' });

    const res = await request(app).get('/expenses/summary');
    expect(res.body.total).toBe(0.3);
    expect(res.body.byCategory.misc).toBe(0.3);
  });
});

// ===========================================================================
// GET /expenses/:id
// ===========================================================================
describe('GET /expenses/:id', () => {
  it('should return a single expense by ID', async () => {
    const created = await createExpense({ title: 'Coffee' });
    const id = created.body.id;

    const res = await request(app).get(`/expenses/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.title).toBe('Coffee');
  });

  it('should return 404 for a non-existent ID', async () => {
    const fakeId = '00000000-0000-4000-a000-000000000000';
    const res = await request(app).get(`/expenses/${fakeId}`);
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Expense not found');
  });

  it('should return 400 for an invalid UUID format', async () => {
    const res = await request(app).get('/expenses/not-a-uuid');
    expect(res.status).toBe(400);
  });
});

// ===========================================================================
// DELETE /expenses/:id
// ===========================================================================
describe('DELETE /expenses/:id', () => {
  it('should delete an existing expense and return 200', async () => {
    const created = await createExpense();
    const id = created.body.id;

    const res = await request(app).delete(`/expenses/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Expense deleted');
    expect(res.body.expense.id).toBe(id);

    // Verify it's actually gone
    const check = await request(app).get(`/expenses/${id}`);
    expect(check.status).toBe(404);
  });

  it('should return 404 when deleting a non-existent expense', async () => {
    const fakeId = '00000000-0000-4000-a000-000000000000';
    const res = await request(app).delete(`/expenses/${fakeId}`);
    expect(res.status).toBe(404);
  });

  it('should return 400 for an invalid UUID format', async () => {
    const res = await request(app).delete('/expenses/not-a-uuid');
    expect(res.status).toBe(400);
  });

  it('should not affect other expenses when one is deleted', async () => {
    await createExpense({ title: 'Lunch' });
    const toDelete = await createExpense({ title: 'Taxi' });
    await createExpense({ title: 'Coffee' });

    await request(app).delete(`/expenses/${toDelete.body.id}`);

    const res = await request(app).get('/expenses');
    expect(res.body).toHaveLength(2);
    expect(res.body.find((e) => e.title === 'Taxi')).toBeUndefined();
  });
});

// ===========================================================================
// Health check
// ===========================================================================
describe('GET /', () => {
  it('should return API info', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Smart Expense Tracker API');
    expect(res.body.docs).toBe('/api-docs');
  });
});
