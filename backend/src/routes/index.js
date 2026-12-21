import { Router } from 'express';
import { createHealthRoutes } from './healthRoutes.js';
import { createAuthRoutes } from './authRoutes.js';
import { createCatalogueRoutes } from './catalogueRoutes.js';
import { createCartRoutes } from './cartRoutes.js';
import { createCheckoutRoutes } from './checkoutRoutes.js';
import { createPaymentRoutes } from './paymentRoutes.js';
import { createOrderManagementRoutes } from './orderManagementRoutes.js';
import { createNotificationRoutes } from './notificationRoutes.js';
import { createNotificationService } from '../services/notificationService.js';

export function createApiRoutes(prisma, env) {
  const router = Router();
  const notifications = createNotificationService(prisma, env);
  router.use(createHealthRoutes(prisma));
  router.use(createAuthRoutes(prisma, env, notifications));
  router.use(createCatalogueRoutes(prisma, env));
  router.use(createCartRoutes(prisma, env));
  router.use(createCheckoutRoutes(prisma, notifications));
  router.use(createPaymentRoutes(prisma, env, notifications));
  router.use(createOrderManagementRoutes(prisma, notifications));
  router.use(createNotificationRoutes(prisma));
  return router;
}
