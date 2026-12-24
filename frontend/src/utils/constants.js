export const PLACE_CATEGORIES = [
  {
    value: 'food',
    label: 'Food & Street Food',
    short: 'Food',
    badge: 'border-vermilion/25 bg-vermilion/10 text-vermilion-dark',
    pin: '#c9452c',
  },
  {
    value: 'cafe',
    label: 'Cafés & Chai',
    short: 'Cafés',
    badge: 'border-ochre/25 bg-ochre/10 text-ochre',
    pin: '#a8701a',
  },
  {
    value: 'grocery',
    label: 'Groceries & Bakery',
    short: 'Grocery',
    badge: 'border-moss/25 bg-moss/10 text-moss',
    pin: '#4b6a35',
  },
  {
    value: 'pharmacy',
    label: 'Pharmacies',
    short: 'Pharmacy',
    badge: 'border-teal/25 bg-teal/10 text-teal',
    pin: '#1f6b60',
  },
  {
    value: 'health',
    label: 'Health & Clinics',
    short: 'Health',
    badge: 'border-teal/25 bg-teal/10 text-teal',
    pin: '#2b6c87',
  },
  {
    value: 'electronics',
    label: 'Electronics & Mobile',
    short: 'Electronics',
    badge: 'border-ink/20 bg-ink/5 text-ink-soft',
    pin: '#37558f',
  },
  {
    value: 'fashion',
    label: 'Fashion & Tailors',
    short: 'Fashion',
    badge: 'border-vermilion/20 bg-vermilion/5 text-vermilion-dark',
    pin: '#a64565',
  },
  {
    value: 'furniture',
    label: 'Furniture & Home',
    short: 'Furniture',
    badge: 'border-ochre/25 bg-ochre/10 text-ochre',
    pin: '#7a5a3f',
  },
  {
    value: 'services',
    label: 'Services & Repairs',
    short: 'Services',
    badge: 'border-ink/20 bg-ink/5 text-ink-soft',
    pin: '#655a94',
  },
  {
    value: 'education',
    label: 'Education',
    short: 'Education',
    badge: 'border-moss/25 bg-moss/10 text-moss',
    pin: '#3f6b55',
  },
  {
    value: 'other',
    label: 'Other',
    short: 'Other',
    badge: 'border-ink/15 bg-ink/5 text-ink-soft',
    pin: '#6c6355',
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

// Free map tiles, no API key: Esri Light Gray Canvas (base + place labels) to match
// the warm paper theme, with OpenTopoMap as an automatic fallback if tiles fail to load.
export const TILE_SOURCES = {
  light: {
    key: 'esri-light',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labelsUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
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
