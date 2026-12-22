import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticateCustomer } from '../middleware/auth.js';
import { createPaymentController } from '../controllers/paymentController.js';
import { createDarajaClient } from '../services/darajaClient.js';

export function createPaymentRoutes(prisma, env, notifications) {
  const router = Router();
  const initiationLimit = rateLimit({ windowMs: 10 * 60 * 1000, limit: env.PAYMENT_RATE_LIMIT, standardHeaders: 'draft-8', legacyHeaders: false, keyGenerator: (req) => `${req.ip}:${req.customer?.customerId ?? 'anonymous'}`, handler: (req, res) => { req.log?.warn({ event: 'payment.rate_limited', actor_id: req.customer?.customerId, request_id: req.id }, 'M-PESA initiation rate limit reached'); res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many M-PESA payment attempts. Check payment status before trying again.' }, requestId: req.id }); } });
  const controller = createPaymentController(prisma, createDarajaClient(env), notifications);
  router.get('/payments/methods', controller.methods);
  router.post('/payments/mpesa/callback', controller.callback);
  router.post('/payments/mpesa/stk-push', authenticateCustomer, initiationLimit, controller.initiate);
  router.get('/payments/order/:orderId', authenticateCustomer, controller.orderPayment);
  router.get('/payments/:paymentId', authenticateCustomer, controller.paymentStatus);
  return router;
}
