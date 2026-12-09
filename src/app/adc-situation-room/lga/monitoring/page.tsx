import SituationRoomMonitoringPage from '@/views/situation-room/MonitoringPage';

export const metadata = { title: 'Election Monitoring — LGA Coordinator — ADC Situation Room' };

export default function Page() {
  return <SituationRoomMonitoringPage roleId="lga" partyName="African Democratic Congress" />;
}
