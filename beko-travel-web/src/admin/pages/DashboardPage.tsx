import { primaryRole } from "@admin/constants/navigation";
import { useAuth } from "@admin/features/auth/useAuth";
import { AdminDashboard } from "@admin/features/dashboard/AdminDashboard";
import { ManagerDashboard } from "@admin/features/dashboard/ManagerDashboard";
import { UserDashboard } from "@admin/features/dashboard/UserDashboard";

export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;
  switch (primaryRole(user.roles)) {
    case "ADMIN":
      return <AdminDashboard />;
    case "STORE_MANAGER":
      return <ManagerDashboard />;
    default:
      return <UserDashboard />;
  }
}
