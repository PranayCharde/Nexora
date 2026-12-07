import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  CheckSquare,
  Layers,
  MessageSquare,
  Plug,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MODULES = [
  {
    icon: Building2,
    title: 'Multi-Tenant Workspaces',
    desc: 'Create isolated business workspaces, invite staff, and control access with role-based permissions.',
  },
  {
    icon: ShoppingCart,
    title: 'Products, Stock & Orders',
    desc: 'Manage catalogs, deduct inventory automatically on checkout, and track order statuses end to end.',
  },
  {
    icon: Users,
    title: 'CRM & Lead Pipeline',
    desc: 'Track customer purchase history and move leads from new inquiry to won deal.',
  },
  {
    icon: MessageSquare,
    title: 'WhatsApp & Live Inbox',
    desc: 'Real-time Socket.IO support inbox with official Meta WhatsApp Cloud API & auto-reply chatbot.',
  },
  {
    icon: CheckSquare,
    title: 'Employee Tasks',
    desc: 'Assign work across your team with live task status updates across every connected screen.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & CSV Reports',
    desc: 'Monitor daily revenue trends, order volume, low-stock alerts, and export orders to CSV.',
  },
  {
    icon: Plug,
    title: 'Official Integrations',
    desc: 'Ready adapters for Meta WhatsApp, Facebook/Instagram Graph, Razorpay, Stripe, and SMTP email.',
  },
  {
    icon: Bot,
    title: 'AI Copy & Query Triage',
    desc: 'Generate product descriptions and classify customer queries—with a ₹0 built-in fallback.',
  },
  {
    icon: ShieldCheck,
    title: 'Security Built In',
    desc: 'HttpOnly JWT cookies, bcrypt password hashing, Zod validation, rate limiting, and tenant isolation.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create your Business Workspace',
    desc: 'Sign up in seconds, name your business, choose your currency, and invite your team with role-based permissions.',
  },
  {
    step: '02',
    title: 'Add Products, CRM & Channels',
    desc: 'Populate your catalog, import or add leads, and optionally connect your Meta WhatsApp Cloud API number.',
  },
  {
    step: '03',
    title: 'Operate & Track in Real Time',
    desc: 'Process orders, answer customers via the live inbox & chatbot, and watch revenue charts update instantly.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500/30">
      {/* Scroll-Driven Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-900">
        <div className="scroll-progress-bar h-full w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400" />
      </div>

      {/* Sticky Header */}
      <header className="sticky top-1 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-white">
            <Layers className="h-5 w-5 text-indigo-400" />
            <span>NEXORA</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <a href="#modules" className="hover:text-white transition">Modules</a>
            <a href="#workflow" className="hover:text-white transition">How It Works</a>
            <a href="#pricing" className="hover:text-white transition">Free Tier</a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition"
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
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition"
                >
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-16 text-center">
        <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          Multi-Tenant MERN Business Operating System
        </span>
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          Run your entire business from{' '}
          <span className="bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
            one workspace
          </span>
          .
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-slate-400 sm:text-lg">
          E-commerce, CRM, staff tasks, real-time customer inbox, WhatsApp chatbot, and live
          analytics—built for shops, agencies, and growing teams.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/25"
          >
            Get Started Free <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#modules"
            className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-900 transition"
          >
            Explore Modules
          </a>
        </div>

        {/* Scroll-Driven Hero Preview Card */}
        <div className="scroll-hero-card mt-14 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-left shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-500/80" />
              <span className="h-3 w-3 rounded-full bg-amber-500/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
              <span className="ml-3 text-xs text-slate-400 font-mono">nexora.app/dashboard</span>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-400">
              Live Socket.IO Sync
            </span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Workspace Isolation', value: 'Tenant-Scoped' },
              { label: 'Authentication', value: 'HttpOnly JWT' },
              { label: 'WhatsApp Bot', value: 'Order Lookup' },
              { label: 'Initial Budget', value: '₹0 Ready' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="text-xs text-slate-400">{item.label}</div>
                <div className="mt-1 text-sm font-semibold text-white">{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules Grid (Scroll-Revealed Cards) */}
      <section id="modules" className="mx-auto max-w-6xl px-6 py-20">
        <div className="scroll-reveal text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold text-white">Everything your operations need</h2>
          <p className="mt-3 text-sm text-slate-400">
            Scroll down to explore each module built into Nexora.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="scroll-reveal rounded-2xl border border-slate-800 bg-slate-900/60 p-6 hover:border-indigo-500/40 transition"
            >
              <div className="inline-flex rounded-xl bg-indigo-500/10 p-2.5 text-indigo-400">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="workflow" className="border-y border-slate-800/80 bg-slate-900/30 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="scroll-reveal text-center">
            <h2 className="text-3xl font-bold text-white">From signup to live operations</h2>
            <p className="mt-2 text-sm text-slate-400">Three steps to launch a business workspace.</p>
          </div>

          <div className="mt-12 space-y-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="scroll-reveal flex flex-col sm:flex-row sm:items-center gap-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-6"
              >
                <span className="text-3xl font-extrabold text-indigo-400 font-mono">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Free-Tier Transparency Section */}
      <section id="pricing" className="mx-auto max-w-4xl px-6 py-20">
        <div className="scroll-reveal rounded-3xl border border-indigo-500/30 bg-gradient-to-b from-indigo-950/40 to-slate-900/60 p-8 sm:p-10 text-center">
          <h2 className="text-3xl font-bold text-white">Start free. Scale when ready.</h2>
          <p className="mt-3 text-sm text-slate-300 max-w-xl mx-auto">
            Nexora runs with zero mandatory paid APIs. Optional external services (Meta WhatsApp
            production messaging, live Razorpay/Stripe, or OpenAI) plug in whenever your business needs them.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs text-slate-300">
            {[
              'Free-tier MongoDB Atlas & Render/Vercel ready',
              'Built-in AI & Email dev fallbacks',
              'Strict tenant data isolation',
            ].map((point) => (
              <span key={point} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {point}
              </span>
            ))}
          </div>

          <div className="mt-8">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition"
            >
              {user ? 'Go to Your Workspace' : 'Create Free Workspace'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        Nexora SaaS Platform · Built with React, Vite, Tailwind CSS, Express, MongoDB &amp; Socket.IO
      </footer>
    </div>
  );
}
