import EyewitnessLayout from '@/components/eyewitness/EyewitnessLayout';
import FactCheckFab from '@/components/FactCheckFab';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <EyewitnessLayout>
      {children}
      <FactCheckFab />
    </EyewitnessLayout>
  );
}
