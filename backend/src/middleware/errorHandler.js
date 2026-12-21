import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;
  const known = error instanceof AppError;
  const parserError = error?.code === 'LIMIT_FILE_SIZE' ? 413 : error?.code === 'LIMIT_UNEXPECTED_FILE' ? 400 : Number(error?.statusCode ?? error?.status);
  const status = known ? error.statusCode : error instanceof ZodError ? 400 : [400, 413, 415].includes(parserError) ? parserError : 500;
  const code = known ? error.code : error instanceof ZodError ? 'VALIDATION_FAILED' : status === 413 ? 'PAYLOAD_TOO_LARGE' : status === 415 ? 'UNSUPPORTED_MEDIA_TYPE' : status === 400 ? 'MALFORMED_REQUEST' : 'INTERNAL_SERVER_ERROR';
  const message = known ? error.message : error?.code === 'LIMIT_FILE_SIZE' ? 'The uploaded image exceeds the 5 MiB limit.' : error?.code === 'LIMIT_UNEXPECTED_FILE' ? 'Only one image file can be uploaded at a time.' : error instanceof ZodError ? 'The request contains invalid fields.' : status === 413 ? 'The request body is too large.' : status === 400 ? 'The request body is malformed.' : status === 415 ? 'The request content type is not supported.' : 'An unexpected server error occurred.';

  if (status >= 500) req.log?.error({ err: error }, 'Request failed');
  else if (!known && error instanceof ZodError) req.log?.warn({ err: error }, 'Request validation failed');

  res.status(status).json({
    success: false,
    error: { code, message, ...(known && error.details ? { details: error.details } : {}) },
    requestId: req.id,
  });
}
