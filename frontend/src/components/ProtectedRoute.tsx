import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const userRole = user?.role?.toLowerCase() as UserRole;
  
  if (allowedRoles && user && !allowedRoles.includes(userRole)) {
    // Redirect to appropriate dashboard based on role
    const redirectPath = getRedirectPath(userRole);
    return <Navigate to={redirectPath} replace />;
  }

  return <Outlet />;
};

const getRedirectPath = (role: UserRole): string => {
  const paths: Record<UserRole, string> = {
    intern: '/employee/dashboard',
    employee: '/employee/dashboard',
    team_lead: '/team-lead/dashboard',
    manager: '/manager/dashboard',
    hr_executive: '/hr-exec/dashboard',
    hr_admin: '/hr/dashboard',
    vp: '/vp/dashboard',
    super_admin: '/admin/dashboard',
  };
  return paths[role] || '/employee/dashboard';
};

export default ProtectedRoute;
