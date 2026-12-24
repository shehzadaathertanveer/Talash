import mongoose from 'mongoose';
import { Place } from '../models/Place.js';
import { Review } from '../models/Review.js';
import { recalculatePlaceRating } from '../utils/recalculatePlaceRating.js';

const ensurePlace = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.placeId)) {
    res.status(404).json({ success: false, message: 'Place not found' });
    return null;
  }

  const place = await Place.findById(req.params.placeId);
  if (!place) {
    res.status(404).json({ success: false, message: 'Place not found' });
    return null;
  }

  return place;
};

// GET /api/places/:placeId/reviews?page=&limit=
export const getReviews = async (req, res) => {
  const place = await ensurePlace(req, res);
  if (!place) return;

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));

  const [items, total] = await Promise.all([
    Review.find({ place: place._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments({ place: place._id }),
  ]);

  res.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
};

// POST /api/places/:placeId/reviews (protected) — creates or updates the current user's review
export const upsertReview = async (req, res) => {
  const place = await ensurePlace(req, res);
  if (!place) return;

  const { rating, comment = '' } = req.body ?? {};
  const numericRating = Number(rating);

  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5' });
  }
  if (typeof comment !== 'string' || comment.length > 1000) {
    return res.status(400).json({ success: false, message: 'Comment must be at most 1000 characters' });
  }

  const review = await Review.findOneAndUpdate(
    { place: place._id, user: req.user._id },
    { $set: { rating: numericRating, comment: comment.trim() } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  ).populate('user', 'name');

  const summary = await recalculatePlaceRating(place._id);

  res.json({
    success: true,
    data: { review, place: { rating: summary.rating, reviewCount: summary.reviewCount } },
  });
};

// DELETE /api/places/:placeId/reviews/:reviewId (protected, author only)
export const deleteReview = async (req, res) => {
  const { placeId, reviewId } = req.params;

  if (!mongoose.isValidObjectId(placeId) || !mongoose.isValidObjectId(reviewId)) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }

  const review = await Review.findById(reviewId);
  if (!review || !review.place.equals(placeId)) {
    return res.status(404).json({ success: false, message: 'Review not found' });
  }
  if (!review.user.equals(req.user._id)) {
    return res.status(403).json({ success: false, message: 'You can only delete your own review' });
  }

  await review.deleteOne();
  const summary = await recalculatePlaceRating(review.place);

  res.json({
    success: true,
    data: { id: reviewId, place: { rating: summary.rating, reviewCount: summary.reviewCount } },
  });
};
