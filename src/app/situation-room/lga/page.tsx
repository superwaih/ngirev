import SituationRoomDashboard from '@/views/situation-room/DashboardPage';

export const metadata = { title: 'LGA Coordinator — OK Movement Situation Room' };

export default function Page() {
  return <SituationRoomDashboard roleId="lga" />;
}
