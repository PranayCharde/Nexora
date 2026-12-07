import { Router } from 'express';
import { getDbState } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

/**
 * GET /api/v1/health
 * Public health-check endpoint used by monitoring tools and the frontend
 * to verify API availability and database connectivity.
 */
router.get('/', (req, res) => {
  const dbStatus = getDbState();

  res.status(200).json({
    status: 'ok',
    service: 'nexora-api',
    environment: env.nodeEnv,
    database: dbStatus,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

export default router;

