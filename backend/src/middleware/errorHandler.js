import { AppError } from "../errors/AppError.js";

/**
 * Central Express error handler.
 * Turns AppError instances into `{ error: { code, message } }` JSON
 * and hides internal details for unexpected 500 errors.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  return res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong. Please try again later.",
    },
  });
}
