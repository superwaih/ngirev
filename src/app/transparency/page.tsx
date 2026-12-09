import type { Metadata } from 'next';
import TransparencyPage from '@/views/TransparencyPage';

export const metadata: Metadata = {
  title: 'Transparency Ledger — NGelectionpolls',
  description:
    'Every verified crypto donation to NGelectionpolls, published with its blockchain transaction hash for independent audit.',
};

export default function Page() {
  return <TransparencyPage />;
}
