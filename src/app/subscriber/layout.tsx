import SubscriberLayout from '@/components/subscriber/SubscriberLayout';
import FactCheckFab from '@/components/FactCheckFab';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SubscriberLayout>
      {children}
      <FactCheckFab />
    </SubscriberLayout>
  );
}
