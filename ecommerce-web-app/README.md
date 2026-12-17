# ShopNest — E-Commerce Web Application

A full-stack online store demo using HTML, CSS, JavaScript, Node.js, Express and MySQL.

## Included features

### Customer / User
- Register and sign in
- Browse product catalog
- Search products and filter by category
- Add products to a shopping bag
- Change quantities and remove cart items
- Checkout with a shipping address (demo only; no payment gateway)
- View order history and order status

### Admin
- Role-based admin-only routes
- Add, edit and remove products
- View all customer orders
- Update order status: placed, processing, shipped, delivered, cancelled

### Backend and database
- REST API using Express
- MySQL relational database
- Password hashing with bcrypt
- JWT authentication
- Authorization checks for admin endpoints
- Transactional checkout with stock validation and stock deduction
- SQL parameterized queries

## Requirements
- Node.js 18+
- MySQL 8+ or compatible
- npm

## Setup

1. Start MySQL (XAMPP, MySQL Workbench server, or another MySQL installation).
2. Open phpMyAdmin or MySQL Workbench and run `database.sql`. This creates the `shopnest` database and sample products.
3. In the project directory, install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env` and configure your MySQL connection:

   ```bash
   cp .env.example .env
   ```

   Example local XAMPP settings:

   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=shopnest
   JWT_SECRET=replace_with_a_long_random_secret
   ```

5. Start the server:

   ```bash
   npm start
   ```

   Development mode:

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000` and register a customer account.

## Create an admin account

For safety, public registration always creates a `user` role. To promote your own registered account, run this SQL in MySQL:

```sql
USE shopnest;
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

Sign out and sign in again so the new JWT includes the admin role.

## Project structure

```text
ecommerce-web-app/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── db.js
│   ├── middleware/
│   │   └── auth.js
│   └── routes/
│       ├── auth.js
│       ├── products.js
│       └── orders.js
├── database.sql
├── server.js
├── package.json
├── .env.example
└── README.md
```

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create user account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Signed in | Current user |
| GET | `/api/products` | Public | List active products |
| POST | `/api/products` | Admin | Create product |
| PUT | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Soft-remove product |
| POST | `/api/orders` | Signed in | Checkout/place order |
| GET | `/api/orders/my` | Signed in | Customer order history |
| GET | `/api/orders` | Admin | List all orders |
| PATCH | `/api/orders/:id/status` | Admin | Update order status |
| GET | `/api/health` | Public | Check server/database |

## Important notes

- Checkout is a demo flow: it records an order but does not collect payment. No payment gateway is integrated.
- Product images use remote Unsplash URLs; internet access is needed for those images.
- This is an educational project, not production-ready commerce software. Before production use, add payment-provider integration, stronger request validation, rate limiting, secure cookie/session strategy, HTTPS, CSRF protections where relevant, audit logging, and order cancellation/refund workflows.
- The frontend cart is stored in browser localStorage. Prices and stock are revalidated by the server during checkout.
