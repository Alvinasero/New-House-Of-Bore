import { Router } from 'express';
import { createHealthRoutes } from './healthRoutes.js';
import { createAuthRoutes } from './authRoutes.js';
import { createCatalogueRoutes } from './catalogueRoutes.js';

export function createApiRoutes(prisma, env) {
  const router = Router();
  router.use(createHealthRoutes(prisma));
  router.use(createAuthRoutes(prisma, env));
  router.use(createCatalogueRoutes(prisma, env));
  return router;
}
