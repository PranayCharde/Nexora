import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import { analyticsApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function AnalyticsPage() {
  const { activeWorkspace } = useWorkspace();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!activeWorkspace?.business?._id) return;
    analyticsApi.getOverview().then((res) => setData(res.data)).catch(() => {});
  }, [activeWorkspace?.business?._id]);

  return (
    <DashboardLayout title="Analytics & Reports">
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h2 className="text-base font-semibold text-white mb-4">Orders Volume by Day</h2>
          <div className="h-64 w-full">
            {data?.chartData?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                  <Bar dataKey="orders" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No order data available yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h2 className="text-base font-semibold text-white mb-3">Low Stock Alerts</h2>
          {data?.lowStockProducts?.length > 0 ? (
            <ul className="space-y-2 text-sm">
              {data.lowStockProducts.map((p) => (
                <li key={p._id} className="flex justify-between text-amber-300">
                  <span>{p.name}</span>
                  <span>Stock: {p.stock} (Threshold: {p.lowStockThreshold})</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">All products are well stocked.</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

