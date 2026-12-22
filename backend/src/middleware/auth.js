import { jwtVerify } from 'jose';
import { AppError } from '../utils/AppError.js';

const keyFor = (secret) => new TextEncoder().encode(secret);

export async function authenticateCustomer(req, _res, next) {
  let payload;
  try {
    ({ payload } = await jwtVerify(req.cookies?.hob_customer, keyFor(req.app.locals.env.SESSION_SECRET), { issuer: 'house-of-bore', audience: 'customer' }));
  } catch { return next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.')); }
  try {
    const customer = await req.app.locals.prisma.customer.findUnique({ where: { customerId: payload.sub } });
    if (!customer || customer.accountStatus !== 'active' || payload.ver !== customer.sessionVersion) return next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.'));
    req.customer = customer;
    return next();
  } catch (error) { return next(error); }
}

export async function authenticateAdmin(req, _res, next) {
  let payload;
  try {
    ({ payload } = await jwtVerify(req.cookies?.hob_admin, keyFor(req.app.locals.env.SESSION_SECRET), { issuer: 'house-of-bore', audience: 'admin' }));
  } catch { return next(new AppError(401, 'ADMIN_AUTH_REQUIRED', 'Administrator sign-in is required.')); }
  try {
    const admin = await req.app.locals.prisma.admin.findUnique({ where: { adminId: payload.sub } });
    if (!admin || admin.accountStatus !== 'active' || payload.ver !== admin.sessionVersion) return next(new AppError(401, 'ADMIN_AUTH_REQUIRED', 'Administrator sign-in is required.'));
    req.admin = admin;
    return next();
  } catch (error) { return next(error); }
}

export function requireAdminRoles(...roles) {
  return (req, _res, next) => roles.includes(req.admin?.role) || ['admin', 'administrator', 'super_admin', 'super_administrator'].includes(req.admin?.role)
    ? next() : next(new AppError(403, 'ADMIN_FORBIDDEN', 'You do not have permission to perform this action.'));
}

export function requireTrustedOrigin(req, _res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) || req.path === '/payments/mpesa/callback') return next();
  const hasSessionCookie = Boolean(req.cookies?.hob_customer || req.cookies?.hob_admin);
  if (!hasSessionCookie) return next();
  const origin = req.get('origin');
  if (!origin || !req.app.locals.env.FRONTEND_ORIGINS.includes(origin)) return next(new AppError(403, 'CSRF_ORIGIN_DENIED', 'This request origin is not allowed.'));
  return next();
}
