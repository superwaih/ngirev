import SituationRoomDashboard from '@/views/situation-room/DashboardPage';

export const metadata = { title: 'State Coordinator — OK Movement Situation Room' };

export default function Page() {
  return <SituationRoomDashboard roleId="state" />;
}
