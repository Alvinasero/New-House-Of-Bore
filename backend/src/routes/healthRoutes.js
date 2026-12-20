import { Router } from 'express';
import { createHealthController } from '../controllers/healthController.js';

export function createHealthRoutes(prisma) {
  const router = Router();
  const health = createHealthController(prisma);
  router.get('/health', health.live);
  router.get('/ready', health.ready);
  return router;
}
