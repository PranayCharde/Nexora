import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Plug, Plus, Search, Send, UserPlus, Users } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import ConnectMetaModal from '../components/ConnectMetaModal';
import { crmApi, inboxApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useSocket } from '../context/SocketContext';

const QUICK_REPLIES = [
  'Hi! How can we help you today?',
  'Thanks for your order! We are preparing it for dispatch.',
  'Could you please share your order number (e.g. NX-123456)?',
];

export default function InboxPage() {
  const { activeWorkspace } = useWorkspace();
  const { socket } = useSocket() || {};
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [body, setBody] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [simMsg, setSimMsg] = useState('');
  const [simPhone, setSimPhone] = useState('+919876543210');
  const [metaModalOpen, setMetaModalOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadConversations = useCallback(async () => {
    try {
      const res = await inboxApi.listConversations();
      setConversations(res.data.conversations || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (activeWorkspace?.business?._id) loadConversations();
  }, [activeWorkspace?.business?._id, loadConversations]);

  async function selectConversation(conv) {
    setActiveConv(conv);
    setNotice('');
    try {
      const res = await inboxApi.getMessages(conv._id);
      setMessages(res.data.messages || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (!socket) return;
    const onNewMessage = ({ conversationId, message }) => {
      loadConversations();
      if (activeConv?._id === conversationId) {
        setMessages((prev) =>
          prev.some((m) => m._id === message._id) ? prev : [...prev, message]
        );
      }
    };
    socket.on('message:new', onNewMessage);
    return () => socket.off('message:new', onNewMessage);
  }, [socket, activeConv?._id, loadConversations]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      [c.customerName, c.customerPhone, c.lastMessage].some((v) =>
        (v || '').toLowerCase().includes(q)
      )
    );
  }, [conversations, search]);

  async function handleCreateConv(e) {
    e.preventDefault();
    try {
      const res = await inboxApi.createConversation({
        customerName: newName,
        customerPhone: newPhone,
        channel: 'whatsapp',
      });
      setNewName('');
      setNewPhone('');
      await loadConversations();
      selectConversation(res.data.conversation);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!activeConv || !body.trim()) return;
    try {
      await inboxApi.sendMessage(activeConv._id, { body });
      setBody('');
      await selectConversation(activeConv);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSimulateWhatsApp(e) {
    e.preventDefault();
    if (!simMsg.trim()) return;
    setError('');
    try {
      const res = await inboxApi.simulateWhatsApp({
        customerPhone: simPhone,
        customerName: 'Test WhatsApp Customer',
        messageBody: simMsg,
      });
      setSimMsg('');
      await loadConversations();
      if (res.data?.conversation) {
        await selectConversation(res.data.conversation);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveToCrm() {
    if (!activeConv) return;
    setError('');
    try {
      await crmApi.createLead({
        name: activeConv.customerName,
        phone: activeConv.customerPhone || '',
        source: ['whatsapp', 'instagram', 'facebook'].includes(activeConv.channel)
          ? activeConv.channel
          : 'website',
        notes: `Added from Inbox (${activeConv.channel})`,
      });
      setNotice(`${activeConv.customerName} added to your CRM Lead Pipeline!`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <DashboardLayout title="WhatsApp & Support Inbox">
      {/* Top Action Bar: Connect WhatsApp Chatbot & Meta directly */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="text-xs text-slate-300">
          <span className="font-semibold text-white">WhatsApp &amp; Meta Chatbox</span> — Connect
          your WhatsApp Cloud API &amp; Meta account directly to sync leads with CRM.
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/crm"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Users className="h-3.5 w-3.5 text-indigo-400" />
            Open CRM
          </Link>
          <button
            onClick={() => setMetaModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
          >
            <Plug className="h-3.5 w-3.5" />
            Connect WhatsApp &amp; Meta
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {/* Local WhatsApp Chatbot Tester */}
      <form
        onSubmit={handleSimulateWhatsApp}
        className="mb-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-3.5 flex flex-wrap items-center gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
          <Bot className="h-4 w-4" /> Test Chatbot:
        </div>
        <input
          value={simPhone}
          onChange={(e) => setSimPhone(e.target.value)}
          placeholder="+919876543210"
          className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
        />
        <input
          value={simMsg}
          onChange={(e) => setSimMsg(e.target.value)}
          placeholder='Try: "Where is my order NX-123456?" or "What is the price?"'
          className="flex-1 min-w-[220px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
        />
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
        >
          Simulate Incoming WhatsApp
        </button>
      </form>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 h-[500px]">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col">
          <div className="relative mb-3">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-white"
            />
          </div>

          <form onSubmit={handleCreateConv} className="space-y-2 pb-3 border-b border-slate-800">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New contact name"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            />
            <div className="flex gap-2">
              <input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="WhatsApp phone"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs text-white hover:bg-indigo-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800 mt-2">
            {filteredConversations.map((c) => (
              <button
                key={c._id}
                onClick={() => selectConversation(c)}
                className={`w-full text-left p-3 rounded-lg transition cursor-pointer ${
                  activeConv?._id === c._id ? 'bg-indigo-600/20' : 'hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white truncate">{c.customerName}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-emerald-400">
                    {c.channel}
                  </span>
                </div>
                <div className="text-xs text-slate-400 truncate mt-0.5">
                  {c.lastMessage || c.customerPhone}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col">
          {activeConv ? (
            <>
              <div className="pb-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-white">{activeConv.customerName}</div>
                  <div className="text-xs text-slate-400 uppercase">
                    {activeConv.channel} · {activeConv.customerPhone || 'No phone'}
                  </div>
                </div>
                <button
                  onClick={handleSaveToCrm}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Save to CRM
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {messages.map((m) => (
                  <div
                    key={m._id}
                    className={`max-w-md rounded-xl px-3.5 py-2 text-sm ${
                      m.senderType === 'customer'
                        ? 'bg-slate-800 text-slate-100'
                        : m.senderType === 'system'
                        ? 'ml-auto bg-emerald-700/80 text-white'
                        : 'ml-auto bg-indigo-600 text-white'
                    }`}
                  >
                    {m.senderType === 'system' && (
                      <div className="text-[10px] uppercase tracking-wider text-emerald-200 mb-0.5 flex items-center gap-1">
                        <Bot className="h-3 w-3" /> Chatbot Auto-Reply
                      </div>
                    )}
                    {m.body}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5 pb-2">
                {QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => setBody(qr)}
                    className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-indigo-500 cursor-pointer"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSend} className="pt-2 border-t border-slate-800 flex gap-2">
                <input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Type a reply..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 cursor-pointer"
                >
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
              Select a conversation or use the WhatsApp Chatbot tester above.
            </div>
          )}
        </div>
      </div>

      <ConnectMetaModal
        isOpen={metaModalOpen}
        onClose={() => setMetaModalOpen(false)}
        onSaved={loadConversations}
      />
    </DashboardLayout>
  );
}
