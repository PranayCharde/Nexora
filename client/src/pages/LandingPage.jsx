import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Building2, MessageSquare, ShieldCheck, ShoppingCart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="text-2xl font-bold tracking-tight text-indigo-400">NEXORA</span>
        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Open Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm text-slate-300 hover:text-white px-3 py-2">
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
              >
                Start Free
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 text-center">
        <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          Multi-Tenant MERN Business Operating System
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          Run your entire business from <span className="text-indigo-400">one workspace</span>.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-slate-400 sm:text-lg">
          E-commerce, CRM, staff tasks, real-time customer inbox, analytics, and official
          integrations—built for small businesses, shops, and agencies.
        </p>

        <div className="mt-8 flex justify-center gap-4">
          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition"
          >
            Get Started Free <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-900 transition"
          >
            Sign In
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 text-left sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Building2, title: 'Multi-Tenant Workspaces', desc: 'Strict tenant isolation with role-based permissions for your team.' },
            { icon: ShoppingCart, title: 'Storefront & Orders', desc: 'Manage products, stock, coupons, payments, and order tracking.' },
            { icon: MessageSquare, title: 'Real-Time Inbox', desc: 'Live Socket.IO support inbox with official WhatsApp Cloud API adapter.' },
            { icon: BarChart3, title: 'Live Analytics', desc: 'Track revenue, orders, low stock, and export CSV reports.' },
            { icon: ShieldCheck, title: 'Security First', desc: 'HttpOnly JWT cookies, bcrypt hashing, Zod validation, and rate limiting.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <Icon className="h-6 w-6 text-indigo-400" />
              <h3 className="mt-3 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

