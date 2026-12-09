import type { Metadata } from 'next';
import StorePage from '@/views/StorePage';

export const metadata: Metadata = {
  title: 'Store',
  description:
    "Official NGelectionpolls merchandise — every purchase funds citizen election monitoring across Nigeria.",
};

export default function Page() {
  return <StorePage />;
}
