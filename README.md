# Smart Expense Tracker API

A RESTful API for managing personal expenses — add, view, filter, summarize, and delete expenses. Built with **Node.js** and **Express**.

## Features

- **Add** an expense with title, amount, category, and date
- **View** all expenses or filter by category (case-insensitive)
- **Summarize** total expenses overall and broken down by category
- **Get** a single expense by ID
- **Delete** an expense by ID
- **Swagger/OpenAPI docs** (bonus) at `/api-docs`
- **JSON file persistence** — data survives server restarts

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Validation**: express-validator
- **Testing**: Jest + Supertest
- **Docs**: swagger-ui-express + swagger-jsdoc

---

## 🚀 Getting Started — Clone to Run

### **Prerequisites**

- [Node.js](https://nodejs.org/) **v18 or higher**
- npm (comes with Node.js)
- Git

### **Step 1: Clone the Repository**

```bash
git clone https://github.com/<your-username>/smart-expense-tracker.git
cd smart-expense-tracker
```

### **Step 2: Install Dependencies**

```bash
npm install
```

### **Step 3: Start the Server**

```bash
npm start
```

> The server runs at **http://localhost:3000**
> Swagger docs are available at **http://localhost:3000/api-docs**

To use a custom port:

```bash
PORT=8080 npm start
```

### **Step 4: Run the Tests**

```bash
npm test
```

> **Expected output:** 26 tests passing across all endpoint groups.


---

## API Endpoints

### `POST /expenses` — Add an expense

```bash
curl -X POST http://localhost:3000/expenses \
  -H "Content-Type: application/json" \
  -d '{"title": "Lunch", "amount": 12.50, "category": "food", "date": "2026-07-31"}'
```

**Response (201):**
```json
{
  "id": "a1b2c3d4-...",
  "title": "Lunch",
  "amount": 12.5,
  "category": "food",
  "date": "2026-07-31"
}
```

### `GET /expenses` — List all expenses

```bash
curl http://localhost:3000/expenses
```

**Filter by category:**
```bash
curl http://localhost:3000/expenses?category=food
```

### `GET /expenses/summary` — Expense totals

```bash
curl http://localhost:3000/expenses/summary
```

**Response (200):**
```json
{
  "total": 56.25,
  "byCategory": {
    "food": 37.50,
    "transport": 18.75
  }
}
```

### `GET /expenses/:id` — Get a single expense

```bash
curl http://localhost:3000/expenses/<expense-id>
```

### `DELETE /expenses/:id` — Delete an expense

```bash
curl -X DELETE http://localhost:3000/expenses/<expense-id>
```

---

## Project Structure

```
DiligentProject/
├── package.json
├── README.md
├── AI_NOTES.md
├── src/
│   ├── app.js                  # Express app setup
│   ├── server.js               # Server entry point
│   ├── swagger.js              # OpenAPI/Swagger config
│   ├── models/
│   │   └── expense.js          # Data model + in-memory store
│   ├── routes/
│   │   └── expenses.js         # Route handlers + validation
│   └── middleware/
│       └── errorHandler.js     # Centralized error handler
├── tests/
│   └── expenses.test.js        # Test suite (Jest + Supertest)
└── data/
    └── expenses.json           # Auto-generated persistent storage
```

## ⭐ Bonus Feature

> **📄 OpenAPI/Swagger Documentation**
>
> Interactive API documentation is auto-generated from JSDoc annotations in the route handlers and served via **Swagger UI**.

**🔗 Access the docs:** Start the server and visit **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**

- **Try out all endpoints** directly from the browser — no curl needed
- **Auto-generated** from inline JSDoc annotations in the route files
- **Always in sync** with the actual API implementation

