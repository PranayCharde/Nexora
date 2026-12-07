import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { integrationApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

const PROVIDERS = [
  {
    id: 'whatsapp',
    name: 'WhatsApp Cloud API & Chatbot (Meta)',
    note: 'Requires Meta Business verification & approved templates for production.',
    fieldLabel: 'Phone Number ID',
    fieldKey: 'phoneNumberId',
    hasSecret: true,
    secretLabel: 'Meta Access Token (stored server-side only)',
    secretKey: 'accessToken',
    hasAutoReply: true,
  },
  {
    id: 'meta',
    name: 'Facebook & Instagram (Meta Graph)',
    note: 'Requires Professional IG/FB Page & Meta App Review for public permissions.',
    fieldLabel: 'Page ID',
    fieldKey: 'pageId',
  },
  {
    id: 'razorpay',
    name: 'Razorpay Payments',
    note: 'Free in Test Mode; live payments require KYC & transaction fees.',
    fieldLabel: 'Key ID',
    fieldKey: 'keyId',
  },
  {
    id: 'stripe',
    name: 'Stripe Payments',
    note: 'Free in Test Mode; live payments require account activation.',
    fieldLabel: 'Publishable Key',
    fieldKey: 'publishableKey',
  },
];

export default function IntegrationsPage() {
  const { activeWorkspace } = useWorkspace();
  const [saved, setSaved] = useState({});
  const [inputs, setInputs] = useState({});
  const [secrets, setSecrets] = useState({});
  const [autoReply, setAutoReply] = useState(true);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await integrationApi.list();
    const map = {};
    for (const item of res.data.integrations || []) {
      map[item.provider] = item;
    }
    setSaved(map);
    if (map.whatsapp?.config?.autoReplyEnabled !== undefined) {
      setAutoReply(map.whatsapp.config.autoReplyEnabled);
    }
  }, []);

  useEffect(() => {
    if (activeWorkspace?.business?._id) load().catch(() => {});
  }, [activeWorkspace?.business?._id, load]);

  async function handleSave(p) {
    setMsg('');
    const config = {
      [p.fieldKey]: inputs[p.id] ?? saved[p.id]?.config?.[p.fieldKey] ?? '',
      ...(p.hasAutoReply ? { autoReplyEnabled: autoReply } : {}),
    };

    const payload = {
      isEnabled: true,
      config,
      ...(p.hasSecret && secrets[p.id] ? { secrets: { [p.secretKey]: secrets[p.id] } } : {}),
    };

    await integrationApi.save(p.id, payload);
    setSecrets((prev) => ({ ...prev, [p.id]: '' }));
    setMsg(`${p.name} configuration saved.`);
    await load();
  }

  return (
    <DashboardLayout title="Integrations">
      {msg && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PROVIDERS.map((p) => {
          const isEnabled = saved[p.id]?.isEnabled;
          return (
            <div key={p.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-white">{p.name}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs ${
                    isEnabled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isEnabled ? 'Configured' : 'Not Connected'}
                </span>
              </div>
              <p className="text-xs text-slate-400">{p.note}</p>

              <input
                value={inputs[p.id] ?? saved[p.id]?.config?.[p.fieldKey] ?? ''}
                onChange={(e) => setInputs({ ...inputs, [p.id]: e.target.value })}
                placeholder={p.fieldLabel}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
              />

              {p.hasSecret && (
                <input
                  type="password"
                  value={secrets[p.id] || ''}
                  onChange={(e) => setSecrets({ ...secrets, [p.id]: e.target.value })}
                  placeholder={p.secretLabel}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
                />
              )}

              {p.hasAutoReply && (
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoReply}
                    onChange={(e) => setAutoReply(e.target.checked)}
                    className="rounded border-slate-700"
                  />
                  Enable Automated WhatsApp Chatbot Replies
                </label>
              )}

              <button
                onClick={() => handleSave(p)}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
              >
                Save Configuration
              </button>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
