import mongoose from 'mongoose';
import { Place } from '../models/Place.js';
import { Review } from '../models/Review.js';

// Recomputes a place's average rating and review count from its reviews
export const recalculatePlaceRating = async (placeId) => {
  const [summary] = await Review.aggregate([
    { $match: { place: new mongoose.Types.ObjectId(placeId) } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const rating = summary ? Math.round(summary.average * 10) / 10 : 0;
  const reviewCount = summary ? summary.count : 0;

  await Place.findByIdAndUpdate(placeId, { rating, reviewCount });

  return { rating, reviewCount };
};
