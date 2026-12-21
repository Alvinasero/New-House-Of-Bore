import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticateCustomer } from '../middleware/auth.js';
import { createCheckoutController } from '../controllers/checkoutController.js';

const submitLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many checkout attempts. Please try again later.' } } });
const addressLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });

export function createCheckoutRoutes(prisma, notifications) {
  const router = Router(); const controller = createCheckoutController(prisma);
  router.get('/delivery-zones', controller.deliveryZones);
  router.get('/delivery-zones/:id', controller.deliveryZone);
  router.get('/checkout/summary', authenticateCustomer, controller.checkoutSummary);
  router.post('/checkout', authenticateCustomer, submitLimit, async (req, res, next) => { const original = res.json.bind(res); res.json = (body) => { if (res.statusCode === 201 && body?.data?.order) void notifications?.enqueue({ customerId: req.customer.customerId, event: 'order_confirmation', key: `order:${body.data.order.order_id}`, data: { subject: `Order ${body.data.order.order_number} received`, orderNumber: body.data.order.order_number, total: body.data.order.total_amount, message: 'We received your order.' } }); return original(body); }; return controller.checkout(req, res, next); });

  router.get('/orders', authenticateCustomer, controller.listOrders);
  router.get('/orders/:orderNumber/confirmation', authenticateCustomer, controller.getOrder);
  router.get('/orders/:orderId', authenticateCustomer, controller.getOrder);
  router.get('/customers/me/orders', authenticateCustomer, controller.listOrders);
  router.get('/customers/me/orders/:orderId', authenticateCustomer, controller.getOrder);

  router.get('/customers/me/addresses', authenticateCustomer, controller.addressList);
  router.post('/customers/me/addresses', authenticateCustomer, addressLimit, controller.addressCreate);
  router.put('/customers/me/addresses/:addressId', authenticateCustomer, addressLimit, controller.addressUpdate);
  router.delete('/customers/me/addresses/:addressId', authenticateCustomer, addressLimit, controller.addressDelete);
  return router;
}
