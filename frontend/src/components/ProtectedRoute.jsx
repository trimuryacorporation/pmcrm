import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ roles, permission, action = 'view' }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (permission && user.role !== 'super_admin') {
    const entry = user.accessPermissions?.[permission];
    if (entry && typeof entry[action] === 'boolean') {
      if (!entry[action]) return <Navigate to="/projects" replace />;
    } else if (roles && !roles.includes(user.role)) {
      return <Navigate to="/projects" replace />;
    }
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/projects" replace />;
  return <Outlet />;
}
