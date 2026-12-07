import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.platformRole)) {
    return (
      <div className="min-h-screen bg-slate-950 text-rose-300 flex items-center justify-center p-6">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 max-w-md text-center">
          <h2 className="text-lg font-semibold text-white">Access Denied</h2>
          <p className="mt-2 text-sm">You do not have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return children;
}

