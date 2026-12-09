import SituationRoomMonitoringPage from '@/views/situation-room/MonitoringPage';

export const metadata = { title: 'Election Monitoring — National Coordinator — ADC Situation Room' };

export default function Page() {
  return <SituationRoomMonitoringPage roleId="national" partyName="African Democratic Congress" />;
}
