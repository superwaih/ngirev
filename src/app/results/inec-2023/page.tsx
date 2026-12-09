import Irev2023Page from '@/views/Irev2023Page';
import { createPublicMetadata, buildOgImageUrl } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'INEC IReV 2023 — Polling Unit Drill-Down',
  description: 'Browse 2023 Presidential and Governorship results from INEC IReV: State → LGA → Ward → Polling Unit with EC8A result sheets.',
  path: '/results/inec-2023',
  ogImageUrl: buildOgImageUrl({
    title: 'INEC IReV 2023 — Polling Unit Results',
    description: 'Browse 2023 Presidential and Governorship results from INEC IReV: State → LGA → Ward → Polling Unit with EC8A result sheets.',
    path: '/results/inec-2023',
    eyebrow: 'INEC IReV 2023',
    stat: '36 states + FCT · Presidential & Governorship · EC8A sheets',
    status: 'HISTORICAL DATA',
  }),
});

export default function Page() {
  return <Irev2023Page />;
}
