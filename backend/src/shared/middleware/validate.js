// Validation middleware.
// WHY: request validation runs BEFORE controllers, so handlers can trust their
// inputs. A zod schema for body/params/query is parsed; on failure we throw a
// ValidationError with structured field-level details, which the central funnel
// turns into a 400 with the uniform envelope. `.strict()` schemas reject unknown
// fields (defense against mass-assignment / typos).

import { ValidationError } from '../errors/AppError.js';

export function validate(schemas = {}) {
  return (req, _res, next) => {
    try {
      for (const key of ['body', 'params', 'query']) {
        const schema = schemas[key];
        if (!schema) continue;
        const result = schema.safeParse(req[key]);
        if (!result.success) {
          const details = result.error.issues.map((i) => ({
            field: [key, ...i.path].join('.'),
            issue: i.message,
          }));
          throw new ValidationError('Request validation failed', details);
        }
        // Replace with the parsed (and coerced/cleaned) value.
        req[key] = result.data;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export default validate;
