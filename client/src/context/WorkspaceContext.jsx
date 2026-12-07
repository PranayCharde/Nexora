import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ACTIVE_BUSINESS_STORAGE_KEY, businessApi } from '../services/api';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setActiveWorkspace(null);
      localStorage.removeItem(ACTIVE_BUSINESS_STORAGE_KEY);
      return;
    }

    setLoading(true);
    try {
      const res = await businessApi.listMine();
      const list = res.data.workspaces || [];
      setWorkspaces(list);

      const savedId = localStorage.getItem(ACTIVE_BUSINESS_STORAGE_KEY);
      const matched =
        list.find((w) => w.business._id === savedId) || list[0] || null;

      setActiveWorkspace(matched);
      if (matched) {
        localStorage.setItem(ACTIVE_BUSINESS_STORAGE_KEY, matched.business._id);
      } else {
        localStorage.removeItem(ACTIVE_BUSINESS_STORAGE_KEY);
      }
    } catch {
      setWorkspaces([]);
      setActiveWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshWorkspaces();
  }, [refreshWorkspaces]);

  function switchWorkspace(businessId) {
    const target = workspaces.find((w) => w.business._id === businessId);
    if (!target) return;
    localStorage.setItem(ACTIVE_BUSINESS_STORAGE_KEY, target.business._id);
    setActiveWorkspace(target);
  }

  async function createBusiness(payload) {
    const res = await businessApi.create(payload);
    const createdId = res.data.business._id;
    localStorage.setItem(ACTIVE_BUSINESS_STORAGE_KEY, createdId);
    await refreshWorkspaces();
    return res.data.business;
  }

  async function acceptInvitation(token) {
    const res = await businessApi.acceptInvite(token);
    const joinedId = res.data.business._id;
    localStorage.setItem(ACTIVE_BUSINESS_STORAGE_KEY, joinedId);
    await refreshWorkspaces();
    return res.data.business;
  }

  function hasPermission(permission) {
    return activeWorkspace?.permissions?.includes(permission) || false;
  }

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        loading,
        switchWorkspace,
        createBusiness,
        acceptInvitation,
        refreshWorkspaces,
        hasPermission,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside a WorkspaceProvider');
  }
  return ctx;
}

