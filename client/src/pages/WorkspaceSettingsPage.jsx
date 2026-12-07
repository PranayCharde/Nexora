import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Activity, Save, Trash2, UserPlus, Users } from 'lucide-react';
import { businessApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function WorkspaceSettingsPage() {
  const { activeWorkspace, refreshWorkspaces, hasPermission } = useWorkspace();
  const business = activeWorkspace?.business;

  const [name, setName] = useState('');
  const [category, setCategory] = useState('retail');
  const [currency, setCurrency] = useState('INR');
  const [description, setDescription] = useState('');

  const [members, setMembers] = useState([]);
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [logs, setLogs] = useState([]);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [devToken, setDevToken] = useState('');

  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    if (!business?._id) return;
    setError('');
    try {
      const [activityRes, membersRes] = await Promise.all([
        businessApi.listActivity(),
        hasPermission('members:read') ? businessApi.listMembers() : Promise.resolve(null),
      ]);
      setLogs(activityRes.data.logs || []);
      if (membersRes) {
        setMembers(membersRes.data.members || []);
        setPendingInvitations(membersRes.data.pendingInvitations || []);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [business?._id, hasPermission]);

  useEffect(() => {
    if (business) {
      setName(business.name || '');
      setCategory(business.category || 'retail');
      setCurrency(business.currency || 'INR');
      setDescription(business.description || '');
      loadWorkspaceData();
    }
  }, [business, loadWorkspaceData]);

  async function handleSaveBusiness(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      await businessApi.updateCurrent({ name, category, currency, description });
      await refreshWorkspaces();
      await loadWorkspaceData();
      setStatusMsg('Business settings saved.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleInvite(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    setDevToken('');
    try {
      const res = await businessApi.inviteMember({ email: inviteEmail, role: inviteRole });
      setInviteEmail('');
      if (res.data.devInviteToken) {
        setDevToken(res.data.devInviteToken);
      }
      setStatusMsg('Invitation created.');
      await loadWorkspaceData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRoleChange(membershipId, newRole) {
    setError('');
    try {
      await businessApi.updateMemberRole(membershipId, newRole);
      await loadWorkspaceData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemoveMember(membershipId) {
    setError('');
    try {
      await businessApi.removeMember(membershipId);
      await loadWorkspaceData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center p-6">
        <Link to="/onboarding" className="text-indigo-400 underline">
          Create or join a workspace first
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-indigo-400 hover:text-indigo-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <span className="text-xs text-slate-400">
            Your Role: <strong className="text-white capitalize">{activeWorkspace.role}</strong>
          </span>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
            <p>{statusMsg}</p>
            {devToken && (
              <p className="mt-1 text-xs text-amber-300 break-all">
                Dev Invite Token: <code className="font-mono">{devToken}</code>
              </p>
            )}
          </div>
        )}

        {/* Business Profile */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h2 className="text-xl font-bold text-white">Workspace Settings</h2>
          <p className="text-sm text-slate-400">
            Slug: <code className="text-indigo-400">{business.slug}</code> · Plan:{' '}
            <span className="uppercase">{business.subscription?.plan || 'free'}</span>
          </p>

          <form onSubmit={handleSaveBusiness} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-300">Business Name</label>
              <input
                type="text"
                required
                disabled={!hasPermission('business:update')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300">Category</label>
              <select
                disabled={!hasPermission('business:update')}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
              >
                <option value="retail">Retail / Shop</option>
                <option value="ecommerce">E-commerce</option>
                <option value="agency">Agency</option>
                <option value="services">Services</option>
                <option value="saas">SaaS</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300">Currency</label>
              <select
                disabled={!hasPermission('business:update')}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:opacity-60"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300">Description</label>
              <input
                type="text"
                disabled={!hasPermission('business:update')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short business bio"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white disabled:opacity-60"
              />
            </div>

            {hasPermission('business:update') && (
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  Save Settings
                </button>
              </div>
            )}
          </form>
        </section>

        {/* Team Members & Invitations */}
        {hasPermission('members:read') && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex items-center gap-2 text-lg font-bold text-white">
              <Users className="h-5 w-5 text-indigo-400" />
              Team Members ({members.length})
            </div>

            {hasPermission('members:invite') && (
              <form onSubmit={handleInvite} className="mt-4 flex flex-wrap gap-3">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@business.com"
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="staff">Staff</option>
                  <option value="support">Support</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  Invite
                </button>
              </form>
            )}

            <div className="mt-5 divide-y divide-slate-800">
              {members.map((m) => (
                <div key={m._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">{m.userId?.name}</p>
                    <p className="text-xs text-slate-400">{m.userId?.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      disabled={!hasPermission('members:manage')}
                      value={m.role}
                      onChange={(e) => handleRoleChange(m._id, e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white capitalize disabled:opacity-60"
                    >
                      <option value="owner">Owner</option>
                      <option value="admin">Admin</option>
                      <option value="manager">Manager</option>
                      <option value="staff">Staff</option>
                      <option value="support">Support</option>
                    </select>
                    {hasPermission('members:manage') && m.role !== 'owner' && (
                      <button
                        onClick={() => handleRemoveMember(m._id)}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        title="Remove member"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {pendingInvitations.length > 0 && (
              <div className="mt-4 border-t border-slate-800 pt-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Pending Invitations
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-300">
                  {pendingInvitations.map((inv) => (
                    <li key={inv._id}>
                      {inv.email} — <span className="capitalize text-indigo-400">{inv.role}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Tenant Activity Log */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex items-center gap-2 text-lg font-bold text-white">
            <Activity className="h-5 w-5 text-emerald-400" />
            Workspace Activity Log
          </div>
          <div className="mt-4 space-y-2 text-xs text-slate-300">
            {logs.map((log) => (
              <div
                key={log._id}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2"
              >
                <span>
                  <strong className="text-white">{log.actorId?.name || 'User'}</strong> ·{' '}
                  <code className="text-indigo-400">{log.action}</code>
                </span>
                <span className="text-slate-500">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

