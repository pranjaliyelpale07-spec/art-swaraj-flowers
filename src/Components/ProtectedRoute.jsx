import { Navigate, useLocation } from 'react-router-dom';
import { Flower2 } from 'lucide-react';
import { useAuth } from '../Context/AuthContext';

function FullPageLoader({ label = 'Loading ART SWARAJ FLOWERS...' }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91] animate-pulse">
        <Flower2 className="h-7 w-7" />
      </div>
      <p className="text-sm font-medium text-[#6E5B5B]">{label}</p>
    </div>
  );
}

export function CustomerProtectedRoute({ children }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return <FullPageLoader label="Verifying your session..." />;
  }

  if (!user) {
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children;
}

export function AdminProtectedRoute({ children }) {
  const { adminUser, isAdmin, adminLoading } = useAuth();
  const location = useLocation();

  if (adminLoading) {
    return <FullPageLoader label="Verifying administrator credentials..." />;
  }

  if (!adminUser || !isAdmin) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children;
}
