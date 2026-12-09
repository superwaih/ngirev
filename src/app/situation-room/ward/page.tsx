import SituationRoomDashboard from '@/views/situation-room/DashboardPage';

export const metadata = { title: 'Ward Coordinator — OK Movement Situation Room' };

export default function Page() {
  return <SituationRoomDashboard roleId="ward" />;
}
