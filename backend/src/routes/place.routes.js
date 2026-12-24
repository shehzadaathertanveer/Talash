import { Router } from 'express';
import {
  createPlace,
  deletePlace,
  getMyPlaces,
  getNearbyPlaces,
  getPlaceById,
  importOsmPlaces,
} from '../controllers/place.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import reviewRoutes from './review.routes.js';

const router = Router();

router.get('/', getNearbyPlaces);
router.get('/mine', protect, getMyPlaces);
router.post('/import-osm', protect, importOsmPlaces);
router.use('/:placeId/reviews', reviewRoutes);
router.post('/', protect, createPlace);
router.get('/:id', getPlaceById);
router.delete('/:id', protect, deletePlace);

export default router;
