/**
 * HTTP controller for Auth endpoints.
 * Reads validated input, calls AuthService, and sends JSON responses.
 */
export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      try {
        const user = await authService.register(req.body);
        res.status(201).json({ user });
      } catch (error) {
        next(error);
      }
    },

    async login(req, res, next) {
      try {
        const result = await authService.login(req.body);
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
