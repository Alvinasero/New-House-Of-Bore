import { Router } from 'express';
import { createHealthRoutes } from './healthRoutes.js';

export function createApiRoutes(prisma) {
  const router = Router();
  router.use(createHealthRoutes(prisma));
  return router;
}
