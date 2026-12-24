export const PLACE_CATEGORIES = [
  {
    value: 'food',
    label: 'Food & Street Food',
    short: 'Food',
    emoji: '🍛',
    badge: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
    pin: '#f59e0b',
  },
  {
    value: 'cafe',
    label: 'Cafés & Tea',
    short: 'Cafés',
    emoji: '☕',
    badge: 'border-orange-400/20 bg-orange-400/10 text-orange-300',
    pin: '#fb923c',
  },
  {
    value: 'grocery',
    label: 'Groceries & Bakery',
    short: 'Grocery',
    emoji: '🛒',
    badge: 'border-lime-400/20 bg-lime-400/10 text-lime-300',
    pin: '#a3e635',
  },
  {
    value: 'pharmacy',
    label: 'Pharmacies',
    short: 'Pharmacy',
    emoji: '💊',
    badge: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    pin: '#34d399',
  },
  {
    value: 'health',
    label: 'Health & Clinics',
    short: 'Health',
    emoji: '🏥',
    badge: 'border-teal-400/20 bg-teal-400/10 text-teal-300',
    pin: '#2dd4bf',
  },
  {
    value: 'electronics',
    label: 'Electronics & Mobile',
    short: 'Electronics',
    emoji: '📱',
    badge: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
    pin: '#38bdf8',
  },
  {
    value: 'fashion',
    label: 'Fashion & Tailors',
    short: 'Fashion',
    emoji: '👕',
    badge: 'border-pink-400/20 bg-pink-400/10 text-pink-300',
    pin: '#f472b6',
  },
  {
    value: 'furniture',
    label: 'Furniture & Home',
    short: 'Furniture',
    emoji: '🛋️',
    badge: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
    pin: '#fb7185',
  },
  {
    value: 'services',
    label: 'Services & Repairs',
    short: 'Services',
    emoji: '🛠️',
    badge: 'border-violet-400/20 bg-violet-400/10 text-violet-300',
    pin: '#a78bfa',
  },
  {
    value: 'education',
    label: 'Education',
    short: 'Education',
    emoji: '🎓',
    badge: 'border-indigo-400/20 bg-indigo-400/10 text-indigo-300',
    pin: '#818cf8',
  },
  {
    value: 'other',
    label: 'Other',
    short: 'Other',
    emoji: '📍',
    badge: 'border-zinc-400/20 bg-zinc-400/10 text-zinc-300',
    pin: '#a1a1aa',
  },
];

export const getCategory = (value) =>
  PLACE_CATEGORIES.find((category) => category.value === value) ??
  PLACE_CATEGORIES[PLACE_CATEGORIES.length - 1];

export const SORT_OPTIONS = [
  { value: 'distance', label: 'Nearest first' },
  { value: 'rating', label: 'Top rated' },
  { value: 'reviews', label: 'Most reviewed' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest' },
];

export const RADIUS_OPTIONS = [1, 2, 5, 10, 20, 50];

export const PRICE_LABELS = {
  1: 'Budget-friendly',
  2: 'Moderate',
  3: 'Premium',
  4: 'Luxury',
};

// Fallback map centre until the visitor shares their location or picks an area
export const DEFAULT_CENTER = { lat: 31.5204, lng: 74.3587, label: 'Lahore, Pakistan' };

// Free map tiles, no API key: Esri Dark Gray Canvas (base + place labels) to match the dark UI,
// with OpenTopoMap as an automatic fallback if tiles fail to load.
export const TILE_SOURCES = {
  dark: {
    key: 'esri-dark',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labelsUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attribution:
      'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  fallback: {
    key: 'opentopomap',
    url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      'Map data &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors, SRTM | Map style &copy; <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a> (CC-BY-SA)',
    maxZoom: 17,
  },
};
