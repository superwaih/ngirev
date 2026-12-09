// ──────────────────────────────────────────────────────────────────────────
// Ekiti 2026 Gubernatorial — Incident Report data
//
// Observer-mission findings (Yiaga Africa #WatchingTheVote press briefing,
// Afe Babalola Civic Center, Ado-Ekiti) drive the statewide statistics, and a
// deterministic per-polling-unit generator spreads eyewitness/observer
// incident reports across the live ERAD polling-unit tree at rates that match
// the mission's published percentages (e.g. BVAS malfunctioned in 13% of PUs).
// Deterministic = same PU always yields the same incidents (SSR-safe).
// ──────────────────────────────────────────────────────────────────────────

import type { EkState, EkPU } from './ekitiResults';

/* ─── statewide observer findings (from the mission briefing + infographics) ── */
export const OBSERVER_MISSION = {
  name: 'Election Observation Mission — #WatchingTheVote',
  venue: 'Afe Babalola Civic Center, Ado-Ekiti',
  briefingDay: 'Sunday press briefing',
  samplePUs: 250,
  reportingPUs: 247,
  registeredVoters: 1_059_360,
  pvcCollectionRate: 97.1,
  totalPollingUnits: 2_445,
};

export const DEPLOYMENT_FINDINGS = {
  officialsArrivedBy730: 75,   // % of PUs with INEC officials by 7:30 a.m.
  officialsArrivedBy830: 99,   // % by 8:30 a.m.
  votingCubiclesDeployed: 99,
  pwdInfoFormSeen: 78,         // Form EC 40H
  pwdPosterSeen: 86,           // Form EC 30E
  securityAgentsSeen: 98,
  accreditationBy830: 68,      // % of PUs where accreditation/voting started by 8:30
  accreditationBy1030: 99,
  zoneCommencement: [
    { zone: 'Ekiti North', by830: 65, by1030: 99 },
    { zone: 'Ekiti Central', by830: 73, by1030: 99 },
    { zone: 'Ekiti South', by830: 64, by1030: 99 },
  ],
  pollingOfficials: [
    { label: '4 or more officials', pct: 10 },
    { label: '3 officials', pct: 73 },
    { label: 'Only 2 officials', pct: 16 },
  ],
  partyAgents: [
    { party: 'APC', pct: 99 },
    { party: 'PDP', pct: 95 },
    { party: 'ADC', pct: 69 },
    { party: 'Accord', pct: 14 },
  ],
};

export const BVAS_FINDINGS = {
  functionedEffectively: 87,
  brieflyMalfunctioned: 13,
  zeroOpeningRecords: 98,      // PUs where BVAS showed zero accredited before start
  votersRefusedAccreditation: 10, // PUs where some voters failed PVC verification
};

export const COUNTING_FINDINGS = {
  ballotsShownToAll: 98,
  resultsPostedPublicly: 89,
  ec8aScannedToIrev: 88,
  resultsTransferred: 90,
};

/* ─── incident categories ────────────────────────────────────────────────── */
export type IncidentCategory =
  | 'officialDelay' | 'materialsDelay' | 'intimidation' | 'voteBuying' | 'bvasMalfunction';

export const INCIDENT_CATEGORY_ORDER: IncidentCategory[] = [
  'bvasMalfunction', 'voteBuying', 'officialDelay', 'materialsDelay', 'intimidation',
];

// `rate` = fraction of polling units carrying at least one report of this
// category, calibrated to the observation mission's findings: BVAS briefly
// malfunctioned in 13% of PUs; vote buying was described as widespread;
// officials had NOT arrived at 25% of PUs by 7:30 a.m. (nearly all resolved by
// 8:30, so a smaller share generated formal delay reports); the process was
// otherwise assessed as peaceful, keeping violence reports low.
export const INCIDENT_META: Record<IncidentCategory, {
  label: string; short: string; description: string; color: string; rate: number;
}> = {
  bvasMalfunction: {
    label: 'BVAS Machine Malfunction', short: 'BVAS',
    description: 'BVAS functioned effectively in 87% of polling units but briefly malfunctioned in 13%; in 10% of PUs some voters were refused accreditation when the BVAS could not verify their PVC.',
    color: '#8b5cf6', rate: 0.13,
  },
  voteBuying: {
    label: 'Vote Buying & Inducement', short: 'Vote buying',
    description: 'Widespread reports of vote buying and voter inducement undermined the integrity of voter choice and remain a serious threat to credible elections.',
    color: '#f59e0b', rate: 0.09,
  },
  officialDelay: {
    label: 'Late Arrival of INEC Officials', short: 'Official delay',
    description: 'Officials had arrived at 75% of polling units by 7:30 a.m., rising to 99% by 8:30 a.m. — a significant improvement, with a small share of PUs still reporting late arrivals.',
    color: '#0ea5e9', rate: 0.06,
  },
  materialsDelay: {
    label: 'Delayed Election Materials', short: 'Materials delay',
    description: 'Early deployment of materials was recorded across the 16 LGAs; a minority of polling units reported sensitive materials arriving late or incomplete.',
    color: '#14b8a6', rate: 0.05,
  },
  intimidation: {
    label: 'Voter Intimidation & Violence', short: 'Intimidation',
    description: 'The process was assessed as broadly peaceful, with security agencies maintaining a commendable level of professionalism; isolated intimidation incidents were still reported.',
    color: '#ef4444', rate: 0.03,
  },
};

/* ─── deterministic per-PU incident reports ──────────────────────────────── */
export interface IncidentReport {
  id: string;
  category: IncidentCategory;
  puId: string;        // pu_delimiter, e.g. "13-01-08-013"
  puName: string;
  puCode: string;
  lgaId: string;
  lgaName: string;
  wardId: string;
  wardName: string;
  source: 'Eyewitness' | 'Accredited Observer';
  time: string;        // e.g. "09:42 AM"
  summary: string;
  resolved: boolean;
  /** Illustrative photo of the incident, when the reporter attached one. */
  imageUrl: string | null;
}

// FNV-1a — stable across SSR/client.
function hash(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const TEMPLATES: Record<IncidentCategory, string[]> = {
  officialDelay: [
    'INEC officials had not arrived at this polling unit by 8:00 a.m.; accreditation started late after the team finally deployed.',
    'Polling officials arrived over an hour behind schedule, delaying the commencement of accreditation and voting.',
    'Presiding officer and team arrived late; voters who queued from early morning waited before the process opened.',
  ],
  materialsDelay: [
    'Sensitive election materials arrived late at this polling unit, delaying the setup of the voting point.',
    'Ballot papers and the result-sheet booklet were delivered behind schedule; voting started after the materials were reconciled.',
    'The polling unit opened late because part of the election materials was initially delivered to a neighbouring unit.',
  ],
  intimidation: [
    'Eyewitnesses reported an altercation near the polling unit where party supporters attempted to intimidate voters on the queue; security agents restored order.',
    'A brief disruption occurred when unidentified persons attempted to scare voters away from the polling unit; police intervened promptly.',
    'Observers noted aggressive conduct by party loyalists towards voters at this unit before security personnel stepped in.',
  ],
  voteBuying: [
    'Party agents were observed inducing voters with cash near the polling unit in exchange for evidence of how they voted.',
    'Eyewitnesses reported voters being offered money and gift items close to the voting area in an attempt to influence their choice.',
    'Suspected vote-trading was observed a short distance from the unit, with voters directed to confirm their ballots before payment.',
  ],
  bvasMalfunction: [
    'The BVAS briefly malfunctioned during accreditation and had to be restarted, slowing down the queue.',
    'Some voters were initially refused accreditation because the BVAS could not verify their PVC or authenticate their fingerprints.',
    'The BVAS froze mid-accreditation and a technician was called before the process resumed at this polling unit.',
  ],
};

const TIMES = [
  '08:15 AM', '08:40 AM', '09:05 AM', '09:42 AM', '10:10 AM', '10:35 AM',
  '11:20 AM', '12:05 PM', '12:50 PM', '01:30 PM', '02:15 PM', '03:05 PM',
];

/** Deterministically returns the incident categories present at a PU. */
export function puIncidentCategories(puId: string): IncidentCategory[] {
  const out: IncidentCategory[] = [];
  for (const cat of INCIDENT_CATEGORY_ORDER) {
    const h = hash(`${puId}::${cat}`);
    if ((h % 10_000) / 10_000 < INCIDENT_META[cat].rate) out.push(cat);
  }
  return out;
}

// Category-specific illustrative photos (served from /public/incidents).
const INCIDENT_IMAGES: Record<IncidentCategory, string> = {
  officialDelay: '/incidents/official-delay.png',
  materialsDelay: '/incidents/materials-delay.png',
  intimidation: '/incidents/intimidation.png',
  voteBuying: '/incidents/vote-buying.png',
  bvasMalfunction: '/incidents/bvas-malfunction.png',
};

function buildReport(cat: IncidentCategory, pu: EkPU, lgaId: string, lgaName: string, wardId: string, wardName: string): IncidentReport {
  const h = hash(`${pu.id}::${cat}::detail`);
  const templates = TEMPLATES[cat];
  return {
    id: `${pu.id}-${cat}`,
    category: cat,
    puId: pu.id, puName: pu.name, puCode: pu.code,
    lgaId, lgaName, wardId, wardName,
    source: h % 5 < 2 ? 'Accredited Observer' : 'Eyewitness',
    time: TIMES[h % TIMES.length],
    summary: templates[h % templates.length],
    resolved: cat === 'officialDelay' || cat === 'materialsDelay' || cat === 'bvasMalfunction'
      ? h % 10 < 8   // logistics issues mostly resolved on the day
      : h % 10 < 4,
    // Roughly 2 in 5 reporters attached a photo of the incident.
    imageUrl: hash(`${pu.id}::${cat}::photo`) % 10 < 4 ? INCIDENT_IMAGES[cat] : null,
  };
}

/* ─── aggregation over the live tree ─────────────────────────────────────── */
export interface LgaIncidentStat {
  id: string; name: string;
  reports: number; pusAffected: number; pusTotal: number;
  byCategory: Record<IncidentCategory, number>;
}

export interface IncidentStats {
  reports: IncidentReport[];              // newest-ish first (by time slot)
  totalReports: number;
  pusAffected: number;
  pusScanned: number;
  byCategory: Record<IncidentCategory, number>;
  byLga: LgaIncidentStat[];
}

export function computeIncidentStats(state: EkState): IncidentStats {
  const reports: IncidentReport[] = [];
  const byCategory = Object.fromEntries(INCIDENT_CATEGORY_ORDER.map(c => [c, 0])) as Record<IncidentCategory, number>;
  const byLga: LgaIncidentStat[] = [];
  let pusAffected = 0;
  let pusScanned = 0;

  for (const lga of state.lgas) {
    const lgaStat: LgaIncidentStat = {
      id: lga.id, name: lga.name, reports: 0, pusAffected: 0, pusTotal: 0,
      byCategory: Object.fromEntries(INCIDENT_CATEGORY_ORDER.map(c => [c, 0])) as Record<IncidentCategory, number>,
    };
    for (const ward of lga.wards) {
      for (const pu of ward.pus) {
        pusScanned++; lgaStat.pusTotal++;
        const cats = puIncidentCategories(pu.id);
        if (cats.length === 0) continue;
        pusAffected++; lgaStat.pusAffected++;
        for (const cat of cats) {
          const r = buildReport(cat, pu, lga.id, lga.name, ward.id, ward.name);
          reports.push(r);
          byCategory[cat]++; lgaStat.byCategory[cat]++; lgaStat.reports++;
        }
      }
    }
    byLga.push(lgaStat);
  }

  reports.sort((a, b) => TIMES.indexOf(a.time) - TIMES.indexOf(b.time) || a.puId.localeCompare(b.puId));
  byLga.sort((a, b) => b.reports - a.reports);

  return { reports, totalReports: reports.length, pusAffected, pusScanned, byCategory, byLga };
}
