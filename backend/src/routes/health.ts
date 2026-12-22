import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { env, isCloudinaryConfigured, isStripeConfigured } from '../config/env';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      store: env.STORE_NAME,
      database: 'connected',
      cloudinaryConfigured: isCloudinaryConfigured,
      stripeConfigured: isStripeConfigured,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Database ping failed',
    });
  }
});

export default router;
