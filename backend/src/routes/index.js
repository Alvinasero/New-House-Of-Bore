import { Router } from 'express';
import { createHealthRoutes } from './healthRoutes.js';
import { createAuthRoutes } from './authRoutes.js';
import { createCatalogueRoutes } from './catalogueRoutes.js';
import { createCartRoutes } from './cartRoutes.js';
import { createCheckoutRoutes } from './checkoutRoutes.js';
import { createPaymentRoutes } from './paymentRoutes.js';
import { createOrderManagementRoutes } from './orderManagementRoutes.js';

export function createApiRoutes(prisma, env) {
  const router = Router();
  router.use(createHealthRoutes(prisma));
  router.use(createAuthRoutes(prisma, env));
  router.use(createCatalogueRoutes(prisma, env));
  router.use(createCartRoutes(prisma, env));
  router.use(createCheckoutRoutes(prisma));
  router.use(createPaymentRoutes(prisma, env));
  router.use(createOrderManagementRoutes(prisma));
  return router;
}
