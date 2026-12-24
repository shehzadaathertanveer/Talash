import mongoose from 'mongoose';

export const PLACE_CATEGORIES = [
  'food',
  'cafe',
  'grocery',
  'pharmacy',
  'health',
  'electronics',
  'fashion',
  'furniture',
  'services',
  'education',
  'other',
];

const placeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [120, 'Name must be at most 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description must be at most 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: { values: PLACE_CATEGORIES, message: 'Invalid category' },
      default: 'other',
      index: true,
    },
    // GeoJSON Point — coordinates are always [longitude, latitude]
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: [true, 'Coordinates are required'],
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Invalid coordinates',
        },
      },
    },
    address: {
      type: String,
      trim: true,
      maxlength: [200, 'Address must be at most 200 characters'],
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone must be at most 30 characters'],
      default: '',
    },
    // 1 = budget / street stall, 4 = premium
    priceLevel: {
      type: Number,
      min: [1, 'Price level must be between 1 and 4'],
      max: [4, 'Price level must be between 1 and 4'],
      default: 2,
    },
    tags: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
    // Denormalised review summary, kept in sync by recalculatePlaceRating
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    source: { type: String, enum: ['user', 'osm'], default: 'user' },
    // OpenStreetMap identifier ("node/123", "way/456") for places imported via Overpass
    osmId: { type: String, default: undefined },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

placeSchema.index({ location: '2dsphere' });
placeSchema.index({ osmId: 1 }, { unique: true, sparse: true });
placeSchema.index({ rating: -1, reviewCount: -1 });

export const Place = mongoose.model('Place', placeSchema);
