import SituationRoomDashboard from '@/views/situation-room/DashboardPage';

export const metadata = { title: 'Ward Coordinator — ADC Situation Room' };

export default function Page() {
  return <SituationRoomDashboard roleId="ward" partyId="adc" />;
}
