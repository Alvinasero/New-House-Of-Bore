import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.mts';

const io = createInterface({ input: stdin, output: stdout });
let prisma;
try {
  const fullName = (await io.question('Administrator full name: ')).trim();
  const email = (await io.question('Administrator email: ')).trim().toLowerCase();
  const role = (await io.question('Role (admin, product_manager, inventory_manager, order_manager, customer_support): ')).trim();
  const password = process.env.HOB_ADMIN_PASSWORD;
  if (!password) throw new Error('Set HOB_ADMIN_PASSWORD in the process environment before provisioning.');
  if (!fullName || fullName.length > 150 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 12 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) throw new Error('Input validation failed.');
  if (!['admin', 'administrator', 'super_admin', 'super_administrator', 'product_manager', 'inventory_manager', 'order_manager', 'customer_support'].includes(role)) throw new Error('Unsupported administrator role.');
  prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.admin.create({ data: { fullName, email, role, passwordHash } });
  stdout.write(`Provisioned administrator ${admin.email} (${admin.adminId}).\n`);
} catch (error) {
  stdout.write(`Administrator provisioning failed: ${error.message}\n`);
  process.exitCode = 1;
} finally {
  io.close();
  if (prisma) await prisma.$disconnect();
}
