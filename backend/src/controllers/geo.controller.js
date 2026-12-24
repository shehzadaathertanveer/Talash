import { reverseLocation, searchLocations } from '../utils/geocode.js';

// GET /api/geo/search?q=
export const searchLocationsController = async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (query.length < 2) {
    return res.status(400).json({ success: false, message: 'Query must be at least 2 characters' });
  }

  const items = await searchLocations(query);
  res.json({ success: true, data: { items } });
};

// GET /api/geo/reverse?lat=&lng=
export const reverseLocationController = async (req, res) => {
  const lat = Number.parseFloat(req.query.lat);
  const lng = Number.parseFloat(req.query.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ success: false, message: 'Valid lat and lng query parameters are required' });
  }

  const data = await reverseLocation(lat, lng);
  res.json({ success: true, data });
};
