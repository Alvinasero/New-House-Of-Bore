import { jwtVerify } from 'jose';
import { AppError } from '../utils/AppError.js';

const keyFor = (secret) => new TextEncoder().encode(secret);

export async function authenticateCustomer(req, _res, next) {
  try {
    const { payload } = await jwtVerify(req.cookies?.hob_customer, keyFor(req.app.locals.env.SESSION_SECRET), { issuer: 'house-of-bore', audience: 'customer' });
    const customer = await req.app.locals.prisma.customer.findUnique({ where: { customerId: payload.sub } });
    if (!customer || customer.accountStatus !== 'active') throw new Error('inactive');
    req.customer = customer;
    next();
  } catch { next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.')); }
}

export async function authenticateAdmin(req, _res, next) {
  try {
    const { payload } = await jwtVerify(req.cookies?.hob_admin, keyFor(req.app.locals.env.SESSION_SECRET), { issuer: 'house-of-bore', audience: 'admin' });
    const admin = await req.app.locals.prisma.admin.findUnique({ where: { adminId: payload.sub } });
    if (!admin || admin.accountStatus !== 'active') throw new Error('inactive');
    req.admin = admin;
    next();
  } catch { next(new AppError(401, 'ADMIN_AUTH_REQUIRED', 'Administrator sign-in is required.')); }
}

export function requireAdminRoles(...roles) {
  return (req, _res, next) => roles.includes(req.admin?.role) || ['admin', 'administrator', 'super_admin', 'super_administrator'].includes(req.admin?.role)
    ? next() : next(new AppError(403, 'ADMIN_FORBIDDEN', 'You do not have permission to perform this action.'));
}
