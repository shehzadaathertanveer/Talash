// Live OpenStreetMap POI search (free, no API keys).
// Primary: Nominatim bounded to the search radius (fast, reliable, run by OpenStreetMap).
// Fallback: Overpass tag/name query across public mirrors when Nominatim finds nothing.
// Every result is converted to the TALASH place shape, filtered to the exact radius and cached.

import { cached } from './cache.js';
import { runOverpassQuery, toPlace, toPlaceFromNominatim } from './osm.js';

const USER_AGENT = 'TALASH/1.0 (free hyperlocal discovery app)';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const CACHE_TTL_MS = 10 * 60 * 1000;
const NOMINATIM_GAP_MS = 1150;

const STOP_WORDS = new Set([
  'near', 'me', 'in', 'at', 'the', 'a', 'an', 'best', 'top', 'good', 'cheap', 'around', 'close',
  'please', 'find', 'any', 'my', 'of', 'and', 'or', 'for', 'to', 'with', 'shop', 'store',
]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Nominatim asks for at most 1 request per second — serialise calls with a small gap.
let nominatimChain = Promise.resolve();
let lastNominatimCall = 0;

const nominatimGet = (url) => {
  const task = nominatimChain.then(async () => {
    const wait = NOMINATIM_GAP_MS - (Date.now() - lastNominatimCall);
    if (wait > 0) await sleep(wait);
    lastNominatimCall = Date.now();

    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) throw new Error(`Nominatim responded with ${response.status}`);
    return response.json();
  });

  nominatimChain = task.catch(() => {});
  return task;
};

const toRadians = (value) => (value * Math.PI) / 180;

const distanceKm = (lat1, lng1, lat2, lng2) => {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
};

const tokenize = (query) =>
  [
    ...new Set(
      String(query ?? '')
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((token) => token.length >= 2 && !STOP_WORDS.has(token)),
    ),
  ].slice(0, 5);

const haversine = (place, center) => {
  const [lng, lat] = place.location.coordinates;
  return distanceKm(center.lat, center.lng, lat, lng);
};

// ---- Nominatim ----

const searchNominatimOnce = async ({ lat, lng, radiusKm, query }) => {
  const pad = 1.18;
  const dLat = (radiusKm / 111) * pad;
  const dLng = (radiusKm / (111 * Math.max(0.2, Math.cos(toRadians(lat))))) * pad;
  const left = Math.max(-180, lng - dLng);
  const right = Math.min(180, lng + dLng);
  const top = Math.min(90, lat + dLat);
  const bottom = Math.max(-90, lat - dLat);

  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    extratags: '1',
    namedetails: '1',
    limit: '30',
    'accept-language': 'en',
    bounded: '1',
    dedupe: '1',
    lat: String(lat),
    lon: String(lng),
    viewbox: `${left},${top},${right},${bottom}`,
  });

  const payload = await nominatimGet(`${NOMINATIM_URL}?${params}`);
  if (!Array.isArray(payload)) return [];

  return payload
    .map(toPlaceFromNominatim)
    .filter((place) => place && haversine(place, { lat, lng }) <= radiusKm * 1.01);
};

const searchNominatim = async ({ lat, lng, radiusKm, search }) => {
  let lastError = null;

  const attempts = [search];
  const tokens = tokenize(search);
  if (tokens.length > 1 && tokens[0] !== search.toLowerCase()) {
    attempts.push(tokens[0]);
  }

  for (const query of attempts) {
    try {
      const places = await searchNominatimOnce({ lat, lng, radiusKm, query });
      if (places.length > 0) return places;
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError) throw lastError;
  return [];
};

// ---- Overpass fallback (tag-aware search over public mirrors) ----

const TAG_RULES = [
  {
    re: /\b(restaurant|restaurants|dhaba|desi|khana|diner|eatery)\b/i,
    key: 'amenity',
    value: '^(restaurant|fast_food|food_court)$',
  },
  {
    re: /\b(fast food|burger|burgers|pizza|broast|fried chicken|shawarma|sandwich|fries)\b/i,
    key: 'amenity',
    value: '^(fast_food|restaurant)$',
  },
  {
    re: /\b(cafe|café|coffee|chai|tea|ice cream|dessert)\b/i,
    key: 'amenity',
    value: '^(cafe|ice_cream)$',
  },
  {
    re: /\b(bakery|sweets|mithai|cake|confectionery)\b/i,
    key: 'shop',
    value: '^(bakery|confectionery)$',
  },
  {
    re: /\b(pharmacy|medical|medicine|medicines|chemist|dawai|medicos|dawakhana)\b/i,
    key: 'amenity',
    value: '^pharmacy$',
  },
  {
    re: /\b(hospital|clinic|doctor|doctors|dentist|health)\b/i,
    key: 'amenity',
    value: '^(hospital|clinic|doctors|dentist)$',
  },
  {
    re: /\b(grocery|kiryana|supermarket|super market|mart|provision|general store|fruit|vegetable|sabzi|butcher|meat|mutton)\b/i,
    key: 'shop',
    value: '^(supermarket|convenience|greengrocer|butcher|general|grocery)$',
  },
  {
    re: /\b(mobile|phone|phones|sim|electronics|computer|laptop|charger|chargers)\b/i,
    key: 'shop',
    value: '^(mobile_phone|electronics|computer|appliance|hifi)$',
  },
  {
    re: /\b(repair|repairs|fix|fixing|mechanic|electrician|plumber)\b/i,
    key: 'shop',
    value: '^(repair|mobile_phone|electronics|car_repair|bicycle_repair|doityourself)$',
  },
  {
    re: /\b(clothes|clothing|fashion|tailor|darzi|shoes|boutique|garments|fabric|cloth)\b/i,
    key: 'shop',
    value: '^(clothes|shoes|fashion|boutique|tailor|fabric)$',
  },
  {
    re: /\b(furniture|hardware|paint|kitchen|home store|interior)\b/i,
    key: 'shop',
    value: '^(furniture|hardware|doityourself|kitchen|paint|houseware)$',
  },
  {
    re: /\b(salon|barber|hair|beauty|spa|parlour|parlor)\b/i,
    key: 'shop',
    value: '^(hairdresser|beauty)$',
  },
  {
    re: /\b(laundry|dry cleaning|dry cleaner|dhobi)\b/i,
    key: 'shop',
    value: '^(laundry|dry_cleaning)$',
  },
  {
    re: /\b(car wash|car repair|car parts|tyre|tire|auto parts)\b/i,
    key: 'shop',
    value: '^(car_wash|car_repair|car_parts)$',
  },
  {
    re: /\b(fuel|petrol|petrol pump|cng|gas station)\b/i,
    key: 'amenity',
    value: '^fuel$',
  },
  {
    re: /\b(bank|atm|money|cash)\b/i,
    key: 'amenity',
    value: '^(bank|atm)$',
  },
  {
    re: /\b(school|college|university|academy|tuition|library|coaching)\b/i,
    key: 'amenity',
    value: '^(school|college|university|library)$',
  },
  {
    re: /\b(gym|fitness|workout)\b/i,
    key: 'leisure',
    value: '^fitness_centre$',
  },
  {
    re: /\b(hotel|guest house|guesthouse|motel|hostel)\b/i,
    key: 'tourism',
    value: '^(hotel|guest_house|motel|hostel)$',
  },
  {
    re: /\b(mosque|masjid|church|temple|worship)\b/i,
    key: 'amenity',
    value: '^place_of_worship$',
  },
  {
    re: /\b(park|playground|garden)\b/i,
    key: 'leisure',
    value: '^(park|playground|garden)$',
  },
];

const POI_KEYS = ['amenity', 'shop', 'tourism', 'leisure', 'craft', 'office', 'healthcare'];

const escapeOverpassRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchOverpass = async ({ lat, lng, radiusKm, search }) => {
  const tokens = tokenize(search);
  if (tokens.length === 0) return [];

  const radiusMeters = Math.round(radiusKm * 1000);
  const around = `(around:${radiusMeters},${Number(lat).toFixed(5)},${Number(lng).toFixed(5)})`;
  const tokenRegex = tokens.map(escapeOverpassRegex).join('|');
  const clauses = new Set();

  for (const key of POI_KEYS) {
    clauses.add(`nwr${around}["name"~"(${tokenRegex})",i]["${key}"];`);
  }
  clauses.add(`nwr${around}["cuisine"~"(${tokenRegex})",i];`);

  const rules = TAG_RULES.filter((rule) => rule.re.test(search));
  for (const rule of rules) {
    clauses.add(`nwr${around}["${rule.key}"~"${rule.value}"];`);
  }

  const query = `[out:json][timeout:18];
(
${[...clauses].join('\n')}
);
out center 80;`;

  const payload = await runOverpassQuery(query, { timeoutMs: 7000, budgetMs: 18000 });
  const seen = new Set();
  const places = [];

  for (const element of payload.elements ?? []) {
    const place = toPlace(element);
    if (!place || seen.has(place.osmId)) continue;
    if (haversine(place, { lat, lng }) > radiusKm * 1.01) continue;
    seen.add(place.osmId);
    places.push(place);
  }

  return places;
};

// ---- Public API ----

export const normalizeSearch = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export const searchOsmPlaces = async ({ lat, lng, radiusKm, search }) => {
  const query = String(search ?? '').trim().slice(0, 100);
  if (query.length < 2) return [];

  const cacheKey = `osm:poi:${normalizeSearch(query)}:${lat.toFixed(2)}:${lng.toFixed(2)}:${radiusKm}`;

  return cached(cacheKey, CACHE_TTL_MS, async () => {
    let nominatimError = null;

    try {
      const places = await searchNominatim({ lat, lng, radiusKm, search: query });
      if (places.length > 0) return places;
    } catch (error) {
      nominatimError = error;
    }

    try {
      return await searchOverpass({ lat, lng, radiusKm, search: query });
    } catch (error) {
      if (nominatimError) {
        const failure = new Error('OpenStreetMap is busy right now. Please try again in a moment.');
        failure.statusCode = 502;
        throw failure;
      }
      return [];
    }
  });
};
