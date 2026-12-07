import { useEffect, useState } from 'react';
import { Download, DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import { analyticsApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function DashboardHomePage() {
  const { activeWorkspace } = useWorkspace();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeWorkspace?.business?._id) return;
    analyticsApi
      .getOverview()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, [activeWorkspace?.business?._id]);

  async function handleExportCsv() {
    try {
      const csv = await analyticsApi.exportOrdersCsv();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nexora-orders.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  const currency = activeWorkspace?.business?.currency || 'INR';
  const kpis = data?.kpis || {};

  return (
    <DashboardLayout title="Dashboard Overview">
      <div className="space-y-6">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Revenue', value: `${currency} ${kpis.totalRevenue ?? 0}`, icon: DollarSign },
            { label: 'Total Orders', value: kpis.totalOrders ?? 0, icon: ShoppingCart },
            { label: 'Products', value: kpis.productCount ?? 0, icon: Package },
            { label: 'Customers', value: kpis.customerCount ?? 0, icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center justify-between text-xs font-medium uppercase text-slate-400">
                <span>{label}</span>
                <Icon className="h-4 w-4 text-indigo-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-white">{value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Revenue Trend</h2>
              <p className="text-xs text-slate-400">Daily order revenue for this workspace</p>
            </div>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Orders CSV
            </button>
          </div>

          <div className="h-64 w-full">
            {data?.chartData?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#6366f1"
                    fill="#6366f1"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Create your first order in the Orders tab to see live revenue charts.
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
