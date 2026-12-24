import { Router } from 'express';
import { reverseLocationController, searchLocationsController } from '../controllers/geo.controller.js';

const router = Router();

router.get('/search', searchLocationsController);
router.get('/reverse', reverseLocationController);

export default router;
