import mongoose from 'mongoose';
import { Place, PLACE_CATEGORIES } from '../models/Place.js';
import { Review } from '../models/Review.js';
import { fetchOsmPlaces } from '../utils/osm.js';

const SORT_OPTIONS = ['distance', 'rating', 'reviews', 'price_asc', 'price_desc', 'newest'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toNumber = (value, fallback) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const parseCoordinates = (source) => {
  const lat = toNumber(source?.lat, Number.NaN);
  const lng = toNumber(source?.lng, Number.NaN);

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return { lat, lng };
};

const findPlaceOr404 = async (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ success: false, message: 'Place not found' });
    return null;
  }

  const place = await Place.findById(id);
  if (!place) {
    res.status(404).json({ success: false, message: 'Place not found' });
    return null;
  }

  return place;
};

// GET /api/places?lat=&lng=&radius=&search=&category=&sort=&page=&limit=
export const getNearbyPlaces = async (req, res) => {
  const center = parseCoordinates(req.query);
  if (!center) {
    return res.status(400).json({ success: false, message: 'Valid lat and lng query parameters are required' });
  }

  const radiusKm = clamp(toNumber(req.query.radius, 5), 0.5, 50);
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = clamp(Number.parseInt(req.query.limit, 10) || 12, 1, 50);
  const sort = SORT_OPTIONS.includes(req.query.sort) ? req.query.sort : 'distance';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const filter = {};
  if (category && PLACE_CATEGORIES.includes(category)) filter.category = category;

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { tags: regex }, { address: regex }, { category: regex }];
  }

  // distance is in metres because $geoNear is configured with spherical geometry
  const sortStages = {
    rating: { rating: -1, reviewCount: -1, distance: 1 },
    reviews: { reviewCount: -1, rating: -1, distance: 1 },
    price_asc: { priceLevel: 1, distance: 1 },
    price_desc: { priceLevel: -1, distance: 1 },
    newest: { createdAt: -1, distance: 1 },
  };

  const pipeline = [
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [center.lng, center.lat] },
        distanceField: 'distance',
        maxDistance: radiusKm * 1000,
        spherical: true,
        key: 'location',
        query: filter,
      },
    },
  ];

  if (sortStages[sort]) pipeline.push({ $sort: sortStages[sort] });

  pipeline.push(
    { $skip: (page - 1) * limit },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: 'addedBy',
        foreignField: '_id',
        as: 'addedBy',
        pipeline: [{ $project: { name: 1 } }],
      },
    },
    { $unwind: { path: '$addedBy', preserveNullAndEmptyArrays: true } },
    { $addFields: { distanceKm: { $round: [{ $divide: ['$distance', 1000] }, 1] } } },
    { $project: { distance: 0, __v: 0 } },
  );

  const [items, total] = await Promise.all([
    Place.aggregate(pipeline),
    Place.countDocuments({
      ...filter,
      location: { $geoWithin: { $centerSphere: [[center.lng, center.lat], radiusKm / 6378.1] } },
    }),
  ]);

  res.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
      center,
      radiusKm,
      sort,
    },
  });
};

// GET /api/places/mine (protected)
export const getMyPlaces = async (req, res) => {
  const items = await Place.find({ addedBy: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: { items } });
};

// GET /api/places/:id
export const getPlaceById = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Place not found' });
  }

  const place = await Place.findById(req.params.id).populate('addedBy', 'name');
  if (!place) {
    return res.status(404).json({ success: false, message: 'Place not found' });
  }

  res.json({ success: true, data: { place } });
};

// POST /api/places (protected)
export const createPlace = async (req, res) => {
  const {
    name,
    description = '',
    category = 'other',
    address = '',
    phone = '',
    tags = [],
    priceLevel = 2,
  } = req.body ?? {};

  const coords = parseCoordinates(req.body);

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Place name must be at least 2 characters' });
  }
  if (!coords) {
    return res.status(400).json({ success: false, message: 'Valid lat and lng are required' });
  }
  if (!PLACE_CATEGORIES.includes(category)) {
    return res.status(400).json({
      success: false,
      message: `Invalid category. Use one of: ${PLACE_CATEGORIES.join(', ')}`,
    });
  }

  const level = Number(priceLevel);
  if (!Number.isInteger(level) || level < 1 || level > 4) {
    return res.status(400).json({ success: false, message: 'priceLevel must be an integer between 1 and 4' });
  }

  const normalizedTags = (Array.isArray(tags) ? tags : String(tags).split(','))
    .map((tag) => String(tag).trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 12);

  const place = await Place.create({
    name: name.trim(),
    description: String(description).trim(),
    category,
    address: String(address).trim(),
    phone: String(phone).trim(),
    priceLevel: level,
    tags: [...new Set(normalizedTags)],
    location: { type: 'Point', coordinates: [coords.lng, coords.lat] },
    addedBy: req.user._id,
    source: 'user',
  });
  await place.populate('addedBy', 'name');

  res.status(201).json({ success: true, data: { place } });
};

// DELETE /api/places/:id (protected, adder only)
export const deletePlace = async (req, res) => {
  const place = await findPlaceOr404(req.params.id, res);
  if (!place) return;

  if (!place.addedBy || !place.addedBy.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'You can only delete places you added' });
  }

  await Promise.all([place.deleteOne(), Review.deleteMany({ place: place._id })]);

  res.json({ success: true, data: { id: req.params.id } });
};

// POST /api/places/import-osm (protected) — import nearby POIs from OpenStreetMap, cached in MongoDB
export const importOsmPlaces = async (req, res) => {
  const center = parseCoordinates(req.body);
  if (!center) {
    return res.status(400).json({ success: false, message: 'Valid lat and lng are required' });
  }

  const radiusKm = clamp(toNumber(req.body.radiusKm, 2), 0.3, 10);
  const places = await fetchOsmPlaces({ ...center, radiusKm });

  let imported = 0;
  if (places.length > 0) {
    const result = await Place.bulkWrite(
      places.map((place) => ({
        updateOne: {
          filter: { osmId: place.osmId },
          update: { $setOnInsert: { ...place, addedBy: req.user._id } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    imported = result.upsertedCount;
  }

  res.json({
    success: true,
    data: { fetched: places.length, imported, alreadyKnown: places.length - imported },
  });
};
