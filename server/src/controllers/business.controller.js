import * as businessService from '../services/business.service.js';

export async function createBusiness(req, res, next) {
  try {
    const result = await businessService.createBusiness(req.user._id, req.body);
    res.status(201).json({
      status: 'ok',
      message: 'Business workspace created.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function listMyBusinesses(req, res, next) {
  try {
    const workspaces = await businessService.listUserBusinesses(req.user._id);
    res.status(200).json({
      status: 'ok',
      data: { workspaces },
    });
  } catch (error) {
    next(error);
  }
}

export function getCurrentBusiness(req, res) {
  res.status(200).json({
    status: 'ok',
    data: {
      business: req.business,
      membership: {
        id: req.membership._id,
        role: req.membership.role,
        permissions: req.membership.permissions,
      },
    },
  });
}

export async function updateCurrentBusiness(req, res, next) {
  try {
    const business = await businessService.updateBusiness(
      req.business._id,
      req.user._id,
      req.body
    );
    res.status(200).json({
      status: 'ok',
      message: 'Business settings updated.',
      data: { business },
    });
  } catch (error) {
    next(error);
  }
}

export async function inviteMember(req, res, next) {
  try {
    const result = await businessService.inviteMember(
      req.business._id,
      req.user._id,
      req.body
    );
    res.status(201).json({
      status: 'ok',
      message: 'Invitation created.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function acceptInvitation(req, res, next) {
  try {
    const result = await businessService.acceptInvitation(req.params.token, req.user);
    res.status(200).json({
      status: 'ok',
      message: 'Joined business workspace.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function listMembers(req, res, next) {
  try {
    const data = await businessService.listMembers(req.business._id);
    res.status(200).json({ status: 'ok', data });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRole(req, res, next) {
  try {
    const membership = await businessService.updateMemberRole(
      req.business._id,
      req.user._id,
      req.params.membershipId,
      req.body.role
    );
    res.status(200).json({
      status: 'ok',
      message: 'Member role updated.',
      data: { membership },
    });
  } catch (error) {
    next(error);
  }
}

export async function removeMember(req, res, next) {
  try {
    const result = await businessService.removeMember(
      req.business._id,
      req.user._id,
      req.params.membershipId
    );
    res.status(200).json({ status: 'ok', ...result });
  } catch (error) {
    next(error);
  }
}

export async function listActivityLogs(req, res, next) {
  try {
    const logs = await businessService.listActivityLogs(req.business._id);
    res.status(200).json({ status: 'ok', data: { logs } });
  } catch (error) {
    next(error);
  }
}

