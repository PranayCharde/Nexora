import crypto from 'crypto';
import User from '../models/User.model.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/jwt.js';
import { env } from '../config/env.js';

export async function registerUser({ name, email, password }) {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    platformRole: 'user', // Always default to standard user; never trust role from client
  });

  const token = signToken({ userId: user._id, platformRole: user.platformRole });

  return {
    user: user.toSafeJSON(),
    token,
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken({ userId: user._id, platformRole: user.platformRole });

  return {
    user: user.toSafeJSON(),
    token,
  };
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });

  // Always return a generic message so attackers cannot enumerate registered emails
  if (!user) {
    return {
      message: 'If an account with that email exists, a password reset link has been generated.',
    };
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;

  // In development (₹0 setup), log the reset URL to the server console instead of requiring SMTP
  if (env.nodeEnv === 'development') {
    console.log(`[Auth] Password reset link for ${email}: ${resetUrl}`);
  }

  return {
    message: 'If an account with that email exists, a password reset link has been generated.',
    ...(env.nodeEnv === 'development' && { devResetUrl: resetUrl }),
  };
}

export async function resetPassword(rawToken, newPassword) {
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Password reset token is invalid or has expired.', 400);
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return { message: 'Password has been reset successfully. You can now log in.' };
}

export async function updateUserProfile(userId, { name }) {
  const user = await User.findByIdAndUpdate(
    userId,
    { name },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  return user.toSafeJSON();
}

