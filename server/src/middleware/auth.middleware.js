import User from '../models/User.model.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';

/**
 * Extracts JWT from the HttpOnly cookie (browser) or Authorization Bearer header (API clients),
 * verifies it, and attaches the authenticated user to req.user.
 */
export async function protect(req, res, next) {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch {
      return next(new AppError('Session expired or invalid. Please log in again.', 401));
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      return next(new AppError('Account not found or deactivated.', 401));
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Role-based access control (RBAC) middleware for platform-level roles.
 * Example: router.get('/admin/stats', protect, authorize('super_admin'), handler)
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.platformRole)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }

    next();
  };
}

