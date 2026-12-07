import { primaryRole } from '@/constants/navigation';
import { useAuth } from '@/features/auth/useAuth';
import { AdminDashboard } from '@/features/dashboard/AdminDashboard';
import { ManagerDashboard } from '@/features/dashboard/ManagerDashboard';
import { UserDashboard } from '@/features/dashboard/UserDashboard';

export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;
  switch (primaryRole(user.roles)) {
    case 'ADMIN':
      return <AdminDashboard />;
    case 'STORE_MANAGER':
      return <ManagerDashboard />;
    default:
      return <UserDashboard />;
  }
}
