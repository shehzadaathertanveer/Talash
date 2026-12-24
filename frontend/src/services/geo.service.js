import api from './api.js';

export const geoService = {
  // area / city autocomplete (Photon → Nominatim, via our backend cache)
  search: (query) =>
    api.get('/geo/search', { params: { q: query } }).then((res) => res.data.data.items),

  // human-readable name for GPS coordinates
  reverse: (lat, lng) =>
    api.get('/geo/reverse', { params: { lat, lng } }).then((res) => res.data.data),
};
