import { Router } from 'express';
import { createHealthRoutes } from './healthRoutes.js';
import { createAuthRoutes } from './authRoutes.js';
import { createCatalogueRoutes } from './catalogueRoutes.js';
import { createCartRoutes } from './cartRoutes.js';
import { createCheckoutRoutes } from './checkoutRoutes.js';

export function createApiRoutes(prisma, env) {
  const router = Router();
  router.use(createHealthRoutes(prisma));
  router.use(createAuthRoutes(prisma, env));
  router.use(createCatalogueRoutes(prisma, env));
  router.use(createCartRoutes(prisma, env));
  router.use(createCheckoutRoutes(prisma));
  return router;
}
