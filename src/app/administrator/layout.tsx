import AdministratorLayout from '@/components/administrator/AdministratorLayout';

export const metadata = { title: 'Administrator — NGelectionpolls' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdministratorLayout>{children}</AdministratorLayout>;
}
