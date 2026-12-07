import { z } from 'zod';
import { WORKSPACE_ROLES } from '../config/permissions.js';

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2, 'Business name must be at least 2 characters').max(100),
  category: z.enum(['retail', 'ecommerce', 'agency', 'services', 'saas', 'other']).optional(),
  description: z.string().trim().max(500).optional(),
  currency: z.string().trim().min(3).max(5).toUpperCase().optional(),
  timezone: z.string().trim().max(60).optional(),
});

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  category: z.enum(['retail', 'ecommerce', 'agency', 'services', 'saas', 'other']).optional(),
  description: z.string().trim().max(500).optional(),
  email: z.string().trim().email('Invalid email').or(z.literal('')).optional(),
  phone: z.string().trim().max(25).optional(),
  currency: z.string().trim().min(3).max(5).toUpperCase().optional(),
  timezone: z.string().trim().max(60).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  role: z.enum(['admin', 'manager', 'staff', 'support']),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(WORKSPACE_ROLES),
});

