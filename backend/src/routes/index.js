import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import geoRoutes from './geo.routes.js';
import placeRoutes from './place.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'talash-api',
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/places', placeRoutes);
router.use('/geo', geoRoutes);

export default router;
