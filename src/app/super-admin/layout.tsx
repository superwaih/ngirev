import SuperAdminLayout from '@/components/super-admin/SuperAdminLayout';
import FactCheckFab from '@/components/FactCheckFab';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SuperAdminLayout>
      {children}
      <FactCheckFab />
    </SuperAdminLayout>
  );
}
