import * as authService from '../services/auth.service.js';
import { setAuthCookie, clearAuthCookie } from '../utils/jwt.js';

export async function register(req, res, next) {
  try {
    const { user, token } = await authService.registerUser(req.body);
    setAuthCookie(res, token);

    res.status(201).json({
      status: 'ok',
      message: 'Account created successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { user, token } = await authService.loginUser(req.body);
    setAuthCookie(res, token);

    res.status(200).json({
      status: 'ok',
      message: 'Logged in successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.status(200).json({
    status: 'ok',
    message: 'Logged out successfully.',
  });
}

export function getMe(req, res) {
  res.status(200).json({
    status: 'ok',
    data: { user: req.user.toSafeJSON() },
  });
}

export async function updateMe(req, res, next) {
  try {
    const user = await authService.updateUserProfile(req.user._id, req.body);
    res.status(200).json({
      status: 'ok',
      message: 'Profile updated successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body.email);
    res.status(200).json({
      status: 'ok',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const result = await authService.resetPassword(req.params.token, req.body.password);
    res.status(200).json({
      status: 'ok',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

