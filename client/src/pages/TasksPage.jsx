import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { taskApi } from '../services/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useSocket } from '../context/SocketContext';

export default function TasksPage() {
  const { activeWorkspace } = useWorkspace();
  const { socket } = useSocket() || {};
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    try {
      const res = await taskApi.list();
      setTasks(res.data.tasks || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (activeWorkspace?.business?._id) loadTasks();
  }, [activeWorkspace?.business?._id, loadTasks]);

  useEffect(() => {
    if (!socket) return;
    socket.on('task:updated', loadTasks);
    return () => socket.off('task:updated', loadTasks);
  }, [socket, loadTasks]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await taskApi.create({ title, priority });
      setTitle('');
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatusChange(id, status) {
    try {
      await taskApi.update(id, { status });
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <DashboardLayout title="Employee Tasks">
      <div className="space-y-6">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex flex-wrap gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title (e.g. Pack Order #1024)"
            className="flex-1 min-w-[220px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Task
          </button>
        </form>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 divide-y divide-slate-800">
          {tasks.map((t) => (
            <div key={t._id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <div className="font-medium text-white">{t.title}</div>
                <div className="text-xs text-slate-400 capitalize">Priority: {t.priority}</div>
              </div>
              <select
                value={t.status}
                onChange={(e) => handleStatusChange(t._id, e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          ))}
          {tasks.length === 0 && <div className="p-6 text-center text-sm text-slate-500">No tasks yet.</div>}
        </div>
      </div>
    </DashboardLayout>
  );
}

