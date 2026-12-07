import { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Globe, MessageSquare, X } from 'lucide-react';
import { integrationApi } from '../services/api';

/**
 * Reusable modal that lets users directly connect their WhatsApp Business
 * Chatbot & Meta (Facebook/Instagram) account from CRM or Inbox.
 */
export default function ConnectMetaModal({ isOpen, onClose, onSaved }) {
  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [waToken, setWaToken] = useState('');
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);
  const [pageId, setPageId] = useState('');
  const [metaToken, setMetaToken] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStatus('');
    setError('');
    integrationApi
      .list()
      .then((res) => {
        const list = res.data.integrations || [];
        const wa = list.find((i) => i.provider === 'whatsapp');
        const meta = list.find((i) => i.provider === 'meta');
        if (wa) {
          setPhoneNumberId(wa.config?.phoneNumberId || '');
          setAutoReplyEnabled(wa.config?.autoReplyEnabled !== false);
        }
        if (meta) {
          setPageId(meta.config?.pageId || '');
        }
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSaveAll(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setStatus('');
    try {
      await integrationApi.save('whatsapp', {
        isEnabled: Boolean(phoneNumberId),
        config: { phoneNumberId: phoneNumberId.trim(), autoReplyEnabled },
        ...(waToken.trim() ? { secrets: { accessToken: waToken.trim() } } : {}),
      });

      if (pageId.trim() || metaToken.trim()) {
        await integrationApi.save('meta', {
          isEnabled: Boolean(pageId.trim()),
          config: { pageId: pageId.trim() },
          ...(metaToken.trim() ? { secrets: { accessToken: metaToken.trim() } } : {}),
        });
      }

      setWaToken('');
      setMetaToken('');
      setStatus('WhatsApp Chatbot & Meta Account connected to your CRM!');
      if (onSaved) onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">
              Connect WhatsApp Chatbot &amp; Meta to CRM
            </h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-400 leading-relaxed">
          Incoming WhatsApp &amp; Meta messages automatically create leads in your CRM and reply
          using your chatbot. Tokens are stored encrypted/server-side only.
        </p>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
        {status && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{status}</span>
          </div>
        )}

        <form onSubmit={handleSaveAll} className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <MessageSquare className="h-3.5 w-3.5" />
              WhatsApp Business Cloud API
            </div>
            <input
              value={phoneNumberId}
              onChange={(e) => setPhoneNumberId(e.target.value)}
              placeholder="WhatsApp Phone Number ID (from Meta Developers)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="password"
              value={waToken}
              onChange={(e) => setWaToken(e.target.value)}
              placeholder="WhatsApp Access Token (leave blank to keep existing)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoReplyEnabled}
                onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                className="rounded border-slate-700"
              />
              Enable Automated Chatbot Replies &amp; Auto-Sync Leads to CRM
            </label>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              <Globe className="h-3.5 w-3.5" />
              Meta Account (Facebook Page / Instagram)
            </div>
            <input
              value={pageId}
              onChange={(e) => setPageId(e.target.value)}
              placeholder="Facebook Page ID / IG Business ID (optional)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="password"
              value={metaToken}
              onChange={(e) => setMetaToken(e.target.value)}
              placeholder="Meta Graph Page Access Token (optional)"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Connecting...' : 'Save & Connect to CRM'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

