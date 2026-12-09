import type { Metadata } from 'next';
import Pres2023EkitiPage from '@/views/Pres2023EkitiPage';
import { CROSS_RIVER_PRES_2023 } from '@/data/crossRiverPres2023';

export const metadata: Metadata = {
  title: '2023 Presidential — Cross River State Collation | NGelectionpolls',
  description:
    'Full polling-unit-level collation of the 2023 Presidential election in Cross River State, read from INEC IReV Form EC8A result sheets and rolled up PU to Ward to LGA to State.',
};

export default function Page() {
  return <Pres2023EkitiPage data={CROSS_RIVER_PRES_2023} stateName="Cross River" />;
}
