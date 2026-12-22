import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;
  const known = error instanceof AppError;
  const parserError = error?.code === 'LIMIT_FILE_SIZE' ? 413 : error?.code === 'LIMIT_UNEXPECTED_FILE' ? 400 : Number(error?.statusCode ?? error?.status);
  const status = known ? error.statusCode : error instanceof ZodError ? 400 : [400, 413, 415].includes(parserError) ? parserError : 500;
  const code = known ? error.code : error instanceof ZodError ? 'VALIDATION_FAILED' : status === 413 ? 'PAYLOAD_TOO_LARGE' : status === 415 ? 'UNSUPPORTED_MEDIA_TYPE' : status === 400 ? 'MALFORMED_REQUEST' : 'INTERNAL_SERVER_ERROR';
  const message = known ? error.message : error?.code === 'LIMIT_FILE_SIZE' ? 'The uploaded image exceeds the 5 MiB limit.' : error?.code === 'LIMIT_UNEXPECTED_FILE' ? 'Only one image file can be uploaded at a time.' : error instanceof ZodError ? 'The request contains invalid fields.' : status === 413 ? 'The request body is too large.' : status === 400 ? 'The request body is malformed.' : status === 415 ? 'The request content type is not supported.' : 'An unexpected server error occurred.';

  if (status >= 500) req.log?.error({ event: 'api.error', error_name: error?.name, error_code: error?.code, request_id: req.id }, 'Request failed');
  else if (status === 401 || status === 403 || status === 429) req.log?.warn({ event: 'api.security_response', status, code, request_id: req.id }, 'Security control rejected request');
  else if (status === 400) req.log?.warn({ event: 'api.invalid_request', code, request_id: req.id }, 'Invalid request rejected');

  res.status(status).json({
    success: false,
    error: { code, message, ...(known && error.details ? { details: error.details } : {}) },
    requestId: req.id,
  });
}
