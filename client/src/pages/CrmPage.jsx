import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { crmApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function CrmPage() {
  const { activeWorkspace } = useWorkspace();
  const [tab, setTab] = useState('leads');
  const [customers, setCustomers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [cRes, lRes] = await Promise.all([crmApi.listCustomers(), crmApi.listLeads()]);
      setCustomers(cRes.data.customers || []);
      setLeads(lRes.data.leads || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (activeWorkspace?.business?._id) loadData();
  }, [activeWorkspace?.business?._id, loadData]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      if (tab === 'leads') {
        await crmApi.createLead({ name, email, phone, estimatedValue: Number(estimatedValue || 0) });
      } else {
        await crmApi.createCustomer({ name, email, phone });
      }
      setName('');
      setEmail('');
      setPhone('');
      setEstimatedValue('');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStageChange(id, stage) {
    try {
      await crmApi.updateLead(id, { stage });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <DashboardLayout title="Customers & CRM">
      <div className="space-y-6">
        <div className="flex gap-2">
          {['leads', 'customers'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-2 text-sm font-medium capitalize cursor-pointer ${
                tab === t ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-wrap gap-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={tab === 'leads' ? 'Lead name' : 'Customer name'}
            className="flex-1 min-w-[160px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="flex-1 min-w-[160px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          {tab === 'leads' && (
            <input
              type="number"
              min="0"
              value={estimatedValue}
              onChange={(e) => setEstimatedValue(e.target.value)}
              placeholder="Est. Value"
              className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        {tab === 'leads' ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 divide-y divide-slate-800">
            {leads.map((l) => (
              <div key={l._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="font-medium text-white">{l.name}</div>
                  <div className="text-xs text-slate-400">{l.email || l.phone || 'No contact'}</div>
                </div>
                <select
                  value={l.stage}
                  onChange={(e) => handleStageChange(l._id, e.target.value)}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs capitalize"
                >
                  {['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}
            {leads.length === 0 && <div className="p-6 text-center text-sm text-slate-500">No leads yet.</div>}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 divide-y divide-slate-800">
            {customers.map((c) => (
              <div key={c._id} className="flex items-center justify-between p-4">
                <div>
                  <div className="font-medium text-white">{c.name}</div>
                  <div className="text-xs text-slate-400">{c.email} · {c.phone}</div>
                </div>
                <div className="text-xs text-slate-300">
                  Orders: <strong>{c.totalOrders}</strong> · Spent: <strong>{c.totalSpent}</strong>
                </div>
              </div>
            ))}
            {customers.length === 0 && <div className="p-6 text-center text-sm text-slate-500">No customers yet.</div>}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

