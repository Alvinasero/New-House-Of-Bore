import { Router } from 'express';
import { z } from 'zod';
import { authenticateCustomer } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';

export function createNotificationRoutes(prisma) {
  const router = Router();
  router.get('/customers/me/notification-preferences', authenticateCustomer, async (req, res) => {
    const p = await prisma.notificationPreference.findUnique({ where: { customerId: req.customer.customerId } });
    res.json({ success: true, data: { preferences: { email: p?.emailEnabled ?? true, sms: p?.smsEnabled ?? false, whatsapp: p?.whatsappEnabled ?? false } } });
  });
  router.patch('/customers/me/notification-preferences', authenticateCustomer, async (req, res) => {
    const parsed = z.object({ email: z.boolean().optional(), sms: z.boolean().optional(), whatsapp: z.boolean().optional() }).strict().safeParse(req.body);
    if (!parsed.success || !Object.keys(req.body ?? {}).length) throw new AppError(400, 'VALIDATION_ERROR', 'Provide valid notification preferences.');
    const current = await prisma.notificationPreference.findUnique({ where: { customerId: req.customer.customerId } });
    const sms = parsed.data.sms ?? current?.smsEnabled ?? false; const whatsapp = parsed.data.whatsapp ?? current?.whatsappEnabled ?? false;
    const p = await prisma.notificationPreference.upsert({ where: { customerId: req.customer.customerId }, create: { customerId: req.customer.customerId, emailEnabled: parsed.data.email ?? true, smsEnabled: sms, whatsappEnabled: whatsapp, smsConsentAt: sms ? new Date() : null, whatsappConsentAt: whatsapp ? new Date() : null }, update: { ...(parsed.data.email !== undefined ? { emailEnabled: parsed.data.email } : {}), ...(parsed.data.sms !== undefined ? { smsEnabled: sms, smsConsentAt: sms ? new Date() : null } : {}), ...(parsed.data.whatsapp !== undefined ? { whatsappEnabled: whatsapp, whatsappConsentAt: whatsapp ? new Date() : null } : {}) } });
    res.json({ success: true, data: { preferences: { email: p.emailEnabled, sms: p.smsEnabled, whatsapp: p.whatsappEnabled } } });
  });
  router.get('/customers/me/notifications', authenticateCustomer, async (req, res) => {
    const rows = await prisma.notification.findMany({ where: { customerId: req.customer.customerId }, orderBy: { createdAt: 'desc' }, take: 50, select: { eventType: true, channel: true, status: true, createdAt: true, sentAt: true, deliveredAt: true } });
    res.json({ success: true, data: { notifications: rows } });
  });
  return router;
}
