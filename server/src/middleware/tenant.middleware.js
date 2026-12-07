import mongoose from 'mongoose';
import Business from '../models/Business.model.js';
import Membership from '../models/Membership.model.js';
import { AppError } from '../utils/AppError.js';

/**
 * Enforces strict multi-tenant isolation:
 * Reads `x-business-id` header, verifies the authenticated user has an active
 * Membership in that Business, and attaches `req.business` and `req.membership`.
 */
export async function requireBusinessContext(req, res, next) {
  try {
    const businessId = req.headers['x-business-id'];

    if (!businessId || !mongoose.Types.ObjectId.isValid(businessId)) {
      return next(new AppError('Valid x-business-id header is required.', 400));
    }

    const membership = await Membership.findOne({
      userId: req.user._id,
      businessId,
      status: 'active',
    });

    if (!membership) {
      return next(
        new AppError('You do not have access to this business workspace.', 403)
      );
    }

    const business = await Business.findOne({ _id: businessId, isActive: true });
    if (!business) {
      return next(new AppError('Business workspace not found or inactive.', 404));
    }

    req.business = business;
    req.membership = membership;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Checks whether the active membership includes the required workspace permission(s).
 */
export function requirePermission(...requiredPermissions) {
  return (req, res, next) => {
    if (!req.membership) {
      return next(new AppError('Business workspace context is missing.', 500));
    }

    const userPerms = req.membership.permissions || [];
    const hasAll = requiredPermissions.every((perm) => userPerms.includes(perm));

    if (!hasAll) {
      return next(
        new AppError('Insufficient workspace permissions for this action.', 403)
      );
    }

    next();
  };
}

