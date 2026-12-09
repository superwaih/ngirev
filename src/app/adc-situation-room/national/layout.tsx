import SituationRoomLayout from '@/components/situation-room/SituationRoomLayout';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SituationRoomLayout roleId="national" partyId="adc">{children}</SituationRoomLayout>;
}
