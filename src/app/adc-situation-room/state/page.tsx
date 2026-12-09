import SituationRoomDashboard from '@/views/situation-room/DashboardPage';

export const metadata = { title: 'State Coordinator — ADC Situation Room' };

export default function Page() {
  return <SituationRoomDashboard roleId="state" partyId="adc" />;
}
