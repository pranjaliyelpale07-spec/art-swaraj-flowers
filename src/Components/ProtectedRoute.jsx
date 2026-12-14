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

export function AdminProtectedRoute({ children, requiredBranch = null }) {
  const { adminUser, adminProfile, adminBranch, isAdmin, adminLoading } = useAuth();
  const location = useLocation();

  if (adminLoading) {
    return <FullPageLoader label="Verifying administrator credentials..." />;
  }

  if (!adminUser || !isAdmin) {
    const loginPath =
      requiredBranch === 'goa'
        ? '/admin/goa/login'
        : requiredBranch === 'sangli'
          ? '/admin/sangli/login'
          : '/admin/login';
    return (
      <Navigate
        to={loginPath}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  const assignedBranch = adminProfile?.branch;
  if (!requiredBranch && (assignedBranch === 'sangli' || assignedBranch === 'goa')) {
    return (
      <Navigate
        to={assignedBranch === 'goa' ? '/admin/goa' : '/admin/sangli'}
        replace
      />
    );
  }

  if (
    requiredBranch &&
    assignedBranch &&
    assignedBranch !== 'all' &&
    assignedBranch !== requiredBranch
  ) {
    return (
      <Navigate
        to={assignedBranch === 'goa' ? '/admin/goa' : '/admin/sangli'}
        replace
      />
    );
  }

  if (requiredBranch && (!assignedBranch || assignedBranch === 'all') && adminBranch !== requiredBranch) {
    return (
      <Navigate
        to={requiredBranch === 'goa' ? '/admin/goa/login' : '/admin/sangli/login'}
        replace
      />
    );
  }

  return children;
}
