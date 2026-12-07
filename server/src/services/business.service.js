import crypto from 'crypto';
import Business from '../models/Business.model.js';
import Membership from '../models/Membership.model.js';
import Invitation from '../models/Invitation.model.js';
import ActivityLog from '../models/ActivityLog.model.js';
import User from '../models/User.model.js';
import { getPermissionsForRole } from '../config/permissions.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

function generateSlug(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base || 'workspace'}-${suffix}`;
}

async function logActivity(businessId, actorId, action, metadata = {}) {
  await ActivityLog.create({ businessId, actorId, action, metadata });
}

export async function createBusiness(userId, data) {
  const slug = generateSlug(data.name);

  const business = await Business.create({
    ...data,
    slug,
    ownerId: userId,
  });

  const membership = await Membership.create({
    userId,
    businessId: business._id,
    role: 'owner',
    permissions: getPermissionsForRole('owner'),
    status: 'active',
  });

  await logActivity(business._id, userId, 'business.created', {
    businessName: business.name,
  });

  return { business, membership };
}

export async function listUserBusinesses(userId) {
  const memberships = await Membership.find({ userId, status: 'active' })
    .populate('businessId')
    .sort({ createdAt: -1 });

  return memberships
    .filter((m) => m.businessId && m.businessId.isActive)
    .map((m) => ({
      business: m.businessId,
      role: m.role,
      permissions: m.permissions,
      membershipId: m._id,
    }));
}

export async function updateBusiness(businessId, actorId, data) {
  const business = await Business.findByIdAndUpdate(businessId, data, {
    new: true,
    runValidators: true,
  });

  if (!business) {
    throw new AppError('Business not found.', 404);
  }

  await logActivity(businessId, actorId, 'business.updated', {
    updatedFields: Object.keys(data),
  });

  return business;
}

export async function inviteMember(businessId, actorId, { email, role }) {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const existingMember = await Membership.findOne({
      businessId,
      userId: existingUser._id,
      status: 'active',
    });
    if (existingMember) {
      throw new AppError('This user is already an active member of the workspace.', 409);
    }
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  // Revoke any older pending invitations for this email in this business
  await Invitation.updateMany(
    { businessId, email, status: 'pending' },
    { status: 'revoked' }
  );

  const invitation = await Invitation.create({
    businessId,
    email,
    role,
    tokenHash,
    invitedBy: actorId,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
  });

  await logActivity(businessId, actorId, 'member.invited', { email, role });

  if (env.nodeEnv === 'development') {
    console.log(`[Invite] Token for ${email} (business ${businessId}): ${rawToken}`);
  }

  return {
    invitation: {
      id: invitation._id,
      email: invitation.email,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    },
    ...(env.nodeEnv === 'development' && { devInviteToken: rawToken }),
  };
}

export async function acceptInvitation(rawToken, user) {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const invitation = await Invitation.findOne({
    tokenHash,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  });

  if (!invitation) {
    throw new AppError('Invitation token is invalid or has expired.', 400);
  }

  if (invitation.email !== user.email.toLowerCase()) {
    throw new AppError('This invitation was sent to a different email address.', 403);
  }

  const existing = await Membership.findOne({
    userId: user._id,
    businessId: invitation.businessId,
  });

  let membership;
  if (existing) {
    existing.role = invitation.role;
    existing.permissions = getPermissionsForRole(invitation.role);
    existing.status = 'active';
    membership = await existing.save();
  } else {
    membership = await Membership.create({
      userId: user._id,
      businessId: invitation.businessId,
      role: invitation.role,
      permissions: getPermissionsForRole(invitation.role),
      status: 'active',
      invitedBy: invitation.invitedBy,
    });
  }

  invitation.status = 'accepted';
  await invitation.save();

  await logActivity(invitation.businessId, user._id, 'member.joined', {
    email: user.email,
    role: invitation.role,
  });

  const business = await Business.findById(invitation.businessId);
  return { business, membership };
}

export async function listMembers(businessId) {
  const members = await Membership.find({ businessId, status: 'active' })
    .populate('userId', 'name email lastLoginAt')
    .sort({ createdAt: 1 });

  const pendingInvitations = await Invitation.find({
    businessId,
    status: 'pending',
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  return { members, pendingInvitations };
}

export async function updateMemberRole(businessId, actorId, membershipId, newRole) {
  const target = await Membership.findOne({ _id: membershipId, businessId });
  if (!target) {
    throw new AppError('Member not found in this workspace.', 404);
  }

  if (target.role === 'owner' && newRole !== 'owner') {
    const ownerCount = await Membership.countDocuments({
      businessId,
      role: 'owner',
      status: 'active',
    });
    if (ownerCount <= 1) {
      throw new AppError('Cannot demote the last owner of a business.', 400);
    }
  }

  target.role = newRole;
  target.permissions = getPermissionsForRole(newRole);
  await target.save();

  await logActivity(businessId, actorId, 'member.role_updated', {
    membershipId,
    newRole,
  });

  return target;
}

export async function removeMember(businessId, actorId, membershipId) {
  const target = await Membership.findOne({ _id: membershipId, businessId });
  if (!target) {
    throw new AppError('Member not found in this workspace.', 404);
  }

  if (target.role === 'owner') {
    const ownerCount = await Membership.countDocuments({
      businessId,
      role: 'owner',
      status: 'active',
    });
    if (ownerCount <= 1) {
      throw new AppError('Cannot remove the last owner of a business.', 400);
    }
  }

  await target.deleteOne();

  await logActivity(businessId, actorId, 'member.removed', { membershipId });
  return { message: 'Member removed from workspace.' };
}

export async function listActivityLogs(businessId) {
  return ActivityLog.find({ businessId })
    .populate('actorId', 'name email')
    .sort({ createdAt: -1 })
    .limit(30);
}

