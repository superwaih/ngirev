import SituationRoomMonitoringPage from '@/views/situation-room/MonitoringPage';

export const metadata = { title: 'Election Monitoring — State Coordinator — ADC Situation Room' };

export default function Page() {
  return <SituationRoomMonitoringPage roleId="state" partyName="African Democratic Congress" />;
}
