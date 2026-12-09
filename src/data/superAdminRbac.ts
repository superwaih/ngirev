/* ───────────────────────────────────────────────────────────────────────────
   NGelectionpolls · Super Admin RBAC model
   Faithfully derived from the Super Admin & RBAC Blueprint workbook.
   FRONT-END ONLY — this is a simulated governance model (no server enforcement).
─────────────────────────────────────────────────────────────────────────── */

export type AccessLevel = 'full' | 'limited' | 'two-key' | 'read' | 'none';

export interface AccessMeta {
  label: string;
  /** Tailwind classes for a small pill badge */
  cls: string;
  /** Solid colour (hex) for matrix dots / legends */
  dot: string;
}

export const ACCESS_META: Record<AccessLevel, AccessMeta> = {
  full:      { label: 'Full',     cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25', dot: '#16a34a' },
  limited:   { label: 'Limited',  cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25', dot: '#f59e0b' },
  'two-key': { label: 'Two-key',  cls: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25', dot: '#8b5cf6' },
  read:      { label: 'Read-only',cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25', dot: '#3b82f6' },
  none:      { label: 'No access',cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default', dot: '#94a3b8' },
};

export const ACCESS_ORDER: AccessLevel[] = ['full', 'two-key', 'limited', 'read', 'none'];

/* ─── Priority ──────────────────────────────────────────────────────────── */
export type RolePriority = 'Apex' | 'Critical' | 'Team' | 'Recommended' | 'Optional';

export const PRIORITY_META: Record<RolePriority, { cls: string }> = {
  Apex:        { cls: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25' },
  Critical:    { cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
  Team:        { cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  Recommended: { cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  Optional:    { cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

/* ─── Roles ─────────────────────────────────────────────────────────────── */
export type RoleType = 'Apex' | 'Your team' | 'Recommended';

export interface Role {
  id: string;
  name: string;
  type: RoleType;
  scope: string;
  priority: RolePriority;
  touchesMoney: boolean;
  touchesSanctions: boolean;
  description: string;
}

export const ROLES: Role[] = [
  { id: 'SA-00', name: 'Super Admin', type: 'Apex', scope: 'National', priority: 'Apex', touchesMoney: false, touchesSanctions: false,
    description: 'The apex account. Creates roles, grants permissions, appoints every other admin, and can act as the second key anywhere — with every such action logged.' },
  { id: 'EWR-10', name: 'Eyewitness Report Review Team', type: 'Your team', scope: 'Region / National', priority: 'Critical', touchesMoney: false, touchesSanctions: false,
    description: 'Highest-volume moderation. Reviews PU submissions, accreditation, incidents and PU results; approves, rejects, flags, publishes. Their approval earns reporters points, so they are walled off from payouts.' },
  { id: 'ERR-11', name: 'Election Result Review Team', type: 'Your team', scope: 'State / National', priority: 'Critical', touchesMoney: false, touchesSanctions: false,
    description: 'Owns the official results surface: reviews state results and collation against EC8A, maintains the INEC party registry, publishes verified tallies. Bulk publishing is two-key.' },
  { id: 'VOL-12', name: 'Volunteers Team', type: 'Your team', scope: 'Region / National', priority: 'Team', touchesMoney: false, touchesSanctions: false,
    description: 'Runs the volunteer programme: onboarding sign-ups, assigning LGA coordinators, grassroots mobilisation and election-day coordination.' },
  { id: 'SUP-13', name: 'Support Team', type: 'Your team', scope: 'National', priority: 'Team', touchesMoney: false, touchesSanctions: false,
    description: 'Front door for users and partners: technical support, feedback, live chat, help centre and partnership requests across every audience.' },
  { id: 'TRN-14', name: 'App Training Team', type: 'Your team', scope: 'National', priority: 'Team', touchesMoney: false, touchesSanctions: false,
    description: 'Trains eyewitnesses and volunteers to use the app and runs the Training Centre. Publishes how-to tutorials and walkthroughs into the resource library.' },
  { id: 'FIN-20', name: 'Finance & Payments Officer', type: 'Recommended', scope: 'National', priority: 'Critical', touchesMoney: true, touchesSanctions: false,
    description: 'The single most important addition. Owns reporter payouts, donation reconciliation and store settlement. Strictly two-key — proposes payouts but a separate lead approves.' },
  { id: 'STO-21', name: 'Store / Fulfilment Manager', type: 'Recommended', scope: 'National', priority: 'Recommended', touchesMoney: true, touchesSanctions: false,
    description: 'Your store sells real merchandise in NGN. Owns catalogue, inventory, order fulfilment and shipping. Refunds are two-key.' },
  { id: 'TNS-22', name: 'Trust & Safety / Integrity Officer', type: 'Recommended', scope: 'National', priority: 'Critical', touchesMoney: false, touchesSanctions: true,
    description: 'Defends against what the incentive structure invites: fake reports for cash, point-farming, multi-accounting. Opens fraud cases, suspends, takes down, bans (two-key). Distinct from result review.' },
  { id: 'KYC-23', name: 'KYC / Verification Officer', type: 'Recommended', scope: 'National', priority: 'Recommended', touchesMoney: false, touchesSanctions: false,
    description: 'Your biodata form collects ID front/back and registered-voter status. Vets identity documents under least-privilege so sensitive IDs are not exposed to the whole Volunteers team.' },
  { id: 'COR-24', name: 'Regional Coordinator (State / LGA)', type: 'Recommended', scope: 'LGA (scoped)', priority: 'Recommended', touchesMoney: false, touchesSanctions: false,
    description: 'Field supervisor: first-line fact-check inside one jurisdiction, manages local eyewitnesses, messages them directly. Hard-scoped to their LGA/State.' },
  { id: 'COM-25', name: 'Communications / Broadcast Manager', type: 'Recommended', scope: 'National', priority: 'Optional', touchesMoney: false, touchesSanctions: false,
    description: 'Owns outbound: announcements, push notifications and in-app broadcasts to each audience. Separated so messaging-at-scale is not open to everyone.' },
  { id: 'CNT-26', name: 'Content / Resource Manager', type: 'Recommended', scope: 'National', priority: 'Optional', touchesMoney: false, touchesSanctions: false,
    description: 'CMS owner for the resource library and policy documents (INEC guidelines, code of conduct, privacy policy). Can be merged with Training in a small org.' },
  { id: 'CMP-27', name: 'Compliance & Data Protection Officer', type: 'Recommended', scope: 'National', priority: 'Recommended', touchesMoney: false, touchesSanctions: true,
    description: "Nigeria's NDPR makes this real. Reads (never edits) the immutable audit log, oversees court-witness and ID data handling, owns data-protection policy. The watcher of the watchers." },
  { id: 'DAT-28', name: 'Analytics / Insights (read-only)', type: 'Recommended', scope: 'National', priority: 'Optional', touchesMoney: false, touchesSanctions: false,
    description: 'A pure read role for dashboards and exports. No write access anywhere; ideal for researchers, board members and the survey programme referenced in your biodata form.' },
  { id: 'SYS-29', name: 'System Administrator', type: 'Recommended', scope: 'National', priority: 'Recommended', touchesMoney: false, touchesSanctions: false,
    description: 'Kept separate from Super Admin on purpose: owns feature flags, the INEC API integration and system health, but cannot grant permissions or touch money. Infra power is not god-mode.' },
];

export const roleById = (id: string) => ROLES.find(r => r.id === id);

/* ─── Domains (the 13 permission-matrix columns) ────────────────────────── */
export interface Domain { key: string; name: string; }

export const DOMAINS: Domain[] = [
  { key: 'platform',   name: 'Platform & Roles' },
  { key: 'reports',    name: 'Eyewitness Reports' },
  { key: 'results',    name: 'Election Results' },
  { key: 'volunteers', name: 'Volunteers & Onboarding' },
  { key: 'kyc',        name: 'KYC / Verification' },
  { key: 'payouts',    name: 'Finance — Payouts' },
  { key: 'donations',  name: 'Finance — Donations' },
  { key: 'store',      name: 'Store & Fulfilment' },
  { key: 'trust',      name: 'Trust & Safety' },
  { key: 'content',    name: 'Content & Resources' },
  { key: 'support',    name: 'Support & Tickets' },
  { key: 'messaging',  name: 'Messaging & Broadcast' },
  { key: 'analytics',  name: 'Analytics & Data' },
];

/* ─── Permission matrix: roleId → domainKey → access level ──────────────── */
type Row = AccessLevel[]; // 13 values, in DOMAINS order
const F: AccessLevel = 'full', L: AccessLevel = 'limited', K: AccessLevel = 'two-key', R: AccessLevel = 'read', N: AccessLevel = 'none';

const MATRIX_ROWS: Record<string, Row> = {
  'SA-00': [F, F, F, F, F, K, F, F, K, F, F, F, F],
  'EWR-10':[N, F, R, N, R, N, N, N, L, N, N, L, R],
  'ERR-11':[N, R, K, N, N, N, N, N, N, N, N, L, R],
  'VOL-12':[N, R, N, F, L, N, N, N, N, R, L, L, R],
  'SUP-13':[N, R, R, R, N, N, R, R, L, R, F, L, R],
  'TRN-14':[N, N, N, R, N, N, N, N, N, L, L, L, R],
  'FIN-20':[N, R, N, N, R, K, F, R, L, N, N, N, R],
  'STO-21':[N, N, N, N, N, N, R, K, N, R, L, N, R],
  'TNS-22':[N, L, N, R, R, R, R, R, K, N, R, L, F],
  'KYC-23':[N, N, N, R, F, N, N, N, L, N, N, N, R],
  'COR-24':[N, L, R, L, N, N, N, N, L, N, L, L, R],
  'COM-25':[N, N, R, N, N, N, N, N, N, L, R, F, R],
  'CNT-26':[N, N, N, N, N, N, N, N, N, F, R, L, R],
  'CMP-27':[R, R, R, R, R, R, R, R, L, L, R, R, F],
  'DAT-28':[N, R, R, R, N, R, R, R, R, R, R, R, F],
  'SYS-29':[L, N, N, N, N, N, N, N, N, N, R, R, F],
};

export const PERMISSION_MATRIX: Record<string, Record<string, AccessLevel>> = Object.fromEntries(
  Object.entries(MATRIX_ROWS).map(([roleId, row]) => [
    roleId,
    Object.fromEntries(DOMAINS.map((d, i) => [d.key, row[i]])),
  ]),
);

export const accessFor = (roleId: string, domainKey: string): AccessLevel =>
  PERMISSION_MATRIX[roleId]?.[domainKey] ?? 'none';

/* ─── Permission actions catalogue (resource:action) ────────────────────── */
export interface PermissionAction {
  domainKey: string;
  group: string;
  resource: string; // resource:action
  twoKey: boolean;
}

const A = (domainKey: string, group: string, items: [string, boolean?][]): PermissionAction[] =>
  items.map(([resource, twoKey]) => ({ domainKey, group, resource, twoKey: !!twoKey }));

export const PERMISSION_ACTIONS: PermissionAction[] = [
  ...A('platform', 'Core', [['role:create'], ['role:edit'], ['permission:grant'], ['admin_user:invite'], ['feature_flag:set'], ['audit_log:read']]),
  ...A('reports', 'Reports', [['pu_submission:review'], ['incident_report:approve'], ['incident_report:reject'], ['accreditation:verify'], ['pu_result:flag'], ['report:publish']]),
  ...A('results', 'Reports', [['state_result:review'], ['collation:verify'], ['result:publish', true], ['party_registry:edit']]),
  ...A('volunteers', 'Core', [['volunteer:manage'], ['coordinator:assign'], ['onboarding:guide'], ['training_signup:track']]),
  ...A('kyc', 'Core', [['kyc_doc:view'], ['kyc_doc:approve'], ['kyc_doc:reject'], ['voter_status:verify']]),
  ...A('payouts', 'Money', [['wallet:read'], ['points:adjust'], ['payout:propose', true], ['payout:approve', true], ['payout:disburse', true]]),
  ...A('donations', 'Money', [['donation:read'], ['donation:reconcile'], ['donation:refund', true]]),
  ...A('store', 'Money', [['product:manage'], ['inventory:set'], ['order:fulfil'], ['store_order:refund', true]]),
  ...A('trust', 'Safety', [['fraud_case:open'], ['user:suspend'], ['user:ban', true], ['report:takedown']]),
  ...A('content', 'Content', [['resource_article:write'], ['tutorial:publish'], ['policy_doc:edit']]),
  ...A('support', 'Content', [['ticket:respond'], ['live_chat:handle'], ['partner_request:triage']]),
  ...A('messaging', 'Content', [['broadcast:send'], ['direct_message:send'], ['notification:push']]),
  ...A('analytics', 'Ops', [['dashboard_metric:read'], ['data_export:run']]),
];

export const actionsForDomain = (domainKey: string) =>
  PERMISSION_ACTIONS.filter(a => a.domainKey === domainKey);

/* ─── Separation of duties ──────────────────────────────────────────────── */
export interface SoDPair { role: string; mustNot: string; why: string; }

export const SEPARATION_OF_DUTIES: SoDPair[] = [
  { role: 'Eyewitness Report Review Team', mustNot: 'Finance & Payments (payout approval)', why: 'Approving a report earns the reporter cash — the approver must not also release the money.' },
  { role: 'Finance Officer (maker)', mustNot: 'Finance Lead / second key (checker)', why: 'No one approves their own payout. The two keys are always two different people.' },
  { role: 'Trust & Safety (proposes ban)', mustNot: 'Ban approver / Super Admin (confirms)', why: 'A permanent ban is consequential; it needs an independent second confirmation.' },
  { role: 'KYC / Verification Officer', mustNot: 'Volunteers Team (full ID access)', why: 'Sensitive identity docs stay least-privilege; the whole volunteer team should not see raw IDs.' },
];

/* ─── Two-key (maker-checker) controls ──────────────────────────────────── */
export interface TwoKeyControl { control: string; maker: string; checker: string; sequence: string; why: string; }

export const TWO_KEY_CONTROLS: TwoKeyControl[] = [
  { control: 'Payout release', maker: 'Finance Officer', checker: 'Finance Lead / Super Admin', sequence: 'payout:propose → payout:approve → payout:disburse', why: 'Verified-report points convert to cash; self-dealing must be impossible.' },
  { control: 'Store / donation refund', maker: 'Store or Finance Officer', checker: 'Finance Lead', sequence: 'store_order:refund / donation:refund', why: 'Outbound money needs a second authoriser.' },
  { control: 'Permanent user ban', maker: 'Trust & Safety Officer', checker: 'Super Admin', sequence: 'user:ban', why: 'Irreversible sanction on a person; independent confirmation required.' },
  { control: 'Bulk result publish', maker: 'Election Result Review Team', checker: 'Review Lead / Super Admin', sequence: 'result:publish', why: 'Publishing official tallies at scale is high-impact and public.' },
];

export const TWO_KEY_NOTE =
  'Super Admin may serve as the second key anywhere, but every such action is logged and flagged for the Compliance Officer’s review.';

/* ─── Jurisdiction hierarchy ────────────────────────────────────────────── */
export const JURISDICTION = ['National', 'State', 'LGA', 'Ward', 'Polling Unit'];
