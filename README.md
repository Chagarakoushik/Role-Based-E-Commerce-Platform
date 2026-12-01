# RoleCart — Role-Based E-Commerce Platform

A full-stack role-based e-commerce application supporting **Admin**, **Sales Person**, and **User (Customer)** roles with backend-enforced RBAC, direct Cloudinary image uploads, and Razorpay test-mode checkout with server-side HMAC-SHA256 signature verification.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide Icons, React Hot Toast
- **Backend:** Node.js, Express.js, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS
- **Database:** MongoDB (MongoDB Atlas / local MongoDB)
- **Integrations:** Cloudinary (image storage), Razorpay (test-mode payments)
- **Deployment Targets:** Render (Backend) + Vercel (Frontend)

---

## Folder Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB, Cloudinary, Razorpay helpers
│   │   ├── controllers/     # Auth, Users, Products, Cart, Wishlist, Orders
│   │   ├── middleware/      # JWT protect, authorizeRoles, multer memory upload, error handler
│   │   ├── models/          # User, Product, Cart, Wishlist, Order Mongoose schemas
│   │   ├── routes/          # REST API route definitions
│   │   ├── utils/           # AppError, asyncHandler, JWT helpers
│   │   ├── app.js           # Express app configuration
│   │   ├── server.js        # Server bootstrap
│   │   └── seed.js          # Demo users & sample products seed script
│   ├── tests/               # Node built-in test suite
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios instance & currency formatter
│   │   ├── components/      # Navbar, ProductCard, ProtectedRoute
│   │   ├── context/         # AuthContext, StoreContext (Cart & Wishlist)
│   │   ├── pages/           # Home, ProductDetail, ProductForm, Cart, Wishlist, Orders, SellerHub, AdminPanel
│   │   ├── utils/           # Razorpay checkout loader & handler
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── .env.example
├── .gitignore
├── render.yaml
├── IMPLEMENTATION_REPORT.md
└── README.md
```

---

## Setup & Local Installation

### 1. Clone the repository
```bash
git clone <your-github-repo-url>
cd Role-Based-E-Commerce-Platform
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MongoDB URI, JWT_SECRET, Cloudinary, and Razorpay test keys
npm run seed   # Seeds demo accounts and sample products
npm run dev    # Starts backend on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api and VITE_RAZORPAY_KEY_ID is set
npm run dev    # Starts frontend on http://localhost:5173
```

### 4. Run Backend Tests
```bash
cd backend
npm test
```

---

## Environment Variables (`.env.example`)

See [`.env.example`](./.env.example), [`backend/.env.example`](./backend/.env.example), and [`frontend/.env.example`](./frontend/.env.example):

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `PORT` | Backend | Server port (default `5000`) |
| `NODE_ENV` | Backend | `development` / `production` |
| `MONGODB_URI` | Backend | MongoDB connection string |
| `JWT_SECRET` | Backend | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | Backend | Token expiry (e.g. `7d`) |
| `CLIENT_URL` | Backend | Allowed frontend origin(s) for CORS |
| `CLOUDINARY_CLOUD_NAME` | Backend | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Backend | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Backend | Cloudinary API secret |
| `RAZORPAY_KEY_ID` | Backend | Razorpay Test Key ID (`rzp_test_...`) |
| `RAZORPAY_KEY_SECRET` | Backend | Razorpay Test Key Secret |
| `VITE_API_URL` | Frontend | Backend API base URL (e.g. `https://your-api.onrender.com/api`) |
| `VITE_RAZORPAY_KEY_ID` | Frontend | Razorpay Test Key ID (`rzp_test_...`) |

---

## Test Login Credentials (Seeded via `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `Password123!` |
| **Sales Person** | `sales@example.com` | `Password123!` |
| **Sales Person 2** | `sales2@example.com` | `Password123!` |
| **User (Customer)** | `user@example.com` | `Password123!` |

*(Quick-fill buttons for Admin, Sales Person, and User are also built into the Login page.)*

---

## Live Deployment URLs

- **Live Frontend (Vercel):** `https://<your-vercel-app>.vercel.app` *(Update after Vercel import)*
- **Live Backend (Render):** `https://<your-render-service>.onrender.com` *(Update after Render deploy)*

### Deploying to Render (Backend) & Vercel (Frontend)
1. **Render:** Connect the GitHub repository using [`render.yaml`](./render.yaml) (Root Directory: `backend`, Build: `npm install`, Start: `npm start`). Add all secrets from `backend/.env.example` in Render's Environment dashboard and set `CLIENT_URL` to your Vercel URL.
2. **Vercel:** Import the GitHub repository with Root Directory `frontend`, Build Command `npm run build`, Output Directory `dist`. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api` and `VITE_RAZORPAY_KEY_ID` to your Razorpay test key. [`frontend/vercel.json`](./frontend/vercel.json) handles SPA client-side routing rewrites.

---

## Screenshots

> Add 2–3 screenshots of the deployed application here before final submission:
> - `docs/screenshots/catalog.png` — Product listing, search, and filters
> - `docs/screenshots/checkout.png` — Cart and Razorpay test checkout
> - `docs/screenshots/admin-dashboard.png` — Role-based Admin / Seller dashboard

---

## Feature Completion Summary

| Feature | Implementation Summary |
| :--- | :--- |
| **Authentication** | JWT-based authentication (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) with `bcryptjs` password hashing (`saltRounds = 10`) before persistence. |
| **Role-Based Access** | Backend `protect` + `authorizeRoles(...)` middleware plus ownership checks. Admin has full control; Sales Person can create/edit/delete only their own products and view orders containing their products; Users can browse, manage cart/wishlist, and view their own orders. |
| **Product CRUD & Cloudinary** | Public listing with keyword search, category, min/max price, sorting, and pagination. Protected `POST/PUT/DELETE` using `multer` memory storage streamed directly to Cloudinary (only `imageUrl` and `cloudinaryPublicId` stored in MongoDB; never raw files on disk). |
| **Wishlist** | Persistent MongoDB wishlist per user (`GET/POST/DELETE /api/wishlist`) with toggle heart buttons and move-to-cart action. |
| **Cart** | Persistent MongoDB cart per user (`GET/POST/PUT/DELETE /api/cart`) with stock validation, live item count badge in navbar, quantity adjustment, and subtotal calculation. |
| **Razorpay Checkout** | Two-step test-mode checkout: backend calculates order total from DB prices (`POST /api/orders/create-razorpay-order`), frontend opens Razorpay modal, backend verifies `HMAC-SHA256` signature (`POST /api/orders/verify-payment`) before saving the order, decrementing stock, and clearing the cart. |
| **Role Dashboards & Orders** | User Order History (`/orders`), Sales Person Hub (`/seller/dashboard` with scoped seller items & subtotals), and Admin Control Panel (`/admin/dashboard` with sales stats, order status updates, user role management, and product management). |
| **Assumptions / Limitations** | Requires valid MongoDB URI, Cloudinary credentials, and Razorpay test keys in environment variables to run live uploads and payments. Self-registration allows `user` or `sales` roles only; `admin` accounts are seeded or promoted by an existing Admin. |
