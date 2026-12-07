import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightCircle,
  Bot,
  Kanban,
  List,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import ConnectMetaModal from '../components/ConnectMetaModal';
import { crmApi, integrationApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

const STAGES = [
  { id: 'new', label: 'New', color: 'border-sky-500/40 bg-sky-500/10 text-sky-300' },
  { id: 'contacted', label: 'Contacted', color: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300' },
  { id: 'qualified', label: 'Qualified', color: 'border-violet-500/40 bg-violet-500/10 text-violet-300' },
  { id: 'proposal', label: 'Proposal', color: 'border-amber-500/40 bg-amber-500/10 text-amber-300' },
  { id: 'won', label: 'Won', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' },
  { id: 'lost', label: 'Lost', color: 'border-rose-500/40 bg-rose-500/10 text-rose-300' },
];

export default function CrmPage() {
  const { activeWorkspace } = useWorkspace();
  const currency = activeWorkspace?.business?.currency || 'INR';

  const [tab, setTab] = useState('leads'); // 'leads' | 'customers'
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list'
  const [search, setSearch] = useState('');

  const [customers, setCustomers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [metaModalOpen, setMetaModalOpen] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('whatsapp');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [cRes, lRes, iRes] = await Promise.all([
        crmApi.listCustomers(),
        crmApi.listLeads(),
        integrationApi.list().catch(() => ({ data: { integrations: [] } })),
      ]);
      setCustomers(cRes.data.customers || []);
      setLeads(lRes.data.leads || []);
      setIntegrations(iRes.data?.integrations || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (activeWorkspace?.business?._id) loadData();
  }, [activeWorkspace?.business?._id, loadData]);

  const waConnected = integrations.some((i) => i.provider === 'whatsapp' && i.isEnabled);
  const metaConnected = integrations.some((i) => i.provider === 'meta' && i.isEnabled);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((l) =>
      [l.name, l.email, l.phone, l.source, l.notes].some((v) =>
        (v || '').toLowerCase().includes(q)
      )
    );
  }, [leads, search]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.email, c.phone, c.segment].some((v) =>
        (v || '').toLowerCase().includes(q)
      )
    );
  }, [customers, search]);

  const pipelineValue = leads
    .filter((l) => l.stage !== 'lost')
    .reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
  const wonCount = leads.filter((l) => l.stage === 'won').length;

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      if (tab === 'leads') {
        await crmApi.createLead({
          name,
          email,
          phone,
          source,
          estimatedValue: Number(estimatedValue || 0),
          notes,
        });
      } else {
        await crmApi.createCustomer({ name, email, phone, notes });
      }
      setName('');
      setEmail('');
      setPhone('');
      setEstimatedValue('');
      setNotes('');
      setShowForm(false);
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

  async function handleConvertLead(id) {
    try {
      await crmApi.convertLead(id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteLead(id) {
    try {
      await crmApi.deleteLead(id);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSegmentChange(id, segment) {
    try {
      await crmApi.updateCustomer(id, { segment });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <DashboardLayout title="Customers & CRM">
      <div className="space-y-6">
        {/* Direct WhatsApp + Meta Connection Banner */}
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/15 p-2.5 text-emerald-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                WhatsApp Chatbot &amp; Meta CRM Sync
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                    waConnected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  WhatsApp: {waConnected ? 'Connected' : 'Not Connected'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                    metaConnected ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Meta Account: {metaConnected ? 'Connected' : 'Not Connected'}
                </span>
                <span className="text-slate-400">
                  Incoming WhatsApp messages auto-create leads here.
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/inbox"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
              Open Chatbox
            </Link>
            <button
              onClick={() => setMetaModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              <Bot className="h-3.5 w-3.5" />
              Connect WhatsApp &amp; Meta
            </button>
          </div>
        </div>

        {/* CRM KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Total Leads</span>
              <Users className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-white">{leads.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Pipeline Value</span>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-white">
              {currency} {pipelineValue}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Deals Won</span>
              <UserCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-white">{wonCount}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Customers</span>
              <Users className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-1.5 text-2xl font-bold text-white">{customers.length}</div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {['leads', 'customers'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg px-4 py-2 text-sm font-medium capitalize cursor-pointer transition ${
                  tab === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {t === 'leads' ? `Lead Pipeline (${leads.length})` : `Customers (${customers.length})`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, email..."
                className="rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-xs text-white w-56 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {tab === 'leads' && (
              <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
                <button
                  onClick={() => setViewMode('kanban')}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    viewMode === 'kanban' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                  }`}
                  title="Kanban Board"
                >
                  <Kanban className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`rounded-md p-1.5 cursor-pointer ${
                    viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                  }`}
                  title="List View"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              onClick={() => setShowForm((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {tab === 'leads' ? 'New Lead' : 'New Customer'}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Quick Create Form */}
        {showForm && (
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tab === 'leads' ? 'Lead full name *' : 'Customer full name *'}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="WhatsApp / Phone"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            {tab === 'leads' && (
              <>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="whatsapp">Source: WhatsApp</option>
                  <option value="instagram">Source: Instagram</option>
                  <option value="facebook">Source: Facebook</option>
                  <option value="website">Source: Website</option>
                  <option value="referral">Source: Referral</option>
                </select>
                <input
                  type="number"
                  min="0"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  placeholder={`Est. Deal Value (${currency})`}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </>
            )}
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes / context"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div className="sm:col-span-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
              >
                Save {tab === 'leads' ? 'Lead' : 'Customer'}
              </button>
            </div>
          </form>
        )}

        {/* Leads View */}
        {tab === 'leads' ? (
          viewMode === 'kanban' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-6">
              {STAGES.map((stage) => {
                const stageLeads = filteredLeads.filter((l) => l.stage === stage.id);
                return (
                  <div
                    key={stage.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/50 p-3 flex flex-col min-h-[320px]"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${stage.color}`}>
                        {stage.label}
                      </span>
                      <span className="text-xs text-slate-400">{stageLeads.length}</span>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {stageLeads.map((l) => (
                        <div
                          key={l._id}
                          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2 hover:border-indigo-500/40 transition"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-medium text-sm text-white leading-snug">{l.name}</div>
                            <button
                              onClick={() => handleDeleteLead(l._id)}
                              className="text-slate-500 hover:text-rose-400 cursor-pointer"
                              title="Delete lead"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="text-[11px] text-slate-400 space-y-0.5">
                            {l.phone && <div>{l.phone}</div>}
                            {l.email && <div className="truncate">{l.email}</div>}
                          </div>

                          <div className="flex items-center justify-between text-[11px]">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 capitalize text-slate-300">
                              {l.source}
                            </span>
                            {l.estimatedValue > 0 && (
                              <span className="font-semibold text-emerald-400">
                                {currency} {l.estimatedValue}
                              </span>
                            )}
                          </div>

                          <div className="pt-1 flex items-center justify-between gap-1.5">
                            <select
                              value={l.stage}
                              onChange={(e) => handleStageChange(l._id, e.target.value)}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] capitalize text-slate-200"
                            >
                              {STAGES.map((s) => (
                                <option key={s.id} value={s.id}>{s.label}</option>
                              ))}
                            </select>

                            {l.stage !== 'won' && (
                              <button
                                onClick={() => handleConvertLead(l._id)}
                                title="Convert to Customer"
                                className="rounded bg-emerald-600/20 p-1 text-emerald-400 hover:bg-emerald-600/30 cursor-pointer shrink-0"
                              >
                                <ArrowRightCircle className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {stageLeads.length === 0 && (
                        <div className="text-center text-xs text-slate-600 py-8">Empty</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 divide-y divide-slate-800">
              {filteredLeads.map((l) => (
                <div key={l._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <div className="font-medium text-white">{l.name}</div>
                    <div className="text-xs text-slate-400">
                      {l.phone || l.email || 'No contact'} · Source:{' '}
                      <span className="capitalize text-indigo-300">{l.source}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={l.stage}
                      onChange={(e) => handleStageChange(l._id, e.target.value)}
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs capitalize"
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                    {l.stage !== 'won' && (
                      <button
                        onClick={() => handleConvertLead(l._id)}
                        className="rounded-lg bg-emerald-600/20 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-600/30 cursor-pointer"
                      >
                        Convert
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {filteredLeads.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">No matching leads.</div>
              )}
            </div>
          )
        ) : (
          /* Customers Directory */
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Segment</th>
                  <th className="px-5 py-3">Orders / Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredCustomers.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-3 font-medium text-white">{c.name}</td>
                    <td className="px-5 py-3 text-xs text-slate-400">
                      {c.email} {c.phone ? `· ${c.phone}` : ''}
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={c.segment || 'new'}
                        onChange={(e) => handleSegmentChange(c._id, e.target.value)}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs capitalize"
                      >
                        <option value="new">New</option>
                        <option value="regular">Regular</option>
                        <option value="vip">VIP</option>
                        <option value="wholesale">Wholesale</option>
                      </select>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-300">
                      {c.totalOrders} orders · {currency} {c.totalSpent}
                    </td>
                  </tr>
                ))}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                      No customers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConnectMetaModal
        isOpen={metaModalOpen}
        onClose={() => setMetaModalOpen(false)}
        onSaved={loadData}
      />
    </DashboardLayout>
  );
}
