import { PU_RESULTS } from './superAdminMock';

/* ─── Administrator identity (reviewer tier) ─────────────────────────────── */
export const CURRENT_ADMINISTRATOR = {
  name: 'Amina Bello',
  firstName: 'Amina',
  lastName: 'Bello',
  initials: 'AB',
  roleId: 'ADM-07',
  title: 'Election Review Administrator',
  email: 'a.bello@ngelectionpolls.org',
  phone: '+234 803 552 9917',
  region: 'Multi-state review desk',
};

/* ─── Polling units assigned to this administrator ───────────────────────── */
export interface AssignedPu {
  puCode: string;
  puName: string;
  state: string;
  lga: string;
  ward: string;
  election: string;
  assignedOn: string;
}

/** Every seeded PU in the review queue is assigned to this administrator so
 *  dashboard stats stay consistent with the Results & Reports review pages. */
export const ASSIGNED_PUS: AssignedPu[] = PU_RESULTS.map((p, i) => ({
  puCode: p.puCode,
  puName: p.puName,
  state: p.state,
  lga: p.lga,
  ward: p.ward,
  election: p.election,
  assignedOn: i % 2 === 0 ? 'Jan 18, 2026' : 'Feb 2, 2026',
}));

export const ASSIGNED_PU_CODES = new Set(ASSIGNED_PUS.map(p => p.puCode));
