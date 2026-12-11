import { ValidationError } from "../errors/AppError.js";

/**
 * Validates `req.body` against a Zod schema.
 * On failure, passes a clear 400 ValidationError to the error middleware.
 */
export function validateBody(schema) {
  return function validate(req, _res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      const field = firstIssue.path.join(".") || "body";
      return next(new ValidationError(`${field}: ${firstIssue.message}`));
    }

    req.body = result.data;
    return next();
  };
}
