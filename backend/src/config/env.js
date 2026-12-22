import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().url().refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), 'DATABASE_URL must be a PostgreSQL connection URL.'),
  FRONTEND_URL: z.string().min(1).default('http://localhost:5173'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must contain at least 32 characters.'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  EMAIL_HOST: z.string().optional().default(''),
  EMAIL_PORT: z.coerce.number().int().min(1).max(65535).optional().default(587),
  EMAIL_USER: z.string().optional().default(''),
  EMAIL_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default(''),
  SMS_API_URL: z.string().url().optional().or(z.literal('')).default(''),
  SMS_API_TOKEN: z.string().optional().default(''),
  WHATSAPP_API_URL: z.string().url().optional().or(z.literal('')).default(''),
  WHATSAPP_API_TOKEN: z.string().optional().default(''),
  CUSTOMER_SESSION_MINUTES: z.coerce.number().int().min(5).max(1440).default(30),
  ADMIN_SESSION_MINUTES: z.coerce.number().int().min(5).max(60).default(15),
  API_RATE_LIMIT: z.coerce.number().int().min(30).max(1000).default(120),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(3).max(30).default(8),
  PAYMENT_RATE_LIMIT: z.coerce.number().int().min(1).max(20).default(5),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  DARAJA_ENVIRONMENT: z.enum(['sandbox', 'production']).default('sandbox'),
  DARAJA_CONSUMER_KEY: z.string().optional().default(''),
  DARAJA_CONSUMER_SECRET: z.string().optional().default(''),
  DARAJA_SHORTCODE: z.string().optional().default(''),
  DARAJA_PASSKEY: z.string().optional().default(''),
  DARAJA_CALLBACK_URL: z.string().optional().default(''),
  DARAJA_TRANSACTION_TYPE: z.string().optional().default('CustomerPayBillOnline'),
  DARAJA_ACCOUNT_REFERENCE: z.string().optional().default('HOUSEOFBore'),
  DARAJA_TRANSACTION_DESCRIPTION: z.string().optional().default('HOB order'),
});

export function readEnv(source = process.env) {
  const result = schema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join('; ');
    throw new Error(`Invalid backend environment configuration: ${details}`);
  }
  if (result.data.NODE_ENV === 'production' && /replace|example|change.?me|placeholder/i.test(result.data.SESSION_SECRET)) throw new Error('Invalid backend environment configuration: SESSION_SECRET must be a generated production secret.');
  return {
    ...result.data,
    FRONTEND_ORIGINS: result.data.FRONTEND_URL.split(',').map((origin) => origin.trim()).filter(Boolean),
    ...(result.data.DARAJA_CALLBACK_URL ? { DARAJA_CALLBACK_URL: result.data.DARAJA_CALLBACK_URL.trim() } : {}),
  };
}
