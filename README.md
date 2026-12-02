# SMART CART
### AI-Powered QR Based Shopping Cart and Billing System

A full-stack Final Year BCA project implementing a QR-driven retail shopping cart with real-time billing, PDF invoicing, admin analytics dashboard, and a simple AI-style product recommendation engine.

---

## 1. Tech Stack

**Frontend:** React.js, React Router DOM, Material UI, Axios, Context API, Chart.js, html5-qrcode
**Backend:** Node.js, Express.js, JWT Authentication, bcrypt, multer, PDFKit, qrcode
**Database:** MySQL

---

## 2. Project Structure

```
Project_SmartCart/
├── database/
│   ├── schema.sql        # Tables + foreign keys
│   └── seed.sql          # Sample dummy data
├── backend/
│   ├── config/           # MySQL connection pool
│   ├── controllers/      # Route handlers
│   ├── middleware/       # Auth, admin, validation, upload, error handling
│   ├── models/           # Raw SQL data access layer
│   ├── routes/           # Express routers
│   ├── services/         # Recommendation + invoice services
│   ├── utils/            # JWT, QR code, PDF, pagination helpers
│   ├── uploads/           # Product images + generated QR codes
│   ├── tests/            # Jest + Supertest API tests
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── components/   # Navbar, Sidebar, ProductCard, QRScanner, etc.
    │   ├── pages/
    │   │   ├── public/      # Login, Register, Home, Products, ProductDetails
    │   │   ├── customer/    # Cart, Checkout, Invoice, OrderHistory, Profile
    │   │   └── admin/       # Dashboard, ManageProducts, ManageOrders, ManageUsers, Reports
    │   ├── layouts/      # MainLayout (storefront), AdminLayout (sidebar)
    │   ├── context/      # AuthContext, CartContext
    │   ├── hooks/        # useAuth, useCart
    │   ├── services/     # Axios API wrappers
    │   ├── routes/       # AppRoutes, ProtectedRoute, AdminRoute
    │   └── tests/        # Vitest + Testing Library tests
    └── .env.example
```

---

## 3. Prerequisites

- Node.js 18+ and npm
- MySQL 8+
- A webcam (for the QR scanner feature)

---

## 4. Database Setup

1. Start MySQL and open a client (MySQL Workbench, CLI, or similar).
2. Run the schema script to create the database and tables:
   ```
   mysql -u root -p < database/schema.sql
   ```
3. Load sample dummy data (categories, products, admin + customer users):
   ```
   mysql -u root -p < database/seed.sql
   ```
4. Default seeded accounts (password for all: `Password@123`):
   - Admin: `admin@smartcart.com`
   - Customer: `vishal@example.com`

---

## 5. Backend Setup

```
cd backend
npm install
copy .env.example .env     # on Windows (use `cp` on macOS/Linux)
```

Edit `.env` and set your MySQL credentials and a strong `JWT_SECRET`.

Run the API server:
```
npm run dev      # development with nodemon
npm start        # production
```

The API will be available at `http://localhost:5000/api`.

Run backend tests:
```
npm test
```

---

## 6. Frontend Setup

```
cd frontend
npm install
copy .env.example .env
npm start
```

The app will be available at `http://localhost:5173`. Vite is pre-configured to proxy `/api` and `/uploads` requests to `http://localhost:5000`.

Run frontend tests:
```
npm test
```

---

## 7. Core Features

### Customer
- Register / Login (JWT-secured)
- Browse, search, filter and sort products
- Scan a product's QR code via webcam to instantly add it to the cart
- Manage cart (update quantity, remove items) with a real-time bill summary (subtotal + GST)
- Checkout with a simulated payment method and place an order
- Download a PDF tax invoice and view full order history
- View "Customers also bought" recommendations on product pages

### Admin
- Dashboard with total users, products, orders, sales, and monthly/daily revenue charts
- Manage Products: create/edit/delete with image upload; QR code auto-generated per product
- Manage Orders: view all orders and update status (pending → paid → shipped → completed/cancelled)
- Manage Users: toggle active status and change roles
- Reports: top-selling products and revenue breakdown charts

---

## 8. Security Measures

- Passwords hashed with bcrypt (10 salt rounds)
- JWT-based stateless authentication with role claims
- Role-based middleware (`protect`, `admin`) guarding sensitive routes
- Parameterized SQL queries throughout (mysql2 placeholders) to prevent SQL injection
- Centralized request validation via express-validator
- Helmet for secure HTTP headers, CORS restricted to the configured client origin
- Secrets and credentials kept out of source control via `.env` (see `.env.example`)
- File upload validation (type + size limits) via multer

---

## 9. API Summary

| Area | Endpoint | Method | Auth |
|---|---|---|---|
| Auth | `/api/auth/register` | POST | Public |
| Auth | `/api/auth/login` | POST | Public |
| Auth | `/api/auth/profile` | GET/PUT | Customer/Admin |
| Products | `/api/products` | GET/POST | Public / Admin |
| Products | `/api/products/:id` | GET/PUT/DELETE | Public / Admin |
| Products | `/api/products/scan/:sku` | GET | Public (QR scan lookup) |
| Categories | `/api/categories` | GET | Public |
| Cart | `/api/cart`, `/api/cart/add`, `/api/cart/update`, `/api/cart/remove` | GET/POST/PUT/DELETE | Customer |
| Orders | `/api/orders/create`, `/api/orders/history`, `/api/orders/:id`, `/api/orders/:id/invoice` | POST/GET | Customer |
| Orders (admin) | `/api/orders`, `/api/orders/:id/status` | GET/PUT | Admin |
| Payment | `/api/payment/create` | POST | Customer |
| Admin | `/api/admin/dashboard`, `/api/admin/users` | GET/PUT | Admin |

---

## 10. Notes for Production Deployment

- Set `NODE_ENV=production` and serve the frontend `dist/` build behind a reverse proxy (e.g., Nginx) or via a CDN.
- Use a managed MySQL instance and enable SSL connections.
- Store `uploads/` on persistent/object storage (e.g., S3) instead of local disk for horizontal scaling.
- Rotate `JWT_SECRET` and use short-lived tokens with refresh tokens for stronger security in a real deployment.
