import { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { adminApi } from '../services/api';

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getOverview()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <DashboardLayout title="Super Admin Panel">
      {error ? (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="text-xs uppercase text-slate-400">Total Users</div>
              <div className="mt-2 text-2xl font-bold text-white">{data?.stats?.totalUsers ?? 0}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="text-xs uppercase text-slate-400">Total Businesses</div>
              <div className="mt-2 text-2xl font-bold text-white">{data?.stats?.totalBusinesses ?? 0}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="text-xs uppercase text-slate-400">Platform Orders</div>
              <div className="mt-2 text-2xl font-bold text-white">{data?.stats?.totalOrders ?? 0}</div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

