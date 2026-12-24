# TALASH — Frontend

React 19 + Vite 8 + Tailwind CSS 4 + React Router 7 + Leaflet (react-leaflet) + Axios.

```bash
npm install
npm run dev      # http://localhost:5174 (proxies /api -> http://localhost:5050)
npm run build    # production build -> dist/
npm run lint     # oxlint
```

## What's inside (`src/`)

```
components/   Navbar (responsive menu), Footer, AreaSearch (free geocoder autocomplete),
              BaseTileLayer (Esri Dark Gray tiles -> OpenTopoMap fallback), MapView (Leaflet markers,
              radius circle, user dot, popups), LocationPicker (tap/drag pin), PlaceCard,
              PlaceForm, ReviewForm, StarRating (Stars + StarPicker)
context/      AuthContext (JWT session in localStorage key `talash_token`)
hooks/        useAuth, useGeolocation (browser Geolocation API)
layouts/      MainLayout, AuthLayout
pages/        Home (search, filters, sort, map + list, OSM import, pagination),
              PlaceDetails (info, map, reviews, write/edit/delete review, delete own place),
              AddPlace (map picker + form), Dashboard (your places + stats),
              Login, Register, NotFound
routes/       AppRoutes (lazy-loaded pages + Suspense), ProtectedRoute
services/     api (axios instance, JWT interceptor, error helper), auth.service,
              place.service, geo.service
utils/        constants (categories, sort options, radii, tile sources),
              format (price level, distance, timeAgo, initials, placeCoords)
```

## Notes

- Map tiles: Esri Dark Gray Canvas (base + labels) by default with automatic fallback to
  OpenTopoMap if several tiles fail to load. Both are free and need no API key; attribution is
  displayed on the map.
- The home page tries the browser Geolocation API on load and falls back to Lahore, Pakistan;
  visitors can search any city / area in the world from the location bar.
- "Import from OpenStreetMap" is shown to logged-in users and pulls nearby shops through the
  backend's Overpass mirror chain (free, cached).
- Category pills scroll horizontally on small screens; below `lg` the results area switches between
  **List** and **Map** views, while desktop shows the list beside a sticky map.

See the root [`README.md`](../README.md) for the full project setup, free-services chain and API
reference.
