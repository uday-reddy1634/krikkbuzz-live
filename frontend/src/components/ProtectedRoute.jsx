import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import EmptyState from './EmptyState';
import { ShieldAlert } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={ShieldAlert}
          variant="error"
          title="Access Restricted"
          description={`This page requires ${allowedRoles.join(' or ')} permissions. Your account role is currently "${role || 'unknown'}".`}
          actionLabel="Back to Live Match"
          actionTo="/"
        />
      </div>
    );
  }

  return children;
}
