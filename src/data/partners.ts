export interface Partner {
  id: string;
  name: string;
  category: string;
  initials: string;
  color: string;
}

export const PARTNERS: Partner[] = [
  { id: 'yiaga',         name: 'YIAGA Africa',        category: 'Election Watchdog',        initials: 'YA',  color: '#16a34a' },
  { id: 'smart-ballot',  name: 'Smart Ballot',        category: 'Citizen Mobilisation',     initials: 'SB',  color: '#2563eb' },
  { id: 'parallel-fact', name: 'Parallel Fact',       category: 'Investigative Media',      initials: 'PF',  color: '#b91c1c' },
];

export function getPartner(id?: string | null): Partner | undefined {
  if (!id) return undefined;
  return PARTNERS.find(p => p.id === id);
}
