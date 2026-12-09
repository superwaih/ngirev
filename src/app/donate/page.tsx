import type { Metadata } from 'next';
import DonatePlatformPage from '@/views/DonatePlatformPage';

export const metadata: Metadata = {
  title: 'Donate to the platform — NGelectionpolls',
  description:
    'Support independent election monitoring in Nigeria. Adopt eyewitness reporters or donate to the platform — once or monthly, no sign-up required.',
};

export default function Page() {
  return <DonatePlatformPage />;
}
