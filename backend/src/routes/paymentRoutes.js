import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticateCustomer } from '../middleware/auth.js';
import { createPaymentController } from '../controllers/paymentController.js';
import { createDarajaClient } from '../services/darajaClient.js';

const initiationLimit = rateLimit({ windowMs: 10 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many M-PESA payment attempts. Check payment status before trying again.' } } });

export function createPaymentRoutes(prisma, env, notifications) {
  const router = Router();
  const controller = createPaymentController(prisma, createDarajaClient(env), notifications);
  router.get('/payments/methods', controller.methods);
  router.post('/payments/mpesa/callback', controller.callback);
  router.post('/payments/mpesa/stk-push', authenticateCustomer, initiationLimit, controller.initiate);
  router.get('/payments/order/:orderId', authenticateCustomer, controller.orderPayment);
  router.get('/payments/:paymentId', authenticateCustomer, controller.paymentStatus);
  return router;
}
