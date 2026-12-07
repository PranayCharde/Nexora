import { useCallback, useEffect, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { catalogApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function ProductsPage() {
  const { activeWorkspace } = useWorkspace();
  const [products, setProducts] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await catalogApi.listProducts();
      setProducts(res.data.products || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (activeWorkspace?.business?._id) loadProducts();
  }, [activeWorkspace?.business?._id, loadProducts]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await catalogApi.createProduct({ name, price: Number(price), stock: Number(stock), description });
      setName('');
      setPrice('');
      setStock('10');
      setDescription('');
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleGenerateCopy() {
    if (!name) return setError('Enter a product name first.');
    setAiLoading(true);
    setError('');
    try {
      const res = await catalogApi.generateAiCopy({ name, price: Number(price || 0) });
      setDescription(res.data.text);
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleDelete(id) {
    try {
      await catalogApi.deleteProduct(id);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  const currency = activeWorkspace?.business?.currency || 'INR';

  return (
    <DashboardLayout title="Products & Inventory">
      <div className="space-y-6">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-white">Add Product</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product name"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={`Price (${currency})`}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Stock"
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Product description"
              className="flex-1 min-w-[220px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <button
              type="button"
              onClick={handleGenerateCopy}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiLoading ? 'Generating...' : 'AI Description'}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {products.map((p) => (
                <tr key={p._id}>
                  <td className="px-5 py-3">
                    <div className="font-medium text-white">{p.name}</div>
                    <div className="text-xs text-slate-400">{p.description}</div>
                  </td>
                  <td className="px-5 py-3">{currency} {p.price}</td>
                  <td className="px-5 py-3">
                    <span className={p.stock <= 5 ? 'text-amber-400 font-medium' : 'text-emerald-400'}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => handleDelete(p._id)}
                      className="rounded p-1.5 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                    No products yet. Add your first product above.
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

