import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticateCustomer } from '../middleware/auth.js';
import { createCartController } from '../controllers/cartController.js';

const writes = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many cart changes. Please try again shortly.' } } });

export function createCartRoutes(prisma, env) {
  const router = Router(); const controller = createCartController(prisma, env);
  router.post('/cart/guest', writes, controller.guestGet);
  router.get('/cart/guest', writes, controller.guestGet);
  router.post('/cart/guest/items', writes, controller.guestAdd);
  router.patch('/cart/guest/items/:itemId', writes, controller.guestUpdate);
  router.delete('/cart/guest/items/:itemId', writes, controller.guestRemove);
  router.delete('/cart/guest/items', writes, controller.guestClear);

  router.get('/cart', authenticateCustomer, writes, controller.customerGet);
  router.post('/cart/items', authenticateCustomer, writes, controller.customerAdd);
  router.patch('/cart/items/:itemId', authenticateCustomer, writes, controller.customerUpdate);
  router.delete('/cart/items/:itemId', authenticateCustomer, writes, controller.customerRemove);
  router.delete('/cart/items', authenticateCustomer, writes, controller.customerClear);
  router.post('/cart/merge', authenticateCustomer, writes, controller.merge);
  return router;
}
