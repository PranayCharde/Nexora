import { useCallback, useEffect, useState } from 'react';
import { Bot, Plus, Send } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { inboxApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useSocket } from '../context/SocketContext';

export default function InboxPage() {
  const { activeWorkspace } = useWorkspace();
  const { socket } = useSocket() || {};
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [simMsg, setSimMsg] = useState('');
  const [simPhone, setSimPhone] = useState('+919876543210');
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

  return (
    <DashboardLayout title="WhatsApp & Support Inbox">
      {error && (
        <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Local WhatsApp Chatbot Tester */}
      <form
        onSubmit={handleSimulateWhatsApp}
        className="mb-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4 flex flex-wrap items-center gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
          <Bot className="h-4 w-4" /> Test WhatsApp Chatbot:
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
          <form onSubmit={handleCreateConv} className="space-y-2 pb-3 border-b border-slate-800">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Customer name"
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
            {conversations.map((c) => (
              <button
                key={c._id}
                onClick={() => selectConversation(c)}
                className={`w-full text-left p-3 rounded-lg transition cursor-pointer ${
                  activeConv?._id === c._id ? 'bg-indigo-600/20' : 'hover:bg-slate-800/50'
                }`}
              >
                <div className="text-sm font-medium text-white">{c.customerName}</div>
                <div className="text-xs text-slate-400 truncate">{c.lastMessage || c.channel}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col">
          {activeConv ? (
            <>
              <div className="pb-3 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-white">{activeConv.customerName}</div>
                  <div className="text-xs text-slate-400 uppercase">
                    {activeConv.channel} · {activeConv.customerPhone}
                  </div>
                </div>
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

              <form onSubmit={handleSend} className="pt-3 border-t border-slate-800 flex gap-2">
                <input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Type a manual agent reply..."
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
    </DashboardLayout>
  );
}
