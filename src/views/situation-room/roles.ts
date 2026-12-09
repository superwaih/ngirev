import {
  Globe2, Landmark, Building2, MapPin, Vote, type LucideIcon,
} from 'lucide-react';

export type SRRoleId = 'national' | 'state' | 'lga' | 'ward' | 'pu-agent';

export interface SRRole {
  id: SRRoleId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  tagline: string;
  route: string;
  scopeLabel: string;      // what this role oversees
  scopeName: string;       // demo assignment shown on the dashboard
  unitLabel: string;       // the child units this role coordinates
  unitCount: number;
  reportingPct: number;
  agentsActive: number;
  agentsTotal: number;
  incidentsOpen: number;
  chip: string;
  dot: string;
}

export const SR_ROLES: SRRole[] = [
  {
    id: 'national',
    label: 'National Coordinator',
    shortLabel: 'National',
    icon: Globe2,
    tagline: 'Nationwide command — all 36 states + FCT, full situation overview.',
    route: '/situation-room/national',
    scopeLabel: 'Federation-wide',
    scopeName: 'Nigeria — 36 States + FCT',
    unitLabel: 'States',
    unitCount: 37,
    reportingPct: 82.4,
    agentsActive: 148_212,
    agentsTotal: 176_846,
    incidentsOpen: 214,
    chip: 'text-amber-600 dark:text-amber-300 border-amber-500/30 bg-amber-400/10',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    id: 'state',
    label: 'State Coordinator',
    shortLabel: 'State',
    icon: Landmark,
    tagline: 'State command — every LGA, ward and polling unit in your state.',
    route: '/situation-room/state',
    scopeLabel: 'State command',
    scopeName: 'Osun State',
    unitLabel: 'LGAs',
    unitCount: 30,
    reportingPct: 78.9,
    agentsActive: 3_010,
    agentsTotal: 3_763,
    incidentsOpen: 18,
    chip: 'text-emerald-600 dark:text-emerald-300 border-emerald-500/30 bg-emerald-400/10',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  {
    id: 'lga',
    label: 'LGA Coordinator',
    shortLabel: 'LGA',
    icon: Building2,
    tagline: 'Local government command — coordinate every ward in your LGA.',
    route: '/situation-room/lga',
    scopeLabel: 'LGA command',
    scopeName: 'Osogbo LGA · Osun State',
    unitLabel: 'Wards',
    unitCount: 15,
    reportingPct: 86.7,
    agentsActive: 142,
    agentsTotal: 158,
    incidentsOpen: 3,
    chip: 'text-sky-600 dark:text-sky-300 border-sky-500/30 bg-sky-400/10',
    dot: 'bg-sky-500 dark:bg-sky-400',
  },
  {
    id: 'ward',
    label: 'Ward Coordinator',
    shortLabel: 'Ward',
    icon: MapPin,
    tagline: 'Ward command — every polling unit and agent in your ward.',
    route: '/situation-room/ward',
    scopeLabel: 'Ward command',
    scopeName: 'Ataoja A Ward · Osogbo LGA',
    unitLabel: 'Polling Units',
    unitCount: 12,
    reportingPct: 91.7,
    agentsActive: 11,
    agentsTotal: 12,
    incidentsOpen: 1,
    chip: 'text-violet-600 dark:text-violet-300 border-violet-500/30 bg-violet-400/10',
    dot: 'bg-violet-500 dark:bg-violet-400',
  },
  {
    id: 'pu-agent',
    label: 'Polling Unit Agent',
    shortLabel: 'PU Agent',
    icon: Vote,
    tagline: 'Frontline duty — observe, report and defend the vote at your PU.',
    route: '/situation-room/pu-agent',
    scopeLabel: 'Polling unit duty',
    scopeName: 'PU 008 — St. Charles Pry School, Ataoja A',
    unitLabel: 'Checklist items',
    unitCount: 9,
    reportingPct: 66.7,
    agentsActive: 1,
    agentsTotal: 1,
    incidentsOpen: 0,
    chip: 'text-rose-600 dark:text-rose-300 border-rose-500/30 bg-rose-400/10',
    dot: 'bg-rose-500 dark:bg-rose-400',
  },
];

export const getSRRole = (id: SRRoleId): SRRole => SR_ROLES.find(r => r.id === id)!;
