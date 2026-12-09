import { notFound } from 'next/navigation';
import NationalDashboardPage from '@/views/situation-room/NationalDashboardPage';
import SituationRoomDashboard from '@/views/situation-room/DashboardPage';
import type { SRRoleId } from '@/views/situation-room/roles';

const ROLES = new Set<SRRoleId>(['national', 'state', 'lga', 'ward']);

export default async function Page({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!ROLES.has(role as SRRoleId)) notFound();
  return role === 'national'
    ? <NationalDashboardPage partyId="jdpc" />
    : <SituationRoomDashboard roleId={role as Exclude<SRRoleId, 'national' | 'pu-agent'>} partyId="jdpc" />;
}