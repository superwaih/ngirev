import { notFound } from 'next/navigation';
import EyewitnessElectionResultsPage from '@/views/eyewitness/EyewitnessElectionResultsPage';
import IncidentReportsPage from '@/views/eyewitness/IncidentReportsPage';
import MessagesPage from '@/views/eyewitness/MessagesPage';
import NotificationsPage from '@/views/situation-room/NotificationsPage';
import SituationRoomMonitoringPage from '@/views/situation-room/MonitoringPage';
import SupportPage from '@/views/situation-room/SupportPage';
import SettingsPage from '@/views/subscriber/SettingsPage';
import type { SRRoleId } from '@/views/situation-room/roles';

const ROLES = new Set<SRRoleId>(['national', 'state', 'lga', 'ward']);
const SECTIONS = new Set(['monitoring', 'election-results', 'incidents', 'notifications', 'messages', 'support', 'settings']);

export default async function Page({ params }: { params: Promise<{ role: string; section: string }> }) {
  const { role, section } = await params;
  if (!ROLES.has(role as SRRoleId) || !SECTIONS.has(section)) notFound();
  const roleId = role as Exclude<SRRoleId, 'pu-agent'>;

  switch (section) {
    case 'monitoring':
      return <SituationRoomMonitoringPage roleId={roleId} partyId="jdpc" partyName="Catholic Secretariat of Nigeria – JDPC" />;
    case 'election-results':
      return <EyewitnessElectionResultsPage />;
    case 'incidents':
      return <IncidentReportsPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'messages':
      return <MessagesPage />;
    case 'support':
      return <SupportPage />;
    case 'settings':
      return (
        <SettingsPage
          signOutPath="/jdpc-situation-room"
          portalLabel="Catholic Secretariat of Nigeria – JDPC Situation Room"
          guidelinesLabel="Coordinator Guidelines"
          aboutLabel="About CSN–JDPC"
          broadcastDescription="Announcements from the JDPC coordination desk"
        />
      );
    default:
      notFound();
  }
}