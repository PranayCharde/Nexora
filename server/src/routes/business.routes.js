import { Router } from 'express';
import * as businessController from '../controllers/business.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  requireBusinessContext,
  requirePermission,
} from '../middleware/tenant.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  createBusinessSchema,
  inviteMemberSchema,
  updateBusinessSchema,
  updateMemberRoleSchema,
} from '../validators/business.validator.js';

const router = Router();

// All business endpoints require an authenticated user
router.use(protect);

// User-level workspace management (no x-business-id required yet)
router.post('/', validateBody(createBusinessSchema), businessController.createBusiness);
router.get('/', businessController.listMyBusinesses);
router.post('/invitations/accept/:token', businessController.acceptInvitation);

// Tenant-scoped endpoints (require x-business-id header + active membership)
router.get(
  '/current',
  requireBusinessContext,
  requirePermission('business:read'),
  businessController.getCurrentBusiness
);
router.patch(
  '/current',
  requireBusinessContext,
  requirePermission('business:update'),
  validateBody(updateBusinessSchema),
  businessController.updateCurrentBusiness
);
router.get(
  '/current/members',
  requireBusinessContext,
  requirePermission('members:read'),
  businessController.listMembers
);
router.post(
  '/current/invitations',
  requireBusinessContext,
  requirePermission('members:invite'),
  validateBody(inviteMemberSchema),
  businessController.inviteMember
);
router.patch(
  '/current/members/:membershipId',
  requireBusinessContext,
  requirePermission('members:manage'),
  validateBody(updateMemberRoleSchema),
  businessController.updateMemberRole
);
router.delete(
  '/current/members/:membershipId',
  requireBusinessContext,
  requirePermission('members:manage'),
  businessController.removeMember
);
router.get(
  '/current/activity',
  requireBusinessContext,
  requirePermission('business:read'),
  businessController.listActivityLogs
);

export default router;

