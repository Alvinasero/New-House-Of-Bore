import { getPrisma, disconnectPrisma } from '../config/database.js';

try {
  const result = await getPrisma().cart.updateMany({ where: { customerId: null, guestToken: { not: null }, status: 'active', expiresAt: { lte: new Date() } }, data: { status: 'expired' } });
  process.stdout.write(`Expired ${result.count} abandoned guest cart(s).\n`);
} catch (error) {
  process.stderr.write(`Guest cart expiration failed: ${error.message}\n`);
  process.exitCode = 1;
} finally {
  await disconnectPrisma();
}
