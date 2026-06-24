import AppSidebar from '@/components/app-sidebar';
import DashboardShell from '@/components/dashboard-shell';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50/50 via-amber-50/30 to-white">
      <AppSidebar />
      <DashboardShell>{children}</DashboardShell>
    </div>
  );
}
