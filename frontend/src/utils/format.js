export const formatPriceLevel = (level) => '$'.repeat(Math.min(4, Math.max(1, Number(level) || 2)));

export const formatDistance = (km) => {
  const value = Number(km);
  if (!Number.isFinite(value)) return '';
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} km`;
};

export const timeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (Number.isNaN(seconds)) return '';
  if (seconds < 60) return 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const initials = (name = '') =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || '?';

// Place coordinates are GeoJSON [lng, lat] — convert to Leaflet-friendly { lat, lng }
export const placeCoords = (place) => {
  const coords = place?.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return null;
  const [lng, lat] = coords;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
};
