// Free place discovery via public OpenStreetMap Overpass mirrors (no API keys, no billing).
// Mirrors are tried in order (network reachability differs by region) and results are cached
// in memory + MongoDB, so each area is only fetched from upstream once in a while.

import { cached } from './cache.js';

const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const MIRROR_TIMEOUT_MS = 9000;
const OVERALL_BUDGET_MS = 25000;
const CACHE_TTL_MS = 10 * 60 * 1000;

const AMENITY_CATEGORY = {
  restaurant: 'food',
  fast_food: 'food',
  food_court: 'food',
  ice_cream: 'food',
  cafe: 'cafe',
  pharmacy: 'pharmacy',
  hospital: 'health',
  clinic: 'health',
  doctors: 'health',
  dentist: 'health',
  school: 'education',
  college: 'education',
  university: 'education',
  library: 'education',
  fuel: 'services',
  car_wash: 'services',
  bank: 'other',
  atm: 'other',
};

const SHOP_CATEGORY = {
  supermarket: 'grocery',
  convenience: 'grocery',
  greengrocer: 'grocery',
  butcher: 'grocery',
  bakery: 'grocery',
  general: 'grocery',
  grocery: 'grocery',
  seafood: 'grocery',
  confectionery: 'grocery',
  alcohol: 'grocery',
  electronics: 'electronics',
  mobile_phone: 'electronics',
  computer: 'electronics',
  appliance: 'electronics',
  hifi: 'electronics',
  clothes: 'fashion',
  shoes: 'fashion',
  boutique: 'fashion',
  fashion: 'fashion',
  jewelry: 'fashion',
  bag: 'fashion',
  fabric: 'fashion',
  sports: 'fashion',
  furniture: 'furniture',
  interior_decoration: 'furniture',
  houseware: 'furniture',
  kitchen: 'furniture',
  doityourself: 'furniture',
  hardware: 'furniture',
  paint: 'furniture',
  chemist: 'pharmacy',
  medical_supply: 'health',
  optician: 'health',
  hairdresser: 'services',
  beauty: 'services',
  massage: 'services',
  laundry: 'services',
  dry_cleaning: 'services',
  car_repair: 'services',
  car_wash: 'services',
  car_parts: 'services',
  bicycle_repair: 'services',
  repair: 'services',
  tailor: 'services',
  travel_agency: 'services',
  copyshop: 'services',
  books: 'education',
  stationery: 'other',
  newsagent: 'other',
  toys: 'other',
  pet: 'other',
  florist: 'other',
  gift: 'other',
  car: 'other',
  motorcycle: 'other',
};

const pickCategory = (tags) => {
  if (tags.amenity && AMENITY_CATEGORY[tags.amenity]) return AMENITY_CATEGORY[tags.amenity];
  if (tags.shop) return SHOP_CATEGORY[tags.shop] ?? 'other';
  return 'other';
};

const buildAddress = (tags) =>
  [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'] || tags['addr:neighbourhood'], tags['addr:city']]
    .filter(Boolean)
    .join(', ')
    .slice(0, 200);

const buildKeywords = (tags) => {
  const raw = [tags.cuisine, tags.shop, tags.amenity, tags.brand, tags['addr:suburb'], tags['addr:city']]
    .filter(Boolean)
    .flatMap((value) => String(value).toLowerCase().split(/[;\s]+/))
    .filter((word) => word.length > 1);

  return [...new Set(raw)].slice(0, 10);
};

const toPlace = (element) => {
  const tags = element.tags ?? {};
  const name = tags.name?.trim();
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;

  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const category = pickCategory(tags);
  const address = buildAddress(tags);
  const details = [];

  if (tags.cuisine) details.push(`Cuisine: ${tags.cuisine.split(';').join(', ')}`);
  if (tags.description) details.push(tags.description);
  if (details.length === 0) details.push(`Discovered on OpenStreetMap · ${tags.shop ?? tags.amenity ?? 'place'}`);

  return {
    name: name.slice(0, 120),
    description: details.join(' · ').slice(0, 2000),
    category,
    location: {
      type: 'Point',
      coordinates: [Number(Number(lng).toFixed(6)), Number(Number(lat).toFixed(6))],
    },
    address,
    phone: String(tags.phone ?? tags['contact:phone'] ?? '').slice(0, 30),
    priceLevel: 2,
    tags: buildKeywords(tags),
    source: 'osm',
    osmId: `${element.type}/${element.id}`,
  };
};

export const fetchOsmPlaces = async ({ lat, lng, radiusKm }) => {
  const cacheKey = `osm:${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusKm}`;

  return cached(cacheKey, CACHE_TTL_MS, async () => {
    const startedAt = Date.now();
    const radiusMeters = Math.round(radiusKm * 1000);
    const query = `[out:json][timeout:20];
(
  nwr["amenity"~"^(restaurant|fast_food|food_court|ice_cream|cafe|pharmacy|hospital|clinic|doctors|dentist|school|college|university|library|fuel|car_wash|bank|atm)$"](around:${radiusMeters},${lat},${lng});
  nwr["shop"](around:${radiusMeters},${lat},${lng});
);
out center 120;`;

    let payload = null;

    for (const endpoint of OVERPASS_ENDPOINTS) {
      const remaining = OVERALL_BUDGET_MS - (Date.now() - startedAt);
      if (remaining < 1500) break;

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'TALASH/1.0 (free hyperlocal discovery app)',
          },
          body: new URLSearchParams({ data: query }),
          signal: AbortSignal.timeout(Math.min(MIRROR_TIMEOUT_MS, remaining)),
        });
        if (!response.ok) continue;
        payload = await response.json();
        break;
      } catch {
        // mirror unreachable or too slow — try the next one
      }
    }

    if (!payload) {
      const error = new Error('OpenStreetMap mirrors are busy right now. Please try again in a moment.');
      error.statusCode = 502;
      throw error;
    }

    return (payload.elements ?? []).map(toPlace).filter(Boolean);
  });
};
