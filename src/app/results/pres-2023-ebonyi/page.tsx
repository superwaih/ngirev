import type { Metadata } from 'next';
import Pres2023EkitiPage from '@/views/Pres2023EkitiPage';
import { EBONYI_PRES_2023 } from '@/data/ebonyiPres2023';

export const metadata: Metadata = {
  title: '2023 Presidential — Ebonyi State Collation | NGelectionpolls',
  description:
    'Full polling-unit-level collation of the 2023 Presidential election in Ebonyi State, read from INEC IReV Form EC8A result sheets and rolled up PU to Ward to LGA to State.',
};

export default function Page() {
  return <Pres2023EkitiPage data={EBONYI_PRES_2023} stateName="Ebonyi" />;
}
