import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { OAuth2Client } from 'google-auth-library';
import { authenticateAdmin, authenticateCustomer } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';

const email = z.string().trim().email().max(255).transform((v) => v.toLowerCase());
const password = z.string().min(12).max(128).regex(/[A-Za-z]/).regex(/[0-9]/).refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password must be 12 to 72 UTF-8 bytes and contain letters and numbers.');
const registerSchema = z.object({ first_name: z.string().trim().min(1).max(100), last_name: z.string().trim().min(1).max(100), email, phone: z.string().trim().max(30).optional().or(z.literal('')), password, confirm_password: z.string() }).refine((v) => v.password === v.confirm_password, { path: ['confirm_password'], message: 'Passwords do not match.' });
const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
const publicCustomer = (c) => ({ customer_id: c.customerId, first_name: c.firstName, last_name: c.lastName, email: c.email, phone: c.phone, email_verified: c.emailVerified, account_status: c.accountStatus, created_at: c.createdAt });
const publicAdmin = (a) => ({ admin_id: a.adminId, full_name: a.fullName, email: a.email, role: a.role, account_status: a.accountStatus, permissions: ['admin', 'administrator', 'super_admin', 'super_administrator'].includes(a.role) ? ['*'] : [`admin.${a.role}.*`] });
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const jwtKey = (secret) => new TextEncoder().encode(secret);
const active = (status) => status === 'active';
async function issueCookie(res, env, subject, kind, version = 0) {
  const minutes = kind === 'admin' ? env.ADMIN_SESSION_MINUTES : env.CUSTOMER_SESSION_MINUTES;
  const token = await new SignJWT({ typ: kind, ver: version }).setProtectedHeader({ alg: 'HS256' }).setSubject(subject).setIssuer('house-of-bore').setAudience(kind).setIssuedAt().setExpirationTime(`${minutes}m`).sign(jwtKey(env.SESSION_SECRET));
  res.cookie(kind === 'admin' ? 'hob_admin' : 'hob_customer', token, { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: minutes * 60 * 1000 });
}

async function sendVerification(env, to, rawToken) {
  if (!env.EMAIL_HOST || !env.EMAIL_FROM) return false;
  const nodemailer = (await import('nodemailer')).default;
  const transport = nodemailer.createTransport({ host: env.EMAIL_HOST, port: env.EMAIL_PORT, secure: env.EMAIL_PORT === 465, auth: env.EMAIL_USER ? { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD } : undefined });
  const link = `${env.FRONTEND_ORIGINS[0]}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await transport.sendMail({ from: env.EMAIL_FROM, to, subject: 'Verify your HOUSE OF BORE email', text: `Verify your email: ${link}` });
  return true;
}

async function createVerification(prisma, customerId) {
  const raw = randomBytes(32).toString('base64url');
  await prisma.emailVerificationToken.create({ data: { customerId, tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
  return raw;
}

function validationError(error) {
  throw new AppError(400, 'VALIDATION_ERROR', 'Please check the submitted fields.', { fields: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) });
}

export function createAuthRoutes(prisma, env, notifications) {
  const router = Router();
  const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.AUTH_RATE_LIMIT, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Please try again later.' } } });
  const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false });
  const resetLimit = rateLimit({ windowMs: 30 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false });
  const google = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

  router.post('/auth/register', registerLimit, async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body); if (!parsed.success) return validationError(parsed.error);
      const input = parsed.data;
      const existing = await prisma.customer.findFirst({ where: { email: { equals: input.email, mode: 'insensitive' } } });
      if (existing) return res.status(202).json({ success: true, data: { message: 'If the account can be created, you will receive further instructions.' } });
      const pwHash = await bcrypt.hash(input.password, 12);
      let customer;
      try {
        customer = await prisma.$transaction(async (tx) => {
          const c = await tx.customer.create({ data: { firstName: input.first_name, lastName: input.last_name, email: input.email, phone: input.phone || null, emailVerified: false, authentication: { create: { provider: 'email', providerUserId: input.email, passwordHash: pwHash } } } });
          return c;
        });
      } catch (error) { if (error.code === 'P2002') return res.status(202).json({ success: true, data: { message: 'If the account can be created, you will receive further instructions.' } }); throw error; }
      const token = await createVerification(prisma, customer.customerId);
      void notifications?.enqueue({ customerId: customer.customerId, event: 'welcome', key: `welcome:${customer.customerId}`, data: { subject: 'Welcome to HOUSE OF BORE', message: 'Welcome to HOUSE OF BORE. Your account is ready.' } });
      void notifications?.enqueue({ customerId: customer.customerId, event: 'email_verification', key: `verify:${hashToken(token)}`, data: { subject: 'Verify your HOUSE OF BORE email', message: `Verify your email at ${env.FRONTEND_ORIGINS[0]}/verify-email?token=${encodeURIComponent(token)}` } });
      return res.status(202).json({ success: true, data: { message: 'If the account can be created, you will receive further instructions.' } });
    } catch (error) { next(error); }
  });

  router.post('/auth/login', loginLimit, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body); if (!parsed.success) return validationError(parsed.error);
      const identity = await prisma.customerAuthentication.findUnique({ where: { provider_providerUserId: { provider: 'email', providerUserId: parsed.data.email } }, include: { customer: true } });
      const hash = identity?.passwordHash;
      const valid = await bcrypt.compare(parsed.data.password, hash || '$2b$12$C6UzMDM.H6dfI/f/IKcEe.OUkIfh9JfW7G6A5n6yyI1GJ6HM5o5K9S');
      if (!identity || !valid || !active(identity.customer.accountStatus)) { req.log?.warn({ event: 'auth.login.failed', actor_type: 'customer', request_id: req.id }, 'Customer authentication failed'); throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'); }
      req.log?.info({ event: 'auth.login.succeeded', actor_type: 'customer', actor_id: identity.customer.customerId, request_id: req.id }, 'Customer authenticated');
      await issueCookie(res, env, identity.customer.customerId, 'customer', identity.customer.sessionVersion);
      res.json({ success: true, data: { customer: publicCustomer(identity.customer) } });
    } catch (error) { next(error); }
  });

  router.get('/auth/session', authenticateCustomer, (req, res) => res.json({ success: true, data: { customer: publicCustomer(req.customer) } }));
  router.post('/auth/logout', authenticateCustomer, async (req, res) => { await prisma.customer.update({ where: { customerId: req.customer.customerId }, data: { sessionVersion: { increment: 1 } } }); res.clearCookie('hob_customer', { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }); res.json({ success: true, data: { logged_out: true } }); });

  router.post('/auth/verify-email', async (req, res, next) => {
    try {
      const parsed = z.object({ token: z.string().min(20).max(200) }).safeParse(req.body); if (!parsed.success) return validationError(parsed.error);
      const tokenHash = hashToken(parsed.data.token); const now = new Date();
      const record = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } });
      if (!record || record.usedAt || record.expiresAt <= now) throw new AppError(400, 'INVALID_VERIFICATION_TOKEN', 'This verification link is invalid or expired.');
      await prisma.$transaction(async (tx) => {
        const consumed = await tx.emailVerificationToken.updateMany({ where: { tokenId: record.tokenId, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
        if (consumed.count !== 1) throw new AppError(400, 'INVALID_VERIFICATION_TOKEN', 'This verification link is invalid or expired.');
        await tx.customer.update({ where: { customerId: record.customerId }, data: { emailVerified: true } });
      });
      void notifications?.enqueue({ customerId: record.customerId, event: 'email_verified', key: `email-verified:${record.tokenId}`, data: { subject: 'Your email is verified', message: 'Your HOUSE OF BORE email address has been verified.' } });
      res.json({ success: true, data: { email_verified: true } });
    } catch (error) { next(error); }
  });

  router.post('/auth/verification/resend', authenticateCustomer, async (req, res, next) => {
    try {
      if (req.customer.emailVerified) return res.json({ success: true, data: { verification_email_sent: false } });
      const token = await createVerification(prisma, req.customer.customerId); let sent = false;
      void notifications?.enqueue({ customerId: req.customer.customerId, event: 'email_verification', key: `verify:${hashToken(token)}`, data: { subject: 'Verify your HOUSE OF BORE email', message: `Verify your email at ${env.FRONTEND_ORIGINS[0]}/verify-email?token=${encodeURIComponent(token)}` } });
      sent = Boolean(env.EMAIL_HOST && env.EMAIL_FROM);
      res.json({ success: true, data: { verification_email_sent: sent } });
    } catch (error) { next(error); }
  });

  router.post('/auth/password/forgot', resetLimit, async (req, res, next) => {
    try {
      const parsed = z.object({ email }).strict().safeParse(req.body);
      if (!parsed.success) return res.status(202).json({ success: true, data: { reset_requested: true } });
      const customer = await prisma.customer.findFirst({ where: { email: { equals: parsed.data.email, mode: 'insensitive' }, accountStatus: 'active', authentication: { some: { provider: 'email' } } }, select: { customerId: true, email: true } });
      if (customer && env.EMAIL_HOST && env.EMAIL_FROM) {
        const raw = randomBytes(32).toString('base64url');
        await prisma.$transaction(async tx => {
          await tx.passwordResetToken.updateMany({ where: { customerId: customer.customerId, usedAt: null }, data: { usedAt: new Date() } });
          await tx.passwordResetToken.create({ data: { customerId: customer.customerId, tokenHash: hashToken(raw), expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
        });
        const nodemailer = (await import('nodemailer')).default;
        const transport = nodemailer.createTransport({ host: env.EMAIL_HOST, port: env.EMAIL_PORT, secure: env.EMAIL_PORT === 465, auth: env.EMAIL_USER ? { user: env.EMAIL_USER, pass: env.EMAIL_PASSWORD } : undefined });
        const link = `${env.FRONTEND_ORIGINS[0]}/reset-password?token=${encodeURIComponent(raw)}`;
        void transport.sendMail({ from: env.EMAIL_FROM, to: customer.email, subject: 'Reset your HOUSE OF BORE password', text: `Use this link within 30 minutes to reset your password: ${link}` }).catch(error => req.log?.warn({ event: 'auth.password_reset.delivery_failed', error_code: error?.code, request_id: req.id }, 'Password reset email could not be sent'));
      }
      req.log?.info({ event: 'auth.password_reset.requested', request_id: req.id }, 'Password reset request accepted');
      res.status(202).json({ success: true, data: { reset_requested: true } });
    } catch (error) { next(error); }
  });

  router.post('/auth/password/reset', resetLimit, async (req, res, next) => {
    try {
      const parsed = z.object({ token: z.string().min(30).max(200), new_password: password, confirm_password: z.string() }).strict().refine(v => v.new_password === v.confirm_password, { path: ['confirm_password'], message: 'Passwords do not match.' }).safeParse(req.body);
      if (!parsed.success) return validationError(parsed.error);
      const now = new Date(); const tokenHash = hashToken(parsed.data.token);
      const changed = await prisma.$transaction(async tx => {
        const token = await tx.passwordResetToken.findUnique({ where: { tokenHash } });
        if (!token || token.usedAt || token.expiresAt <= now) return false;
        const used = await tx.passwordResetToken.updateMany({ where: { tokenId: token.tokenId, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
        if (used.count !== 1) return false;
        await tx.customerAuthentication.updateMany({ where: { customerId: token.customerId, provider: 'email' }, data: { passwordHash: await bcrypt.hash(parsed.data.new_password, 12) } });
        await tx.customer.update({ where: { customerId: token.customerId }, data: { sessionVersion: { increment: 1 } } });
        await tx.passwordResetToken.updateMany({ where: { customerId: token.customerId, tokenId: { not: token.tokenId }, usedAt: null }, data: { usedAt: now } });
        return true;
      });
      if (!changed) throw new AppError(400, 'INVALID_RESET_TOKEN', 'This password reset link is invalid or expired.');
      req.log?.info({ event: 'auth.password_reset.completed', request_id: req.id }, 'Password reset completed');
      res.json({ success: true, data: { password_reset: true } });
    } catch (error) { next(error); }
  });

  router.post('/auth/google', loginLimit, async (req, res, next) => {
    try {
      if (!google) throw new AppError(503, 'GOOGLE_AUTH_UNAVAILABLE', 'Google sign-in is not configured.');
      const parsed = z.object({ id_token: z.string().min(20).max(8192) }).safeParse(req.body); if (!parsed.success) return validationError(parsed.error);
      const ticket = await google.verifyIdToken({ idToken: parsed.data.id_token, audience: env.GOOGLE_CLIENT_ID });
      const claims = ticket.getPayload();
      if (!claims?.sub || !claims.email || claims.email_verified !== true || !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) throw new AppError(401, 'GOOGLE_TOKEN_INVALID', 'Google sign-in could not be verified.');
      const providerUserId = claims.sub;
      let identity = await prisma.customerAuthentication.findUnique({ where: { provider_providerUserId: { provider: 'google', providerUserId } }, include: { customer: true } });
      let customer = identity?.customer;
      if (!customer) {
        const sameEmail = await prisma.customer.findFirst({ where: { email: { equals: claims.email.toLowerCase(), mode: 'insensitive' } } });
        if (sameEmail) throw new AppError(409, 'ACCOUNT_LINK_REQUIRED', 'Sign in to your existing account before linking Google.');
        try {
          customer = await prisma.$transaction(async (tx) => tx.customer.create({ data: { firstName: claims.given_name || claims.name?.split(' ')[0] || 'Customer', lastName: claims.family_name || claims.name?.split(' ').slice(1).join(' ') || '', email: claims.email.toLowerCase(), emailVerified: true, authentication: { create: { provider: 'google', providerUserId } } } }));
        } catch (error) { if (error.code === 'P2002') throw new AppError(409, 'ACCOUNT_LINK_REQUIRED', 'Sign in to your existing account before linking Google.'); throw error; }
      }
      if (!active(customer.accountStatus)) throw new AppError(401, 'INVALID_CREDENTIALS', 'Google sign-in could not be completed.');
      await issueCookie(res, env, customer.customerId, 'customer', customer.sessionVersion); res.json({ success: true, data: { customer: publicCustomer(customer) } });
    } catch (error) { next(error); }
  });

  router.post('/auth/google/link', authenticateCustomer, async (req, res, next) => {
    try {
      if (!google) throw new AppError(503, 'GOOGLE_AUTH_UNAVAILABLE', 'Google sign-in is not configured.');
      const parsed = z.object({ id_token: z.string().min(20).max(8192) }).safeParse(req.body); if (!parsed.success) return validationError(parsed.error);
      const claims = (await google.verifyIdToken({ idToken: parsed.data.id_token, audience: env.GOOGLE_CLIENT_ID })).getPayload();
      if (!claims?.sub || claims.email_verified !== true || !claims.email || !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) throw new AppError(401, 'GOOGLE_TOKEN_INVALID', 'Google sign-in could not be verified.');
      if (claims.email.toLowerCase() !== req.customer.email.toLowerCase()) throw new AppError(409, 'GOOGLE_EMAIL_MISMATCH', 'The Google account email must match this customer account.');
      await prisma.customerAuthentication.create({ data: { customerId: req.customer.customerId, provider: 'google', providerUserId: claims.sub } });
      res.status(201).json({ success: true, data: { linked: true } });
    } catch (error) { if (error.code === 'P2002') return next(new AppError(409, 'GOOGLE_ALREADY_LINKED', 'This Google account is already linked.')); next(error); }
  });

  router.get('/customers/me', authenticateCustomer, (req, res) => res.json({ success: true, data: { customer: publicCustomer(req.customer) } }));
  router.patch('/customers/me', authenticateCustomer, async (req, res, next) => {
    try {
      const parsed = z.object({ first_name: z.string().trim().min(1).max(100).optional(), last_name: z.string().trim().min(1).max(100).optional(), phone: z.string().trim().max(30).nullable().optional(), email: email.optional() }).strict().safeParse(req.body);
      if (!parsed.success) return validationError(parsed.error);
      const d = parsed.data; const emailChanged = d.email && d.email !== req.customer.email;
      if (emailChanged && await prisma.customer.findFirst({ where: { email: { equals: d.email, mode: 'insensitive' }, customerId: { not: req.customer.customerId } } })) throw new AppError(409, 'EMAIL_UNAVAILABLE', 'An account with this email address already exists.');
      const updated = await prisma.$transaction(async (tx) => {
        const c = await tx.customer.update({ where: { customerId: req.customer.customerId }, data: { firstName: d.first_name, lastName: d.last_name, phone: d.phone, ...(emailChanged ? { email: d.email, emailVerified: false, sessionVersion: { increment: 1 } } : {}) } });
        if (emailChanged) { await tx.customerAuthentication.updateMany({ where: { customerId: c.customerId, provider: 'email' }, data: { providerUserId: d.email } }); }
        return c;
      });
      let sent = false;
      if (emailChanged && await prisma.customerAuthentication.findFirst({ where: { customerId: updated.customerId, provider: 'email' } })) {
        const token = await createVerification(prisma, updated.customerId); try { sent = await sendVerification(env, updated.email, token); } catch { /* resend endpoint remains available */ }
      }
      res.json({ success: true, data: { customer: publicCustomer(updated), ...(emailChanged ? { verification_email_sent: sent } : {}) } });
    } catch (error) { if (error.code === 'P2002') return next(new AppError(409, 'EMAIL_UNAVAILABLE', 'An account with this email address already exists.')); next(error); }
  });

  router.patch('/auth/password', authenticateCustomer, async (req, res, next) => {
    try {
      const parsed = z.object({ current_password: z.string().min(1).max(128), new_password: password, confirm_password: z.string() }).refine((v) => v.new_password === v.confirm_password, { path: ['confirm_password'], message: 'Passwords do not match.' }).safeParse(req.body);
      if (!parsed.success) return validationError(parsed.error);
      const identity = await prisma.customerAuthentication.findUnique({ where: { customerId_provider: { customerId: req.customer.customerId, provider: 'email' } } });
      if (!identity?.passwordHash || !await bcrypt.compare(parsed.data.current_password, identity.passwordHash)) throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Current password is incorrect.');
      await prisma.$transaction([prisma.customerAuthentication.update({ where: { authId: identity.authId }, data: { passwordHash: await bcrypt.hash(parsed.data.new_password, 12) } }), prisma.customer.update({ where: { customerId: req.customer.customerId }, data: { sessionVersion: { increment: 1 } } })]);
      res.clearCookie('hob_customer', { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/' });
      req.log?.info({ event: 'auth.password.changed', actor_type: 'customer', actor_id: req.customer.customerId, request_id: req.id }, 'Customer password changed');
      void notifications?.enqueue({ customerId: req.customer.customerId, event: 'password_changed', key: `password-changed:${identity.authId}:${Date.now()}`, data: { subject: 'Your password was changed', message: 'Your account password was changed successfully.' } });
      res.json({ success: true, data: { password_changed: true } });
    } catch (error) { next(error); }
  });

  router.post('/admin/auth/login', loginLimit, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body); if (!parsed.success) return validationError(parsed.error);
      const admin = await prisma.admin.findUnique({ where: { email: parsed.data.email } });
      const valid = await bcrypt.compare(parsed.data.password, admin?.passwordHash || '$2b$12$C6UzMDM.H6dfI/f/IKcEe.OUkIfh9JfW7G6A5n6yyI1GJ6HM5o5K9S');
      if (!admin || !valid || !active(admin.accountStatus)) { req.log?.warn({ event: 'auth.login.failed', actor_type: 'admin', request_id: req.id }, 'Administrator authentication failed'); throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'); }
      req.log?.info({ event: 'auth.login.succeeded', actor_type: 'admin', actor_id: admin.adminId, request_id: req.id }, 'Administrator authenticated');
      await issueCookie(res, env, admin.adminId, 'admin', admin.sessionVersion); res.json({ success: true, data: { admin: publicAdmin(admin) } });
    } catch (error) { next(error); }
  });
  router.get('/admin/auth/session', authenticateAdmin, (req, res) => res.json({ success: true, data: { admin: publicAdmin(req.admin) } }));
  router.post('/admin/auth/logout', authenticateAdmin, async (req, res) => { await prisma.admin.update({ where: { adminId: req.admin.adminId }, data: { sessionVersion: { increment: 1 } } }); res.clearCookie('hob_admin', { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }); res.json({ success: true, data: { logged_out: true } }); });

  return router;
}
