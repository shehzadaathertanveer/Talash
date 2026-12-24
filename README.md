# TALASH — Find it. Fast.

A full-stack **MERN** search & listings platform: post anything (electronics, cars, property, jobs…), search it, and discover what's around you.

```
TALASH/
├── frontend/   # React 19 + Vite 8 + Tailwind CSS 4 + React Router 7 + Axios
└── backend/    # Node.js + Express 5 + MongoDB (Mongoose 9) + JWT auth + bcrypt
```

## Architecture

**Frontend** (`frontend/src`)

```
components/   Navbar, Footer, ListingCard, ListingForm, Icons
context/      AuthContext (session state) + auth.context
hooks/        useAuth
layouts/      MainLayout, AuthLayout
pages/        Home, Login, Register, Dashboard, NotFound
routes/       AppRoutes, ProtectedRoute
services/     api (axios instance + JWT interceptor), auth.service, listing.service
utils/        constants (categories), format (price, timeAgo, initials)
```

**Backend** (`backend/src`)

```
config/       env.js (env validation), db.js (Mongo connection)
models/       User.js, Listing.js (Mongoose schemas)
controllers/  auth.controller.js, listing.controller.js
routes/       auth.routes.js, listing.routes.js, index.js
middleware/   auth.middleware.js (JWT protect), error.middleware.js (404 + central errors)
utils/        generateToken.js
app.js        Express app (cors, json, routes, error handlers)
server.js     HTTP server + graceful shutdown
seed.js       Demo data seeder
```

## Getting started

Prerequisites: **Node.js 22+**, **MongoDB** running locally on `27017` (or a MongoDB Atlas URI).

### 1. Backend

```bash
cd backend
npm install
# .env is already created — copy .env.example and edit values for your machine
npm run seed     # optional: demo account + 9 sample listings (wipes the DB)
npm run dev      # http://localhost:5050
```

`backend/.env`

```env
PORT=5050
NODE_ENV=development
CLIENT_URL=http://localhost:5174
MONGODB_URI=mongodb://127.0.0.1:27017/talash
JWT_SECRET=<long random string>
JWT_EXPIRES_IN=7d
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev      # http://localhost:5174
```

Vite proxies `/api` → `http://localhost:5050`, so no CORS setup is needed in development.
To point at a different API, create `frontend/.env` with `VITE_API_URL=https://your-api.example.com/api`.

**Demo login (after seeding):** `demo@talash.app` / `talash1234`

## API

Base URL: `http://localhost:5050/api`

| Method   | Endpoint         | Auth   | Description                                                 |
| -------- | ---------------- | ------ | ----------------------------------------------------------- |
| `GET`    | `/health`        | –      | Service + database status                                   |
| `POST`   | `/auth/register` | –      | Create account → `{ user, token }`                          |
| `POST`   | `/auth/login`    | –      | Log in → `{ user, token }`                                  |
| `GET`    | `/auth/me`       | Bearer | Current user                                                |
| `GET`    | `/listings`      | –      | Open listings. Query: `search`, `category`, `page`, `limit` |
| `GET`    | `/listings/mine` | Bearer | Listings owned by the current user                          |
| `GET`    | `/listings/:id`  | –      | Single listing                                              |
| `POST`   | `/listings`      | Bearer | Create listing `{ title, description, category, price, location }` |
| `DELETE` | `/listings/:id`  | Bearer | Delete own listing                                          |

Protected routes expect `Authorization: Bearer <token>`.
Responses follow `{ success: true, data }` or `{ success: false, message, errors? }`.

## Production build

```bash
cd frontend && npm run build     # → frontend/dist (static site)
cd backend && npm start          # requires NODE_ENV=production on a server, serves JSON API
```

Deploy `frontend/dist` to any static host (Vercel, Netlify, Nginx) and `backend` to a Node host (Render, Railway, VPS) with `CLIENT_URL` set to the frontend origin.
