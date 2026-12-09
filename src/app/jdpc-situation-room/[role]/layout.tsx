import { notFound } from 'next/navigation';
import SituationRoomLayout from '@/components/situation-room/SituationRoomLayout';
import type { SRRoleId } from '@/views/situation-room/roles';

const ROLES = new Set<SRRoleId>(['national', 'state', 'lga', 'ward']);

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (!ROLES.has(role as SRRoleId)) notFound();
  return <SituationRoomLayout roleId={role as SRRoleId} partyId="jdpc">{children}</SituationRoomLayout>;
}