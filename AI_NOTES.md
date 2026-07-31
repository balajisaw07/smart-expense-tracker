# AI Notes

This document describes how AI tools were used during the development of the Smart Expense Tracker API.

## Tools Used

- **Claude (Antigravity IDE)** — Used as a pair-programming assistant throughout the project.

---

## 1. Which parts were AI-generated vs. written by me

### AI-Generated (with my direction and review)

- **Project scaffolding**: `package.json`, `.gitignore`, and the overall directory structure. I specified the stack (Node.js + Express) and the AI generated the boilerplate configuration.
- **Expense model** (`src/models/expense.js`): The AI generated the `ExpenseStore` class with CRUD methods and JSON file persistence. I reviewed the logic and specifically requested floating-point rounding in `getSummary()` to avoid precision issues like `0.1 + 0.2 = 0.30000000000000004`.
- **Route handlers** (`src/routes/expenses.js`): The AI generated the Express routes with `express-validator` middleware. I reviewed each validation rule and confirmed the date validation logic that guards against impossible dates (e.g., Feb 30).
- **Swagger annotations**: The JSDoc-based OpenAPI annotations in the route file were AI-generated. I verified they produce correct Swagger UI output.
- **Test suite** (`tests/expenses.test.js`): The AI generated the initial test structure. I reviewed each test case, confirmed expected status codes, and asked for additional edge-case tests (floating-point precision, impossible dates, whitespace trimming).

### Written/Designed by me

- **Architecture decisions**: I chose to separate `app.js` from `server.js` (so tests can import the app without starting a listener), use a singleton store pattern, and include case-insensitive category filtering.
- **API design**: I defined the endpoint structure, response formats, and status code semantics (201 for creation, 404 for not-found, 400 for validation errors).
- **Requirements interpretation**: I decided to make category filtering case-insensitive for better UX, use UUID v4 for IDs, and accept only `YYYY-MM-DD` date format with real calendar-date validation.

---

## 2. What I validated, tested, or changed

- **Floating-point rounding**: I tested the summary endpoint with `0.1 + 0.2` and caught that the initial implementation had precision errors. Added `Math.round(value * 100) / 100` rounding in the model's `getSummary()` method.
- **Date validation**: I tested edge cases like `2026-02-30` and `31-07-2026`. The initial regex-only validation accepted `2026-02-30` because JavaScript's `Date` silently rolls it to March 2. I added a post-parse check that compares the parsed date components back to the input to catch these.
- **Test isolation**: I verified that each test starts with a clean store by calling `store.clear()` in `beforeEach`, ensuring tests don't depend on execution order.
- **UUID validation on path params**: I added UUID format validation on `GET /expenses/:id` and `DELETE /expenses/:id` so that clearly invalid IDs get a 400 instead of hitting the store lookup.
- **App/server separation**: I confirmed that the test suite works without starting a real HTTP listener by importing `app.js` directly (Supertest handles this).

---

## 3. AI suggestions I decided not to use

- **MongoDB/Mongoose**: The AI initially suggested using MongoDB for storage. I declined because the requirements explicitly stated "in memory or a local JSON file; no database is required," and adding a database would create unnecessary setup complexity for reviewers.
- **TypeScript**: The AI suggested TypeScript for better type safety. I chose plain JavaScript to keep the setup simpler and the project more accessible — TypeScript would add a compile step that doesn't add value for a project of this scope.
- **Rate limiting middleware**: The AI suggested adding `express-rate-limit`. I decided this was out of scope for a personal expense tracker and would add unnecessary complexity without demonstrating meaningful new skills for this assignment.
- **Environment variable library (dotenv)**: The AI suggested using `dotenv` for configuration. Since the only configurable value is `PORT` (which Node.js reads from `process.env` natively), I skipped the extra dependency.
