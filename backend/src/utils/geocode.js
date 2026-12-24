// Free geocoding: Photon (komoot) with Nominatim (OpenStreetMap) as an automatic fallback.
// Both need no API key. Queries are normalised and cached in memory to respect usage limits.

import { cached } from './cache.js';

const USER_AGENT = 'TALASH/1.0 (free hyperlocal discovery app)';
const SEARCH_TTL_MS = 10 * 60 * 1000;
const REVERSE_TTL_MS = 30 * 60 * 1000;

const normalize = (value) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const uniqueParts = (parts) =>
  [...new Set(parts.map((part) => String(part ?? '').trim()).filter(Boolean))];

const toAreaLabel = (props) =>
  uniqueParts([props.district, props.city, props.country]).slice(0, 3).join(', ') ||
  uniqueParts([props.name, props.street, props.city, props.country]).slice(0, 3).join(', ');

// ---- Forward search (place / area autocomplete) ----

const searchPhoton = async (query) => {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lang=en`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Photon responded with ${response.status}`);

  const payload = await response.json();
  return (payload.features ?? [])
    .map((feature) => {
      const [lng, lat] = feature.geometry?.coordinates ?? [];
      const props = feature.properties ?? {};
      const street = [props.housenumber, props.street].filter(Boolean).join(' ');
      const label = uniqueParts([
        props.name,
        street,
        props.city || props.district || props.county,
        props.state,
        props.country,
      ])
        .slice(0, 5)
        .join(', ');

      if (!label || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      return {
        label,
        name: props.name || label.split(',')[0],
        lat,
        lng,
        type: props.osm_value || props.type || 'place',
      };
    })
    .filter(Boolean);
};

const searchNominatim = async (query) => {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=en&q=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Nominatim responded with ${response.status}`);

  const payload = await response.json();
  return payload
    .map((item) => ({
      label: item.display_name,
      name: item.name || String(item.display_name ?? '').split(',')[0],
      lat: Number(item.lat),
      lng: Number(item.lon),
      type: item.type || item.category || 'place',
    }))
    .filter((item) => item.label && Number.isFinite(item.lat) && Number.isFinite(item.lng));
};

export const searchLocations = async (rawQuery) => {
  const query = String(rawQuery).trim().slice(0, 120);
  const cacheKey = `geo:search:${normalize(query)}`;

  return cached(cacheKey, SEARCH_TTL_MS, async () => {
    for (const provider of [searchPhoton, searchNominatim]) {
      try {
        const results = await provider(query);
        if (results.length > 0) return results;
      } catch {
        // provider unreachable — fall through to the next one
      }
    }
    return [];
  });
};

// ---- Reverse geocoding ("where am I?") ----

const reversePhoton = async (lat, lng) => {
  const url = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1&lang=en`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Photon responded with ${response.status}`);

  const payload = await response.json();
  const props = payload.features?.[0]?.properties;
  if (!props) return null;
  return toAreaLabel(props) || null;
};

const reverseNominatim = async (lat, lng) => {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=en&lat=${lat}&lon=${lng}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Nominatim responded with ${response.status}`);

  const payload = await response.json();
  const addr = payload.address ?? {};
  return (
    uniqueParts([
      addr.suburb || addr.neighbourhood || addr.village || addr.city_district,
      addr.city || addr.town || addr.state_district,
      addr.country,
    ])
      .slice(0, 3)
      .join(', ') || null
  );
};

export const reverseLocation = async (lat, lng) => {
  const cacheKey = `geo:reverse:${lat.toFixed(3)}:${lng.toFixed(3)}`;

  return cached(cacheKey, REVERSE_TTL_MS, async () => {
    for (const provider of [reversePhoton, reverseNominatim]) {
      try {
        const label = await provider(lat, lng);
        if (label) return { label };
      } catch {
        // try the next provider
      }
    }
    return { label: null };
  });
};
