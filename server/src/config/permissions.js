export const WORKSPACE_ROLES = ['owner', 'admin', 'manager', 'staff', 'support'];

export const ROLE_PERMISSIONS = {
  owner: [
    'business:read',
    'business:update',
    'members:read',
    'members:invite',
    'members:manage',
    'products:read',
    'products:manage',
    'orders:read',
    'orders:manage',
    'crm:read',
    'crm:manage',
    'analytics:read',
  ],
  admin: [
    'business:read',
    'business:update',
    'members:read',
    'members:invite',
    'members:manage',
    'products:read',
    'products:manage',
    'orders:read',
    'orders:manage',
    'crm:read',
    'crm:manage',
    'analytics:read',
  ],
  manager: [
    'business:read',
    'members:read',
    'products:read',
    'products:manage',
    'orders:read',
    'orders:manage',
    'crm:read',
    'crm:manage',
    'analytics:read',
  ],
  staff: [
    'business:read',
    'products:read',
    'orders:read',
    'orders:manage',
    'crm:read',
  ],
  support: [
    'business:read',
    'orders:read',
    'crm:read',
    'crm:manage',
  ],
};

export function getPermissionsForRole(role) {
  return ROLE_PERMISSIONS[role] || [];
}

