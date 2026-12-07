const API_BASE_URL = import.meta.env.VITE_API_URL || '';
export const ACTIVE_BUSINESS_STORAGE_KEY = 'nexora_active_business_id';

export async function apiRequest(path, options = {}) {
  const activeBusinessId = localStorage.getItem(ACTIVE_BUSINESS_STORAGE_KEY);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(activeBusinessId ? { 'x-business-id': activeBusinessId } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export function fetchHealthStatus() {
  return apiRequest('/api/v1/health');
}

export const authApi = {
  register: (payload) =>
    apiRequest('/api/v1/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiRequest('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => apiRequest('/api/v1/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/api/v1/auth/me'),
  updateMe: (payload) =>
    apiRequest('/api/v1/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),
  forgotPassword: (email) =>
    apiRequest('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token, password) =>
    apiRequest(`/api/v1/auth/reset-password/${token}`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};

export const businessApi = {
  listMine: () => apiRequest('/api/v1/businesses'),
  create: (payload) =>
    apiRequest('/api/v1/businesses', { method: 'POST', body: JSON.stringify(payload) }),
  acceptInvite: (token) =>
    apiRequest(`/api/v1/businesses/invitations/accept/${token}`, { method: 'POST' }),
  getCurrent: () => apiRequest('/api/v1/businesses/current'),
  updateCurrent: (payload) =>
    apiRequest('/api/v1/businesses/current', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  listMembers: () => apiRequest('/api/v1/businesses/current/members'),
  inviteMember: (payload) =>
    apiRequest('/api/v1/businesses/current/invitations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMemberRole: (membershipId, role) =>
    apiRequest(`/api/v1/businesses/current/members/${membershipId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  removeMember: (membershipId) =>
    apiRequest(`/api/v1/businesses/current/members/${membershipId}`, {
      method: 'DELETE',
    }),
  listActivity: () => apiRequest('/api/v1/businesses/current/activity'),
};

export const catalogApi = {
  listCategories: () => apiRequest('/api/v1/catalog/categories'),
  createCategory: (payload) =>
    apiRequest('/api/v1/catalog/categories', { method: 'POST', body: JSON.stringify(payload) }),
  listProducts: () => apiRequest('/api/v1/catalog/products'),
  createProduct: (payload) =>
    apiRequest('/api/v1/catalog/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    apiRequest(`/api/v1/catalog/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id) =>
    apiRequest(`/api/v1/catalog/products/${id}`, { method: 'DELETE' }),
  generateAiCopy: (payload) =>
    apiRequest('/api/v1/catalog/products/ai-copy', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const orderApi = {
  list: () => apiRequest('/api/v1/orders'),
  create: (payload) =>
    apiRequest('/api/v1/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateStatus: (id, payload) =>
    apiRequest(`/api/v1/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const crmApi = {
  listCustomers: () => apiRequest('/api/v1/crm/customers'),
  createCustomer: (payload) =>
    apiRequest('/api/v1/crm/customers', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustomer: (id, payload) =>
    apiRequest(`/api/v1/crm/customers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteCustomer: (id) =>
    apiRequest(`/api/v1/crm/customers/${id}`, { method: 'DELETE' }),
  listLeads: () => apiRequest('/api/v1/crm/leads'),
  createLead: (payload) =>
    apiRequest('/api/v1/crm/leads', { method: 'POST', body: JSON.stringify(payload) }),
  updateLead: (id, payload) =>
    apiRequest(`/api/v1/crm/leads/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  convertLead: (id) =>
    apiRequest(`/api/v1/crm/leads/${id}/convert`, { method: 'POST' }),
  deleteLead: (id) =>
    apiRequest(`/api/v1/crm/leads/${id}`, { method: 'DELETE' }),
};

export const taskApi = {
  list: () => apiRequest('/api/v1/tasks'),
  create: (payload) =>
    apiRequest('/api/v1/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/api/v1/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
};

export const inboxApi = {
  listConversations: () => apiRequest('/api/v1/inbox/conversations'),
  createConversation: (payload) =>
    apiRequest('/api/v1/inbox/conversations', { method: 'POST', body: JSON.stringify(payload) }),
  getMessages: (id) => apiRequest(`/api/v1/inbox/conversations/${id}/messages`),
  sendMessage: (id, payload) =>
    apiRequest(`/api/v1/inbox/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  simulateWhatsApp: (payload) =>
    apiRequest('/api/v1/inbox/simulate-whatsapp', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const analyticsApi = {
  getOverview: () => apiRequest('/api/v1/analytics/overview'),
  exportOrdersCsv: async () => {
    const activeBusinessId = localStorage.getItem(ACTIVE_BUSINESS_STORAGE_KEY);
    const res = await fetch(`${API_BASE_URL}/api/v1/analytics/export/orders.csv`, {
      credentials: 'include',
      headers: activeBusinessId ? { 'x-business-id': activeBusinessId } : {},
    });
    if (!res.ok) throw new Error('Failed to export CSV');
    return res.text();
  },
};

export const notificationApi = {
  list: () => apiRequest('/api/v1/notifications'),
  markRead: (id) => apiRequest(`/api/v1/notifications/${id}/read`, { method: 'PATCH' }),
};

export const integrationApi = {
  list: () => apiRequest('/api/v1/integrations'),
  save: (provider, payload) =>
    apiRequest(`/api/v1/integrations/${provider}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  getOverview: () => apiRequest('/api/v1/admin/overview'),
};
