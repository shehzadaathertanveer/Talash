import { Router } from 'express';
import { deleteReview, getReviews, upsertReview } from '../controllers/review.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router({ mergeParams: true });

router.get('/', getReviews);
router.post('/', protect, upsertReview);
router.delete('/:reviewId', protect, deleteReview);

export default router;
