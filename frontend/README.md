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
              BaseTileLayer (Esri Light Gray tiles -> OpenTopoMap fallback), MapView (Leaflet
              markers, radius circle, user dot, popups), LocationPicker (tap/drag pin), PlaceCard,
              PlaceForm, ReviewForm, StarRating (Stars + StarPicker), CategoryIcon (line glyphs)
context/      AuthContext (JWT session in localStorage key `talash_token`)
hooks/        useAuth, useGeolocation (browser Geolocation API)
layouts/      MainLayout, AuthLayout (editorial two-column auth pages)
pages/        Home (tagline hero, search, filters, sort, map + list, live OpenStreetMap search,
              OSM import, pagination), PlaceDetails (info, map, reviews, write/edit/delete review,
              delete own place), AddPlace (map picker + form), Dashboard (your places + stats),
              Login, Register, NotFound
routes/       AppRoutes (lazy-loaded pages + Suspense), ProtectedRoute
services/     api (axios instance, JWT interceptor, error helper), auth.service,
              place.service, geo.service
utils/        constants (categories, sort options, radii, tile sources), format (price level,
              distance, timeAgo, initials, placeCoords), glyphs (category SVG glyphs)
```

## Notes

- Design language: **warm print / street atlas** — paper, cream, ink and vermilion palette; Fraunces
  (display), Space Grotesk (UI) and IBM Plex Mono (labels) self-hosted via `@fontsource` packages;
  hard offset shadows, dotted paper background, custom category glyphs. The tagline
  “Where your Talash ends.” appears in the hero, navbar, footer and page title.
- Map tiles: Esri Light Gray Canvas (base + labels) by default with automatic fallback to
  OpenTopoMap if several tiles fail to load. Both are free and need no API key; attribution is
  displayed on the map.
- Home paints results from TALASH's database instantly, then—for keyword searches or sparse
  areas—asks the API for live OpenStreetMap matches (`live=1`) and shows a small
  “OpenStreetMap · +N new” badge while keeping previous results on screen. Loading states mention
  OpenStreetMap so a search never looks stuck.
- The home page tries the browser Geolocation API on load and falls back to Lahore, Pakistan;
  visitors can search any city / area in the world from the location bar.
- "Import from OpenStreetMap" is shown to logged-in users and pulls nearby shops through the
  backend's Overpass mirror chain (free, cached).
- Category chips wrap inside the location panel on mobile; below `lg` the results area switches
  between **List** and **Map** views, while desktop shows the list beside a sticky map.

See the root [`README.md`](../README.md) for the full project setup, free-services chain and API
reference.
