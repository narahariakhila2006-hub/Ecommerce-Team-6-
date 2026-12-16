# ShopEZ — E-Commerce & Inventory Management System

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application combining a modern online shopping experience with multi-role retail operations, inventory control, supplier procurement, and delivery verification.

---

## Features by Role

### Customer (`user`)
- Register, log in, manage profile & multiple saved shipping addresses
- Browse product catalog with category, price range, keyword, SKU, and barcode search
- View product details, variants, stock availability, and verified customer reviews
- Personalized product recommendations based on order and wishlist history
- Shopping cart, wishlist, coupon code validation (`WELCOME10`, `SHOPEZ250`), and mock payment checkout
- Track order timelines, view delivery verification OTP, cancel pending orders, and request returns

### Seller (`seller`)
- Dedicated Seller Dashboard with store revenue, order counts, and low-stock alerts
- Full CRUD for seller products including `multer` image upload, SKU, barcode, warehouse assignment, and manual stock adjustments
- Advance order fulfillment statuses (`confirmed`, `packed`, `shipped`) and inspect stock movement logs & reports

### Delivery Partner (`delivery`)
- Dedicated Delivery Workspace showing assigned customer deliveries and return pickups
- Mark orders `out_for_delivery` and confirm `delivered` using the customer's 4-digit OTP verification code
- Complete return pickups (automatically restores product stock and records a `StockLog`)

### Administrator (`admin`)
- Admin Command Center with KPIs, daily revenue chart, moving-average sales prediction, and 10% platform commission summary
- Manage users, sellers, delivery partners, categories, warehouses, suppliers, supplier purchase orders (PO), coupons, banners, orders, and reports
- Receive automatic in-app low-stock notifications whenever stock reaches a product's reorder threshold

---

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React, Context API
- **Backend:** Node.js, Express.js (ES Modules), Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database:** MongoDB

---

## Folder Structure (Strict MVC Pattern)

```text
├── client/                     # React + Vite frontend
│   └── src/
│       ├── components/         # Reusable UI primitives (Table, Modal, Card, Badge, etc.)
│       ├── context/            # AuthContext, CartContext, ToastContext
│       ├── layouts/            # DashboardLayout
│       ├── pages/              # Views per role (Shop, Cart, Orders, Dashboards, Inventory)
│       ├── services/           # Axios API service layer (uses services/api.js)
│       └── utils/              # Shared formatters & role helpers
└── server/                     # Node + Express API
    ├── config/db.js            # MongoDB connection
    ├── controllers/            # Business logic only (try/catch -> next(error))
    ├── middleware/             # authMiddleware (protect, authorize), errorMiddleware, uploadMiddleware
    ├── models/                 # Mongoose schemas only
    ├── routes/                 # URL -> controller mappings
    ├── uploads/                # Multer uploaded images served at /uploads
    ├── utils/                  # generateToken, inventoryHelper (stock + logs + alerts)
    ├── app.js                  # Express app & route mounting
    ├── server.js               # Server entry point
    └── seed.js                 # Database seeder
```

---

## Setup & Installation

1. **Prerequisites:** Node.js 18+ and a running local MongoDB instance (`mongodb://localhost:27017`).
2. **Configure environment variables:**
   - Copy `server/.env.example` to `server/.env`
   - Copy `client/.env.example` to `client/.env`
3. **Install dependencies:**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
4. **Seed sample data:**
   ```bash
   cd server
   npm run seed
   ```
5. **Run both servers (two terminals):**
   ```bash
   # Terminal 1 (Backend on port 5000)
   cd server
   npm run dev

   # Terminal 2 (Frontend on port 5173)
   cd client
   npm run dev
   ```

---

## Seeded Login Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@shopez.com` | `Password@123` |
| **Customer (`user`)** | `customer@shopez.com` | `Password@123` |
| **Seller (`seller`)** | `seller@shopez.com` | `Password@123` |
| **Delivery (`delivery`)** | `delivery@shopez.com` | `Password@123` |

---

## REST API Overview

| Resource | Endpoints | Access |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile` | Public / Private |
| **Users** | `GET / POST /api/users`, `PUT / DELETE /api/users/:id` | Admin |
| **Categories** | `GET /api/categories`, `POST / PUT / DELETE /api/categories` | Public / Admin |
| **Warehouses** | `GET /api/warehouses`, `POST / PUT / DELETE /api/warehouses` | Admin, Seller / Admin |
| **Products** | `GET /api/products`, `GET /api/products/recommendations`, `GET /api/products/low-stock`, `POST / PUT / PATCH :id/stock / DELETE` | Public / Admin, Seller |
| **Reviews** | `GET /api/reviews/product/:productId`, `POST /api/reviews`, `DELETE /api/reviews/:id` | Public / Private |
| **Cart & Wishlist** | `GET / POST / PUT / DELETE /api/cart`, `GET /api/wishlist`, `POST /api/wishlist/toggle/:productId` | Private |
| **Coupons & Banners** | `GET / POST /api/coupons`, `POST /api/coupons/validate`, `GET / POST / DELETE /api/banners` | Private / Admin |
| **Orders** | `GET / POST /api/orders`, `POST :id/pay`, `PUT :id/status`, `POST :id/cancel`, `POST :id/return` | Role-scoped |
| **Suppliers & POs** | `GET / POST / PUT / DELETE /api/suppliers`, `GET / POST /api/purchases`, `PUT :id/receive` | Admin |
| **Logs & Analytics** | `GET /api/stock-logs`, `GET /api/analytics/overview`, `GET /api/analytics/reports`, `GET /api/analytics/sales-prediction` | Admin, Seller |
| **Notifications** | `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all` | Private |

---

## Screenshots
- `[Placeholder: Login & Role Quick-Select Screen]`
- `[Placeholder: Customer Storefront, Banners & Recommendations]`
- `[Placeholder: Cart, Coupon Validation & Mock Payment Checkout]`
- `[Placeholder: Admin Command Center & Sales Prediction]`
- `[Placeholder: Inventory Products, Stock Logs & Purchase Orders]`
- `[Placeholder: Delivery Partner OTP Verification Flow]`
