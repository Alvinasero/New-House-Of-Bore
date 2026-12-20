import { AppError } from '../utils/AppError.js';

export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      return next(new AppError(400, 'VALIDATION_FAILED', 'The request contains invalid fields.', result.error.flatten()));
    }
    req[target] = result.data;
    next();
  };
}
