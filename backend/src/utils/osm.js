// Free place discovery via OpenStreetMap (no API keys, no billing).
// Area imports use public Overpass mirrors (tried in order for reachability) and live
// keyword search uses Nominatim (OpenStreetMap's own free geocoder) with Overpass as fallback.
// Results are cached in memory + MongoDB, so each area/query is only fetched from upstream once in a while.

import { cached } from './cache.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://z.overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.osm.ch/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const MIRROR_TIMEOUT_MS = 8000;
const OVERALL_BUDGET_MS = 22000;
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
  veterinary: 'health',
  school: 'education',
  college: 'education',
  university: 'education',
  library: 'education',
  fuel: 'services',
  car_wash: 'services',
  car_rental: 'services',
  bicycle_rental: 'services',
  taxi: 'services',
  parking: 'services',
  bus_station: 'services',
  post_office: 'services',
  marketplace: 'grocery',
  bank: 'other',
  atm: 'other',
  place_of_worship: 'other',
  community_centre: 'other',
  cinema: 'other',
  theatre: 'other',
  police: 'other',
  fire_station: 'other',
  townhall: 'other',
};

const HEALTHCARE_CATEGORY = {
  pharmacy: 'pharmacy',
  clinic: 'health',
  hospital: 'health',
  doctor: 'health',
  dentists: 'health',
  dentist: 'health',
  physiotherapist: 'health',
  laboratory: 'health',
  optician: 'health',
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

const CRAFT_CATEGORY = {
  electronics_repair: 'electronics',
  computer: 'electronics',
  tailor: 'fashion',
  dressmaker: 'fashion',
  shoemaker: 'fashion',
  carpenter: 'furniture',
  plumber: 'services',
  electrician: 'services',
  hvac: 'services',
  painter: 'services',
  car_repair: 'services',
  photographer: 'services',
};

const LEISURE_CATEGORY = {
  fitness_centre: 'services',
  sports_centre: 'services',
  swimming_pool: 'services',
  park: 'other',
  playground: 'other',
  garden: 'other',
  stadium: 'other',
  pitch: 'other',
};

const TOURISM_CATEGORY = {
  hotel: 'other',
  guest_house: 'other',
  motel: 'other',
  hostel: 'other',
  museum: 'education',
  gallery: 'education',
  attraction: 'other',
  viewpoint: 'other',
  theme_park: 'other',
  zoo: 'other',
};

const pickCategory = (tags) => {
  if (tags.amenity && AMENITY_CATEGORY[tags.amenity]) return AMENITY_CATEGORY[tags.amenity];
  if (tags.healthcare && HEALTHCARE_CATEGORY[tags.healthcare]) return HEALTHCARE_CATEGORY[tags.healthcare];
  if (tags.shop) return SHOP_CATEGORY[tags.shop] ?? 'other';
  if (tags.craft && CRAFT_CATEGORY[tags.craft]) return CRAFT_CATEGORY[tags.craft];
  if (tags.leisure && LEISURE_CATEGORY[tags.leisure]) return LEISURE_CATEGORY[tags.leisure];
  if (tags.tourism && TOURISM_CATEGORY[tags.tourism]) return TOURISM_CATEGORY[tags.tourism];
  return 'other';
};

const buildAddress = (tags) =>
  [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'] || tags['addr:neighbourhood'], tags['addr:city']]
    .filter(Boolean)
    .join(', ')
    .slice(0, 200);

const buildKeywords = (tags) => {
  const raw = [
    tags.cuisine,
    tags.shop,
    tags.amenity,
    tags.healthcare,
    tags.craft,
    tags.leisure,
    tags.tourism,
    tags.brand,
    tags['addr:suburb'],
    tags['addr:city'],
  ]
    .filter(Boolean)
    .flatMap((value) => String(value).toLowerCase().split(/[;\s]+/))
    .filter((word) => word.length > 1);

  return [...new Set(raw)].slice(0, 10);
};

const buildDescription = (tags, fallbackType) => {
  const details = [];
  if (tags.cuisine) details.push(`Cuisine: ${tags.cuisine.split(';').join(', ')}`);
  if (tags.description) details.push(tags.description);
  if (details.length === 0) details.push(`Discovered on OpenStreetMap · ${fallbackType || 'place'}`);
  return details.join(' · ').slice(0, 2000);
};

export const toPlace = (element) => {
  const tags = element.tags ?? {};
  const name = tags.name?.trim();
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;

  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const category = pickCategory(tags);
  const osmType = element.type;

  return {
    name: name.slice(0, 120),
    description: buildDescription(tags, tags.shop ?? tags.amenity ?? tags.craft ?? tags.leisure ?? tags.tourism),
    category,
    location: {
      type: 'Point',
      coordinates: [Number(Number(lng).toFixed(6)), Number(Number(lat).toFixed(6))],
    },
    address: buildAddress(tags),
    phone: String(tags.phone ?? tags['contact:phone'] ?? '').slice(0, 30),
    priceLevel: 2,
    tags: buildKeywords(tags),
    source: 'osm',
    osmId: `${osmType}/${element.id}`,
  };
};

// Convert a Nominatim search result into the same shape as a place imported from Overpass.
const NOMINATIM_POI_CATEGORIES = new Set([
  'amenity',
  'shop',
  'tourism',
  'leisure',
  'craft',
  'office',
  'healthcare',
  'historic',
]);

export const toPlaceFromNominatim = (item) => {
  if (!item || !NOMINATIM_POI_CATEGORIES.has(item.category)) return null;

  const name = String(item.name || item.display_name?.split(',')[0] || '').trim();
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const extra = item.extratags ?? {};
  const tags = { ...extra };

  // Nominatim reports the primary OSM tag as category/type — put it back where pickCategory expects it.
  if (item.category === 'amenity') tags.amenity = item.type;
  else if (item.category === 'shop') tags.shop = item.type;
  else if (item.category === 'healthcare') tags.healthcare = item.type;
  else if (item.category === 'craft') tags.craft = item.type;
  else if (item.category === 'leisure') tags.leisure = item.type;
  else if (item.category === 'tourism') tags.tourism = item.type;

  const address = item.address ?? {};
  const formattedAddress = [
    address.house_number,
    address.road,
    address.suburb || address.neighbourhood || address.quarter || address.residential,
    address.city || address.town || address.village || address.city_district,
  ]
    .filter(Boolean)
    .join(', ')
    .slice(0, 200);

  const osmType = item.osm_type || 'node';
  const osmId = item.osm_id ? `${osmType}/${item.osm_id}` : `nominatim/${item.place_id}`;

  return {
    name: name.slice(0, 120),
    description: buildDescription(tags, item.type),
    category: pickCategory(tags),
    location: {
      type: 'Point',
      coordinates: [Number(lng.toFixed(6)), Number(lat.toFixed(6))],
    },
    address: formattedAddress || String(item.display_name ?? '').slice(0, 200),
    phone: String(extra.phone ?? extra['contact:phone'] ?? '').slice(0, 30),
    priceLevel: 2,
    tags: buildKeywords(tags),
    source: 'osm',
    osmId,
  };
};

// Run an Overpass QL query against the first mirror that answers in time.
export const runOverpassQuery = async (query, { timeoutMs = MIRROR_TIMEOUT_MS, budgetMs = OVERALL_BUDGET_MS } = {}) => {
  const startedAt = Date.now();

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const remaining = budgetMs - (Date.now() - startedAt);
    if (remaining < 1500) break;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'TALASH/1.0 (free hyperlocal discovery app)',
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(Math.min(timeoutMs, remaining)),
      });
      if (!response.ok) continue;
      const payload = await response.json();
      if (Array.isArray(payload?.elements)) return payload;
    } catch {
      // mirror unreachable or too slow — try the next one
    }
  }

  const error = new Error('OpenStreetMap mirrors are busy right now. Please try again in a moment.');
  error.statusCode = 502;
  throw error;
};

export const fetchOsmPlaces = async ({ lat, lng, radiusKm }) => {
  const cacheKey = `osm:area:${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusKm}`;

  return cached(cacheKey, CACHE_TTL_MS, async () => {
    const radiusMeters = Math.round(radiusKm * 1000);
    const query = `[out:json][timeout:20];
(
  nwr["amenity"~"^(restaurant|fast_food|food_court|ice_cream|cafe|pharmacy|hospital|clinic|doctors|dentist|school|college|university|library|fuel|car_wash|bank|atm|marketplace)$"](around:${radiusMeters},${lat},${lng});
  nwr["shop"](around:${radiusMeters},${lat},${lng});
  nwr["craft"](around:${radiusMeters},${lat},${lng});
  nwr["leisure"~"^(fitness_centre|sports_centre|park)$"](around:${radiusMeters},${lat},${lng});
  nwr["tourism"~"^(hotel|guest_house|motel)$"](around:${radiusMeters},${lat},${lng});
);
out center 120;`;

    const payload = await runOverpassQuery(query);
    return (payload.elements ?? []).map(toPlace).filter(Boolean);
  });
};
