import express from 'express';
import { randomUUID } from 'node:crypto';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { createApiRoutes } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requireTrustedOrigin } from './middleware/auth.js';
import { AppError } from './utils/AppError.js';

export function createApp({ env, prisma, logger = true }) {
  const app = express();
  app.locals.env = env;
  app.locals.prisma = prisma;
  app.disable('x-powered-by');
  app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
  if (logger) app.use(pinoHttp({ redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'], serializers: { req(req) { return { id: req.id, method: req.method, url: String(req.url ?? '').split('?')[0] }; } } }));
  app.use((req, res, next) => {
    req.id ??= randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
  });
  app.use(helmet());
  app.use(cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || env.FRONTEND_ORIGINS.includes(origin)) return callback(null, true);
      return callback(new AppError(403, 'CORS_ORIGIN_DENIED', 'Origin is not allowed by CORS.'));
    },
  }));
  app.use(express.json({ limit: '1mb', strict: true }));
  app.use(cookieParser());
  app.use('/api/v1', requireTrustedOrigin);
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use('/api/v1', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.API_RATE_LIMIT,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler(req, res) {
      res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' }, requestId: req.id });
    },
  }));
  app.use('/api/v1', createApiRoutes(prisma, env));
  app.use('/api/v1', notFound);
  app.use(errorHandler);
  return app;
}
