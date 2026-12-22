import nodemailer from 'nodemailer';

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function createNotificationService(prisma, env, providers = {}) {
  const email = providers.email ?? (env.EMAIL_HOST && env.EMAIL_FROM ? nodemailer.createTransport({ host: env.EMAIL_HOST, port: env.EMAIL_PORT, secure: env.EMAIL_PORT === 465, auth: env.EMAIL_USER ? { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD } : undefined }) : null);
  async function enqueue({ customerId, event, key, data = {}, channels = ['email'] }) {
    const customer = await prisma.customer.findUnique({ where: { customerId }, select: { firstName: true, email: true, phone: true } });
    if (!customer) return;
    const prefs = await prisma.notificationPreference.findUnique({ where: { customerId } });
    const jobs = [];
    for (const channel of channels) {
      if (channel === 'email' && prefs?.emailEnabled === false) continue;
      if (channel === 'sms' && (!prefs?.smsEnabled || !prefs.smsConsentAt || !/^\+[1-9]\d{7,14}$/.test(customer.phone ?? ''))) continue;
      if (channel === 'whatsapp' && (!prefs?.whatsappEnabled || !prefs.whatsappConsentAt || !/^\+[1-9]\d{7,14}$/.test(customer.phone ?? ''))) continue;
      const recipient = channel === 'email' ? customer.email : customer.phone;
      if (!recipient) continue;
      const idempotencyKey = `${key}:${channel}`.slice(0, 200);
      try { const row = await prisma.notification.create({ data: { customerId, eventType: event, channel, idempotencyKey, recipient, status: 'pending' } }); jobs.push({ row, customer, data }); }
      catch (e) { if (e.code !== 'P2002') throw e; }
    }
    for (const job of jobs) void deliver(job).catch(() => {});
  }
  async function deliver({ row, customer, data }) {
    const tryNo = row.attemptCount + 1;
    try {
      let result;
      const text = `${customer.firstName}, ${data.message ?? row.eventType.replaceAll('_', ' ')}${data.orderNumber ? ` for order ${data.orderNumber}` : ''}${data.total ? ` (KES ${data.total})` : ''}. HOUSE OF BORE`;
      if (row.channel === 'email') {
        if (typeof email === 'function') result = await email({ to: row.recipient, subject: data.subject ?? 'An update from HOUSE OF BORE', text, html: `<div style="font-family:Arial,sans-serif;color:#24231f"><h1>HOUSE OF BORE</h1><p>${escapeHtml(text)}</p></div>` });
        else if (email) result = await email.sendMail({ from: env.EMAIL_FROM, to: row.recipient, subject: data.subject ?? 'An update from HOUSE OF BORE', text, html: `<div style="font-family:Arial,sans-serif;color:#24231f"><h1>HOUSE OF BORE</h1><p>${escapeHtml(text)}</p></div>` });
        else throw Object.assign(new Error('Email provider is not configured'), { permanent: true });
      } else {
        const provider = row.channel === 'sms' ? providers.sms ?? (env.SMS_API_URL && env.SMS_API_TOKEN ? { send: ({ to, message }) => fetch(env.SMS_API_URL, { method: 'POST', headers: { authorization: `Bearer ${env.SMS_API_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ to, message }) }).then(async r => { if (!r.ok) throw new Error(`SMS provider returned ${r.status}`); return r.json(); }) } : null) : providers.whatsapp ?? (env.WHATSAPP_API_URL && env.WHATSAPP_API_TOKEN ? { send: ({ to, message }) => fetch(env.WHATSAPP_API_URL, { method: 'POST', headers: { authorization: `Bearer ${env.WHATSAPP_API_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ to, message }) }).then(async r => { if (!r.ok) throw new Error(`WhatsApp provider returned ${r.status}`); return r.json(); }) } : null);
        if (!provider) throw Object.assign(new Error(`${row.channel} provider is not configured`), { permanent: true });
        result = await provider.send({ to: row.recipient, message: text, event: row.eventType });
      }
      await prisma.notification.update({ where: { notificationId: row.notificationId }, data: { status: 'sent', attemptCount: tryNo, sentAt: new Date(), providerReference: result?.messageId ?? result?.id ?? null, failureReason: null } });
    } catch (error) {
      const terminal = error.permanent || tryNo >= 4;
      await prisma.notification.update({ where: { notificationId: row.notificationId }, data: { status: terminal ? 'failed' : 'pending', attemptCount: tryNo, failureReason: String(error.message ?? 'Provider error').slice(0, 500), nextAttemptAt: terminal ? null : new Date(Date.now() + 30000 * 2 ** (tryNo - 1)) } });
    }
  }
  async function retryDue(limit = 50) {
    const rows = await prisma.notification.findMany({ where: { status: 'pending', OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: new Date() } }] }, orderBy: { createdAt: 'asc' }, take: limit, include: { customer: { select: { firstName: true } } } });
    for (const row of rows) await deliver({ row, customer: row.customer, data: {} });
  }
  return { enqueue, retryDue };
}
