# Fastkart — Cloud-Native E-Commerce Platform

A full-stack, cloud-native e-commerce platform built with a microservice-style modular Express backend and a bold, minimalist React + Tailwind CSS frontend.

## Architecture Overview

```text
E_commerce/
├── client/                     # React (Vite) + Tailwind CSS + Zustand + Framer Motion
│   └── src/
│       ├── components/         # Navbar, CartDrawer, ProductCard, ToastContainer, Route guards
│       ├── pages/              # Login, Register, Catalog, ProductDetail, Cart, Checkout, PaymentProcessing, OrderSuccess, Orders, OrderDetail, Admin
│       ├── services/           # Axios API layer with JWT interceptor & 401 auto-logout
│       ├── store/              # Zustand stores (auth, cart, theme, toast)
│       └── utils/              # Currency, date, card input formatting
├── server/                     # Node.js + Express + Mongoose
│   └── src/
│       ├── services/           # Independent microservice modules (routes, controller, model, validation, service)
│       │   ├── auth-service/
│       │   ├── catalog-service/
│       │   ├── cart-service/
│       │   ├── order-service/
│       │   └── payment-service/
│       ├── shared/             # Config, DB, structured JSON logger, errors, middlewares
│       ├── scripts/seed.js     # Seeds 24 products + admin & user accounts
│       ├── app.js              # Express app, probes (/health, /ready), /api/v1 router
│       └── server.js           # HTTP server & SIGTERM/SIGINT graceful shutdown
├── api.http                    # VS Code REST Client collection
└── postman_collection.json     # Postman v2.1 collection
```

### Cloud-Native Engineering Patterns
- **Microservice Module Isolation**: Each domain (`auth`, `catalog`, `cart`, `order`, `payment`) owns its own `model.js`, `validation.js`, `service.js`, `controller.js`, and `routes.js`. Cross-service calls occur strictly through `service.js` functions — never cross-importing Mongoose models.
- **Stateless Auth**: JWT bearer authentication only; zero server-side sessions.
- **Health & Readiness Probes**: `GET /health` (liveness) and `GET /ready` (verifies MongoDB connection and runs an admin ping).
- **Observability**: `X-Request-Id` correlation headers + structured JSON logging (`timestamp`, `level`, `requestId`, `method`, `path`, `status`, `responseTimeMs`).
- **Idempotency Keys**: `Idempotency-Key` support on `POST /api/v1/orders` and `POST /api/v1/payments/simulate` prevents duplicate orders or double charges on retries.
- **Rate Limiting & Security**: `helmet`, `cors`, and `express-rate-limit` on `/api/v1/auth` and `/api/v1/payments`.
- **Graceful Shutdown**: `SIGTERM` and `SIGINT` drain active HTTP connections and close MongoDB cleanly.

---

## Setup & Run Instructions

### Prerequisites
- Node.js 18+ (tested with Node 22)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI`)

### 1. Configure Environment Variables

**Server (`/server/.env`)** — copy from `/server/.env.example`:
```bash
cp server/.env.example server/.env
```
| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime environment |
| `PORT` | `5000` | API server port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/cloud_ecommerce` | MongoDB connection string |
| `JWT_SECRET` | `change_this...` | Secret used to sign/verify JWTs |
| `JWT_EXPIRES_IN` | `7d` | JWT expiration window |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s) |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (ms) |
| `RATE_LIMIT_AUTH_MAX` | `30` | Max auth requests per window |
| `RATE_LIMIT_PAYMENT_MAX` | `20` | Max payment requests per window |
| `PAYMENT_SIMULATION_DELAY_MS` | `1500` | Simulated gateway latency (ms) |

**Client (`/client/.env`)** — copy from `/client/.env.example`:
```bash
cp client/.env.example client/.env
```
| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api/v1` | Backend API base URL |

### 2. Install Dependencies, Seed Database & Start

```bash
# Terminal 1 — Backend
cd server
npm install
npm run seed
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Credentials & Test Cards

### Accounts
| Role | Email | Password |
| --- | --- | --- |
| **Customer** | `user@demo.com` | `User@123` |
| **Admin** | `admin@demo.com` | `Admin@123` |

### Simulated Payment Gateway Cards
| Card Number | Behavior |
| --- | --- |
| `4242 4242 4242 4242` | Always succeeds |
| `4000 0000 0000 0002` | Always fails |
| Any other valid 16-digit card | ~85% success / ~15% random decline |

---

## API Endpoint Reference

All API routes return a consistent envelope: `{ "success": boolean, "data": object | null, "error": object | null }`.

| Service | Method | Endpoint | Auth | Description |
| --- | --- | --- | --- | --- |
| Probes | `GET` | `/health` | Public | Liveness check |
| Probes | `GET` | `/ready` | Public | Readiness check (pings MongoDB) |
| Auth | `POST` | `/api/v1/auth/register` | Public | Register a new customer |
| Auth | `POST` | `/api/v1/auth/login` | Public | Login & issue JWT |
| Auth | `GET` | `/api/v1/auth/me` | JWT | Get authenticated user profile |
| Catalog | `GET` | `/api/v1/products` | Public | List products (`search`, `category`, `sort`, `page`, `limit`) |
| Catalog | `GET` | `/api/v1/products/:id` | Public | Get product details |
| Catalog | `POST` | `/api/v1/products` | Admin | Create a product |
| Catalog | `PUT` | `/api/v1/products/:id` | Admin | Update a product |
| Catalog | `DELETE` | `/api/v1/products/:id` | Admin | Delete a product |
| Cart | `GET` | `/api/v1/cart` | JWT | Get hydrated user cart & totals |
| Cart | `POST` | `/api/v1/cart/items` | JWT | Add item to cart |
| Cart | `PATCH` | `/api/v1/cart/items/:productId` | JWT | Update item quantity (`0` removes) |
| Cart | `DELETE` | `/api/v1/cart/items/:productId` | JWT | Remove item from cart |
| Cart | `DELETE` | `/api/v1/cart` | JWT | Clear cart |
| Orders | `POST` | `/api/v1/orders` | JWT | Create order snapshot from cart (`Idempotency-Key`) |
| Orders | `GET` | `/api/v1/orders` | JWT | List current user's orders |
| Orders | `GET` | `/api/v1/orders/:id` | JWT | Get order detail & status history |
| Orders | `GET` | `/api/v1/orders/admin/all` | Admin | List all orders |
| Orders | `PATCH` | `/api/v1/orders/:id/status` | Admin | Transition status (`PAID -> SHIPPED -> DELIVERED`) |
| Payments | `POST` | `/api/v1/payments/simulate` | JWT | Simulated gateway (`Idempotency-Key`, 1.5s delay) |
