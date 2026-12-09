import SituationRoomLayout from '@/components/situation-room/SituationRoomLayout';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SituationRoomLayout roleId="pu-agent" partyId="adc">{children}</SituationRoomLayout>;
}
