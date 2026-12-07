import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { catalogApi, orderApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function OrdersPage() {
  const { activeWorkspace } = useWorkspace();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [oRes, pRes] = await Promise.all([orderApi.list(), catalogApi.listProducts()]);
      setOrders(oRes.data.orders || []);
      const prods = pRes.data.products || [];
      setProducts(prods);
      if (prods[0] && !selectedProductId) setSelectedProductId(prods[0]._id);
    } catch (err) {
      setError(err.message);
    }
  }, [selectedProductId]);

  useEffect(() => {
    if (activeWorkspace?.business?._id) loadData();
  }, [activeWorkspace?.business?._id, loadData]);

  async function handleCreateOrder(e) {
    e.preventDefault();
    setError('');
    try {
      await orderApi.create({
        customerName,
        customerEmail,
        paymentMethod,
        items: [{ productId: selectedProductId, quantity: Number(quantity) }],
      });
      setCustomerName('');
      setCustomerEmail('');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusChange(orderId, status) {
    try {
      await orderApi.updateStatus(orderId, { status });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const currency = activeWorkspace?.business?.currency || 'INR';

  return (
    <DashboardLayout title="Orders & Checkout">
      <div className="space-y-6">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreateOrder}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-white">Create Order</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="Customer email"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              required
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({currency} {p.price})
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="cod">Cash on Delivery</option>
              <option value="razorpay">Razorpay</option>
              <option value="stripe">Stripe</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={products.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Place Order
          </button>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {orders.map((o) => (
                <tr key={o._id}>
                  <td className="px-5 py-3 font-mono text-indigo-300">{o.orderNumber}</td>
                  <td className="px-5 py-3">{o.customerSnapshot?.name}</td>
                  <td className="px-5 py-3">{currency} {o.total}</td>
                  <td className="px-5 py-3 uppercase text-xs">{o.paymentMethod}</td>
                  <td className="px-5 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o._id, e.target.value)}
                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs capitalize"
                    >
                      {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

