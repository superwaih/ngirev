// Party branding for the Situation Room. The Situation Room shell, login and
// views are shared between organisations; each gets its own route tree and
// brand config here. Colors: OK Movement = emerald/amber; ADC = green with
// dark-orange accents; JDPC = seal red.

import type { SRRoleId } from './roles';

export type SRPartyId = 'ok' | 'adc' | 'jdpc';

export interface SRParty {
  id: SRPartyId;
  /** Full party name, e.g. shown under the logo on the sign-in page. */
  name: string;
  /** Short name / acronym for tight UI spots. */
  short: string;
  /** Root of this party's situation-room route tree. */
  basePath: string;
  /** Party logo image (public path); null = generic Radio brand mark. */
  logoSrc: string | null;
  /** Label used for HQ-sent notifications/messages. */
  hq: string;
  emailPlaceholder: string;
  opCodePlaceholder: string;
  /** Secondary accent (hex) — ADC uses the dark orange of its logo. */
  secondary: string;
  /** Omit to expose every Situation Room role. */
  allowedRoleIds?: readonly SRRoleId[];
}

export const SR_PARTIES: Record<SRPartyId, SRParty> = {
  ok: {
    id: 'ok',
    name: 'OK Movement',
    short: 'OK Movement',
    basePath: '/situation-room',
    logoSrc: null,
    hq: 'OK Movement HQ',
    emailPlaceholder: 'you@okmovement.ng',
    opCodePlaceholder: 'OK-2027-····',
    secondary: '#f59e0b',
  },
  adc: {
    id: 'adc',
    name: 'African Democratic Congress',
    short: 'ADC',
    basePath: '/adc-situation-room',
    logoSrc: '/parties/adc-logo.png',
    hq: 'ADC National Secretariat',
    emailPlaceholder: 'you@adc.ng',
    opCodePlaceholder: 'ADC-2027-····',
    secondary: '#c2410c',
  },
  jdpc: {
    id: 'jdpc',
    name: 'Catholic Secretariat of Nigeria – JDPC',
    short: 'CSN–JDPC',
    basePath: '/jdpc-situation-room',
    logoSrc: '/organizations/csn-jdpc-logo.jpg',
    hq: 'Catholic Secretariat of Nigeria – JDPC',
    emailPlaceholder: 'you@jdpc.org.ng',
    opCodePlaceholder: 'JDPC-2027-····',
    secondary: '#b4232b',
    allowedRoleIds: ['national', 'state', 'lga', 'ward'],
  },
};

export const getSRParty = (id: SRPartyId): SRParty => SR_PARTIES[id];

/** Route to a role's dashboard inside a party's situation room. */
export const srRoleRoute = (partyId: SRPartyId, roleId: string) =>
  `${SR_PARTIES[partyId].basePath}/${roleId}`;
