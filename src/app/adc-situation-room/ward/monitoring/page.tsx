import SituationRoomMonitoringPage from '@/views/situation-room/MonitoringPage';

export const metadata = { title: 'Election Monitoring — Ward Coordinator — ADC Situation Room' };

export default function Page() {
  return <SituationRoomMonitoringPage roleId="ward" partyName="African Democratic Congress" />;
}
