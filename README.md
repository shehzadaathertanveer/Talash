# TALASH — Where your Talash ends

**TALASH** is a free, open-data **hyperlocal discovery** app. You are somewhere new and want
something — a shappata role, a pharmacy, a mobile repair shop, a tailor — TALASH shows every
matching place within your chosen radius on a live map, with real ratings and reviews, sortable by
distance, rating, popularity, price or newest.

Built with the **MERN** stack and **zero paid APIs**: maps, place data, area search and geocoding
all run on free / open-source services.

```
TALASH/
├── frontend/   # React 19 + Vite 8 + Tailwind CSS 4 + React Router 7 + Leaflet + Axios
└── backend/    # Node.js + Express 5 + MongoDB (Mongoose 9) + JWT auth + bcrypt
```

## Features

- **Nearby geo search** — MongoDB `2dsphere` `$geoNear` within 1–50 km of any point on Earth.
- **Real keyword search** — multi-word queries must all match (name, description, tags, address,
  category or a category alias) across TALASH's own MongoDB data **and** live OpenStreetMap
  results for the chosen radius (try `shappata role`, `pharmacy`, `biryani`, `mobile repair`,
  `coffee`). Live results are auto-imported (idempotent by `osmId`) and cached, so searching works
  for any place on Earth — not just seeded cities.
- **Category filters** — food, cafés, grocery, pharmacy, health, electronics, fashion, furniture,
  services, education, other.
- **Sorting** — nearest first, top rated, most reviewed, price low→high, price high→low, newest.
- **Live map** — Leaflet with free Esri Light Gray Canvas tiles (automatic OpenTopoMap fallback),
  custom category pins, search-radius circle, "you are here" dot, map popups and mobile List / Map
  switch.
- **Anywhere on Earth** — browser geolocation on load (with friendly fallback), a free area / city
  search bar (Photon → Nominatim) and reverse geocoding to name your current area.
- **Import nearby from OpenStreetMap** — logged-in users can pull real shops and amenities around
  them from public Overpass mirrors (tried in order for reachability), cached in memory and MongoDB
  so each area is fetched once.
- **Places** — add a place with a Leaflet map picker (tap / drag pin), edit-free simple form, delete
  your own places; imported places remember their source.
- **Reviews & ratings** — 1–5 stars, one review per user per place (post, update, delete), live
  average rating + review count kept in sync; paginated review list.
- **Accounts** — JWT auth (register, log in, session restore, protected routes).
- **Warm print / street-atlas design** — editorial serif + grotesk + mono typography (self-hosted
  Fraunces, Space Grotesk, IBM Plex Mono), paper background, vermilion accents, custom line glyphs,
  tagline “Where your Talash ends.”, mobile-first layout with a list/map switch, desktop split
  list + sticky map, accessible labels and focus states.

## Free services (no API keys, no billing)

| Purpose | Providers (automatic fallback) | Caching |
| --- | --- | --- |
| Live keyword search | Nominatim (OpenStreetMap, bounded to the search radius) → Overpass tag/name search across mirrors | 10 min memory + MongoDB |
| Area import (Overpass) | `overpass-api.de`, `z.overpass-api.de`, `maps.mail.ru`, `overpass.osm.ch`, `kumi.systems`, `private.coffee` (tried in order) | 10 min memory + MongoDB |
| Area search | Photon (komoot) → Nominatim (OpenStreetMap) | 10 min |
| Reverse geocoding | Photon → Nominatim | 30 min |
| Map tiles | Esri Light Gray Canvas (free, no key) + labels → OpenTopoMap fallback | Browser cache |

Every upstream call has a timeout and falls back to the next provider, so the app keeps working
from different networks and regions. No ads, no tracking, no paid APIs.

## Architecture

**Frontend** (`frontend/src`)

```
components/   Navbar, Footer, AreaSearch, BaseTileLayer, MapView, LocationPicker,
              PlaceCard, PlaceForm, ReviewForm, StarRating, CategoryIcon
context/      AuthContext (session state) + auth.context
hooks/        useAuth, useGeolocation
layouts/      MainLayout, AuthLayout
pages/        Home, PlaceDetails, AddPlace, Dashboard, Login, Register, NotFound
routes/       AppRoutes (lazy-loaded routes + Suspense), ProtectedRoute
services/     api (axios + JWT interceptor + error helper), auth.service,
              place.service, geo.service
utils/        constants (categories, sort, radius, tile sources), format, glyphs
```

**Backend** (`backend/src`)

```
config/       env.js (env validation), db.js (Mongo connection)
models/       User, Place (GeoJSON + 2dsphere + sparse osmId), Review (unique per user/place)
controllers/  auth, place (geo search, live search, CRUD, OSM import), review (upsert/delete), geo
routes/       auth, place, review, geo, index
middleware/   auth.middleware (JWT protect), error.middleware (404 + central errors)
utils/        generateToken, recalculatePlaceRating, osm (Overpass + Nominatim mapping),
              poiSearch (live bounded POI search), geocode (Photon/Nominatim), cache
app.js        Express app (cors, json, routes, error handlers)
server.js     HTTP server + graceful shutdown
seed.js       Demo data seeder
```

## Getting started

Prerequisites: **Node.js 22+** and **MongoDB** running locally on `27017` (or a MongoDB Atlas URI).

### 1. Backend

```bash
cd backend
npm install
# .env is already created — copy .env.example and edit values for your machine
npm run seed     # demo users, 12 Lahore places + 25 reviews (wipes places/users/reviews)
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

> Ports: the backend uses **5050** and the frontend uses **5174** (`strictPort: true` so Vite fails
> loudly instead of silently picking another port).

**Demo login (after seeding):** `demo@talash.app` / `talash1234` (tap the demo hint on the login
page to fill it).

## API

Base URL: `http://localhost:5050/api`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | – | Service + database status |
| `POST` | `/auth/register` | – | Create account → `{ user, token }` |
| `POST` | `/auth/login` | – | Log in → `{ user, token }` |
| `GET` | `/auth/me` | Bearer | Current user |
| `GET` | `/geo/search?q=` | – | Area / city autocomplete (Photon → Nominatim) |
| `GET` | `/geo/reverse?lat=&lng=` | – | Human-readable area name for coordinates |
| `GET` | `/places` | – | Nearby places. Query: `lat`, `lng`, `radius` (0.5–50 km), `search`, `category`, `sort` (`distance`\|`rating`\|`reviews`\|`price_asc`\|`price_desc`\|`newest`), `page`, `limit` (max 50), `live=1` (pull matching real places from OpenStreetMap when searching or when the area has few places; failures never break the request) → `{ items, pagination, center, radiusKm, sort, live }` where `live` is `null` or `{ source: 'openstreetmap', fetched, imported, error }` |
| `GET` | `/places/mine` | Bearer | Places added by the current user |
| `POST` | `/places/import-osm` | Bearer | Import nearby POIs from OpenStreetMap `{ lat, lng, radiusKm }` (clamped 0.3–10 km) → `{ fetched, imported, alreadyKnown }` |
| `GET` | `/places/:id` | – | Single place with `addedBy.name` |
| `POST` | `/places` | Bearer | Create place `{ name, description?, category, priceLevel (1–4), address?, phone?, tags?, lat, lng }` |
| `DELETE` | `/places/:id` | Bearer | Delete own place (and its reviews) |
| `GET` | `/places/:placeId/reviews?page=&limit=` | – | Paginated reviews (newest first) with author name |
| `POST` | `/places/:placeId/reviews` | Bearer | Create or update your review `{ rating (1–5), comment? }` → `{ review, place: { rating, reviewCount } }` |
| `DELETE` | `/places/:placeId/reviews/:reviewId` | Bearer | Delete your own review → `{ id, place: { rating, reviewCount } }` |

Protected routes expect `Authorization: Bearer <token>`.
Responses follow `{ success: true, data }` or `{ success: false, message, errors? }`.

### Data notes

- Coordinates are stored as GeoJSON: `location: { type: 'Point', coordinates: [lng, lat] }`.
- `2dsphere` + `{ osmId: 1 }` unique sparse + `{ rating: -1, reviewCount: -1 }` indexes are created
  by Mongoose. The seeder uses `deleteMany` + `syncIndexes()` (never `dropDatabase`) so indexes stay.
- Imported places have `source: 'osm'` and a unique `osmId` (e.g. `node/123`), so re-importing is
  idempotent. User-added places have `source: 'user'` and `addedBy` set.
- Live keyword search runs Nominatim bounded to the search radius (viewbox, patched by 18%) and
  falls back to an Overpass name/tag search across the mirror chain. Only real POI categories are
  kept, results are filtered to the radius, cached for 10 minutes and upserted into MongoDB so
  normal sorting, pagination and reviews apply to them too.

## Verification

```bash
cd frontend
npm run lint     # oxlint — 0 warnings
npm run build    # production build → dist/ (route-level code splitting)
```

## Production build

```bash
cd frontend && npm run build     # → frontend/dist (static site)
cd backend && npm start          # requires NODE_ENV=production on a server, serves JSON API
```

Deploy `frontend/dist` to any static host (Vercel, Netlify, Nginx) and `backend` to a Node host
(Render, Railway, VPS) with `CLIENT_URL` set to the frontend origin. For HTTPS deployments the
browser Geolocation API works out of the box; visitors can always search any area instead.
