import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plug,
  Plus,
  Settings,
  Shield,
  ShoppingCart,
  Sun,
  Moon,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useSocket } from '../context/SocketContext';
import { notificationApi } from '../services/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/crm', label: 'Customers & CRM', icon: Users },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/inbox', label: 'WhatsApp & Inbox', icon: MessageSquare },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/integrations', label: 'Integrations', icon: Plug },
  { to: '/workspace/settings', label: 'Workspace Settings', icon: Settings },
];

export default function DashboardLayout({ title, children }) {
  const { user, logout } = useAuth();
  const { workspaces, activeWorkspace, loading, switchWorkspace } = useWorkspace();
  const { socket, connected } = useSocket() || {};
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!activeWorkspace?.business?._id) return;
    notificationApi
      .list()
      .then((res) => {
        const unread = (res.data.notifications || []).filter((n) => !n.isRead).length;
        setUnreadCount(unread);
      })
      .catch(() => {});
  }, [activeWorkspace?.business?._id]);

  useEffect(() => {
    if (!socket) return;
    const onNewNotif = () => setUnreadCount((c) => c + 1);
    socket.on('notification:new', onNewNotif);
    return () => socket.off('notification:new', onNewNotif);
  }, [socket]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Loading workspace...
      </div>
    );
  }

  if (!loading && workspaces.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const bgClass = darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const cardBg = darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';

  return (
    <div className={`min-h-screen flex ${bgClass}`}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r transition-transform lg:static lg:translate-x-0 ${cardBg} ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-inherit">
          <Link to="/dashboard" className="text-xl font-bold tracking-tight text-indigo-500">
            NEXORA
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Workspace Switcher */}
        <div className="p-4 border-b border-inherit">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
            <span>Workspace</span>
            <Link to="/onboarding" className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-0.5">
              <Plus className="h-3 w-3" /> New
            </Link>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-700/60 bg-slate-950/40 px-2.5 py-2">
            <Building2 className="h-4 w-4 text-indigo-400 shrink-0" />
            <select
              value={activeWorkspace?.business?._id || ''}
              onChange={(e) => switchWorkspace(e.target.value)}
              className="w-full bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
            >
              {workspaces.map((w) => (
                <option key={w.business._id} value={w.business._id} className="bg-slate-900 text-white">
                  {w.business.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}

          {user?.platformRole === 'super_admin' && (
            <Link
              to="/admin"
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                location.pathname === '/admin'
                  ? 'bg-amber-600 text-white'
                  : 'text-amber-400 hover:bg-slate-800/60'
              }`}
            >
              <Shield className="h-4 w-4" />
              Super Admin
            </Link>
          )}
        </nav>

        {/* Bottom User Bar */}
        <div className="p-3 border-t border-inherit space-y-1">
          <Link
            to="/profile"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-800/60 hover:text-white"
          >
            <User className="h-4 w-4" />
            <span className="truncate">{user?.name}</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className={`flex items-center justify-between px-6 py-3.5 border-b ${cardBg}`}>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold">{title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                connected
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connected ? 'bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              {connected ? 'Live' : 'Connecting'}
            </span>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800/60 cursor-pointer"
              title="Toggle theme"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative p-2 text-slate-400" title="Notifications">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-indigo-600 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

