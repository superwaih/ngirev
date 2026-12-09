/* ───────────────────────────────────────────────────────────────────────────
   NGelectionpolls · Super Admin mock data (FRONT-END ONLY simulated demo)
   Static seed data powering the admin views. No backend / no DB.
─────────────────────────────────────────────────────────────────────────── */

/* ─── Admin users (hold roles) ──────────────────────────────────────────── */
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  roleId: string;
  scope: string;
  status: 'active' | 'suspended' | 'invited';
  lastActive: string;
  twoFA: boolean;
}

export const ADMIN_USERS: AdminUser[] = [
  { id: 'AU-001', name: 'Chinedu Okafor',   email: 'c.okafor@ngelectionpolls.org',   roleId: 'SA-00', scope: 'National',    status: 'active',    lastActive: 'now',        twoFA: true },
  { id: 'AU-002', name: 'Aisha Bello',      email: 'a.bello@ngelectionpolls.org',    roleId: 'EWR-10', scope: 'National',   status: 'active',    lastActive: '4m ago',     twoFA: true },
  { id: 'AU-003', name: 'Tunde Adeyemi',    email: 't.adeyemi@ngelectionpolls.org',  roleId: 'ERR-11', scope: 'National',   status: 'active',    lastActive: '18m ago',    twoFA: true },
  { id: 'AU-004', name: 'Ngozi Eze',        email: 'n.eze@ngelectionpolls.org',      roleId: 'FIN-20', scope: 'National',   status: 'active',    lastActive: '1h ago',     twoFA: true },
  { id: 'AU-005', name: 'Ibrahim Musa',     email: 'i.musa@ngelectionpolls.org',     roleId: 'TNS-22', scope: 'National',   status: 'active',    lastActive: '32m ago',    twoFA: true },
  { id: 'AU-006', name: 'Funke Akintola',   email: 'f.akintola@ngelectionpolls.org', roleId: 'KYC-23', scope: 'National',   status: 'active',    lastActive: '2h ago',     twoFA: true },
  { id: 'AU-007', name: 'Emeka Nwosu',      email: 'e.nwosu@ngelectionpolls.org',    roleId: 'COR-24', scope: 'Ikeja LGA',  status: 'active',    lastActive: '12m ago',    twoFA: false },
  { id: 'AU-008', name: 'Hauwa Sani',       email: 'h.sani@ngelectionpolls.org',     roleId: 'VOL-12', scope: 'Region',     status: 'active',    lastActive: '3h ago',     twoFA: true },
  { id: 'AU-009', name: 'Olu Babatunde',    email: 'o.babatunde@ngelectionpolls.org',roleId: 'SUP-13', scope: 'National',   status: 'active',    lastActive: '7m ago',     twoFA: false },
  { id: 'AU-010', name: 'Grace Adeleke',    email: 'g.adeleke@ngelectionpolls.org',  roleId: 'COM-25', scope: 'National',   status: 'active',    lastActive: '1d ago',     twoFA: true },
  { id: 'AU-011', name: 'Yusuf Aliyu',      email: 'y.aliyu@ngelectionpolls.org',    roleId: 'STO-21', scope: 'National',   status: 'active',    lastActive: '5h ago',     twoFA: true },
  { id: 'AU-012', name: 'Blessing Okoro',   email: 'b.okoro@ngelectionpolls.org',    roleId: 'CMP-27', scope: 'National',   status: 'active',    lastActive: '2d ago',     twoFA: true },
  { id: 'AU-013', name: 'Sade Williams',    email: 's.williams@ngelectionpolls.org', roleId: 'DAT-28', scope: 'National',   status: 'invited',   lastActive: '—',          twoFA: false },
  { id: 'AU-014', name: 'Kabiru Lawal',     email: 'k.lawal@ngelectionpolls.org',    roleId: 'SYS-29', scope: 'National',   status: 'active',    lastActive: '40m ago',    twoFA: true },
  { id: 'AU-015', name: 'Peter Obiora',     email: 'p.obiora@ngelectionpolls.org',   roleId: 'TRN-14', scope: 'National',   status: 'suspended', lastActive: '6d ago',     twoFA: false },
  { id: 'AU-016', name: 'Maryam Yakubu',    email: 'm.yakubu@ngelectionpolls.org',   roleId: 'CNT-26', scope: 'National',   status: 'active',    lastActive: '4h ago',     twoFA: true },
];

/* ─── Platform users (eyewitnesses / volunteers / donors) ───────────────── */
export type PlatformUserType = 'Eyewitness' | 'Volunteer' | 'Donor' | 'Coordinator' | 'Subscriber';
export type UserLocale = 'Local' | 'Diaspora';
export interface PlatformUser {
  id: string;
  name: string;
  type: PlatformUserType;
  locale: UserLocale;
  state?: string;
  lga?: string;
  country?: string;
  email: string;
  phone: string;
  plan?: string;
  joined: string;
  status: 'active' | 'suspended' | 'banned';
  reports: number;
  points: number;
  /* Eyewitness onboarding details (biodata + coverage + PVC upload) */
  gender?: 'Male' | 'Female';
  dob?: string;
  ward?: string;
  pollingUnit?: string;
  vin?: string;
}

export const PLATFORM_USERS: PlatformUser[] = [
  { id: 'U-10231', name: 'Amara Okonkwo',   type: 'Eyewitness',  state: 'Lagos',      lga: 'Ikeja',          locale: 'Local',    email: 'amara.okonkwo@gmail.com',   phone: '+234 803 412 7781', joined: 'Jan 4, 2026',  status: 'active',    reports: 41, points: 1840, gender: 'Female', dob: '14 Mar 1992', ward: 'Alausa',         pollingUnit: 'PU 014 · Alausa Primary School',    vin: '90F5A8 2207 4416 318' },
  { id: 'U-10232', name: 'Bola Ahmed',      type: 'Eyewitness',  state: 'Oyo',        lga: 'Ibadan North',   locale: 'Local',    email: 'bola.ahmed@yahoo.com',      phone: '+234 706 998 2210', joined: 'Jan 9, 2026',  status: 'active',    reports: 28, points: 1190, gender: 'Male',   dob: '02 Sep 1988', ward: 'Yemetu',         pollingUnit: 'PU 007 · Yemetu Town Hall',         vin: '90F5B1 3318 5527 209' },
  { id: 'U-10233', name: 'Chioma Nnamdi',   type: 'Volunteer',   state: 'Anambra',    lga: 'Awka South',     locale: 'Local',    email: 'chioma.nnamdi@gmail.com',   phone: '+234 813 220 6654', joined: 'Jan 11, 2026', status: 'active',    reports: 0,  points: 320 },
  { id: 'U-10234', name: 'Danjuma Bako',    type: 'Eyewitness',  state: 'Kaduna',     lga: 'Kaduna North',   locale: 'Local',    email: 'danjuma.bako@outlook.com',  phone: '+234 705 781 0093', joined: 'Jan 15, 2026', status: 'active',   reports: 3,  points: 60, gender: 'Male',   dob: '27 Jun 1995', ward: 'Unguwar Sarki',  pollingUnit: 'PU 021 · Unguwar Sarki Open Space',  vin: '90F5C4 1129 6638 514' },
  { id: 'U-10235', name: 'Efe Oghenekaro',  type: 'Donor',       state: 'Delta',      lga: 'Warri South',    locale: 'Local',    email: 'efe.oghenekaro@gmail.com',  phone: '+234 802 556 7741', joined: 'Jan 18, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10236', name: 'Fatima Abubakar', type: 'Eyewitness',  state: 'Kano',       lga: 'Nassarawa',      locale: 'Local',    email: 'fatima.abubakar@gmail.com', phone: '+234 809 334 1120', joined: 'Jan 20, 2026', status: 'active',    reports: 19, points: 870, gender: 'Female', dob: '11 Jan 1990', ward: 'Gwammaja',       pollingUnit: 'PU 003 · Gwammaja Mosque Square',   vin: '90F5D7 4420 7749 627' },
  { id: 'U-10237', name: 'Gbenga Soyinka',  type: 'Coordinator', state: 'Lagos',      lga: 'Surulere',       locale: 'Local',    email: 'gbenga.soyinka@gmail.com',  phone: '+234 803 778 4412', joined: 'Dec 28, 2025', status: 'active',    reports: 12, points: 540 },
  { id: 'U-10238', name: 'Halima Yusuf',    type: 'Eyewitness',  state: 'Sokoto',     lga: 'Sokoto South',   locale: 'Local',    email: 'halima.yusuf@yahoo.com',    phone: '+234 706 220 9981', joined: 'Jan 22, 2026', status: 'suspended', reports: 7,  points: 210, gender: 'Female', dob: '19 Dec 1993', ward: 'Gagi',           pollingUnit: 'PU 012 · Gagi Central Pry School',   vin: '90F5E2 5531 8850 733' },
  { id: 'U-10239', name: 'Ikenna Obi',      type: 'Eyewitness',  state: 'Enugu',      lga: 'Enugu East',     locale: 'Local',    email: 'ikenna.obi@gmail.com',      phone: '+234 814 091 2273', joined: 'Jan 24, 2026', status: 'banned',    reports: 2,  points: 0, gender: 'Male',   dob: '05 May 1991', ward: 'Achara Layout',  pollingUnit: 'PU 009 · Achara Layout Pry School',  vin: '90F5F9 6642 9961 845' },
  { id: 'U-10240', name: 'Joy Eteng',       type: 'Volunteer',   state: 'Cross River',lga: 'Calabar',        locale: 'Local',    email: 'joy.eteng@gmail.com',       phone: '+234 802 113 6650', joined: 'Jan 26, 2026', status: 'active',    reports: 0,  points: 90 },
  { id: 'U-10241', name: 'Kunle Adebayo',   type: 'Eyewitness',  state: 'Ogun',       lga: 'Abeokuta South', locale: 'Local',    email: 'kunle.adebayo@gmail.com',   phone: '+234 805 667 2218', joined: 'Jan 27, 2026', status: 'active',    reports: 15, points: 700, gender: 'Male',   dob: '23 Aug 1987', ward: 'Ake',            pollingUnit: 'PU 018 · Ake Palace Ground',        vin: '90F5G3 7753 1072 956' },
  { id: 'U-10242', name: 'Lateef Salami',   type: 'Donor',       state: 'Lagos',      lga: 'Eti-Osa',        locale: 'Local',    email: 'lateef.salami@yahoo.com',   phone: '+234 803 990 5512', joined: 'Jan 29, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10243', name: 'Ngozi Eze',       type: 'Subscriber',  state: 'Lagos',      lga: 'Eti-Osa',        locale: 'Local',    email: 'ngozi.eze@gmail.com',       phone: '+234 803 221 7788', plan: 'Pro · Monthly',     joined: 'Jan 6, 2026',  status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10244', name: 'Tunde Bakare',    type: 'Subscriber',  state: 'FCT',        lga: 'Abuja Municipal',locale: 'Local',    email: 'tunde.bakare@outlook.com',  phone: '+234 809 554 1209', plan: 'Premium · Annual',  joined: 'Jan 12, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10245', name: 'Chidinma Okeke',  type: 'Subscriber',  locale: 'Diaspora', country: 'United Kingdom', email: 'chidinma.okeke@gmail.com',  phone: '+44 7700 900421',   plan: 'Pro · Monthly',     joined: 'Jan 14, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10246', name: 'Emeka Nwosu',     type: 'Subscriber',  locale: 'Diaspora', country: 'United States',  email: 'emeka.nwosu@gmail.com',     phone: '+1 (713) 555 0142', plan: 'Premium · Annual',  joined: 'Jan 17, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10247', name: 'Aisha Mohammed',  type: 'Subscriber',  locale: 'Local',    state: 'Kano',       lga: 'Fagge',          email: 'aisha.mohammed@yahoo.com',  phone: '+234 706 332 8890', plan: 'Pro · Monthly',     joined: 'Jan 21, 2026', status: 'active',   reports: 0,  points: 0 },
  { id: 'U-10248', name: 'Olu Martins',     type: 'Subscriber',  locale: 'Diaspora', country: 'Canada',         email: 'olu.martins@gmail.com',     phone: '+1 (416) 555 0188', plan: 'Premium · Annual',  joined: 'Jan 23, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10249', name: 'Sade Williams',   type: 'Donor',       locale: 'Diaspora', country: 'United States',  email: 'sade.williams@gmail.com',   phone: '+1 (404) 555 0173', joined: 'Jan 25, 2026', status: 'active',    reports: 0,  points: 0 },
  { id: 'U-10250', name: 'Bisi Adeyemi',    type: 'Subscriber',  locale: 'Diaspora', country: 'Germany',        email: 'bisi.adeyemi@gmail.com',    phone: '+49 152 9012 3344', plan: 'Pro · Monthly',     joined: 'Jan 28, 2026', status: 'active',    reports: 0,  points: 0 },
];

export const USER_STATUS_META: Record<PlatformUser['status'], { label: string; cls: string }> = {
  active:    { label: 'Active',    cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  suspended: { label: 'Suspended', cls: 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/25' },
  banned:    { label: 'Banned',    cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

/* ─── KYC verification queue ────────────────────────────────────────────── */
/* Verification is for eyewitnesses & volunteers only. The single required
   document is the Permanent Voter's Card (PVC). Each item links to a
   PlatformUser by id so a rejection suspends that account platform-wide. */
export const PVC_DOC_LABEL = "Voter's Card (PVC)";

export interface KycItem {
  id: string;
  userId: string;
  applicant: string;
  role: 'Eyewitness' | 'Volunteer';
  state: string;
  lga: string;
  ward: string;
  pollingUnit: string;
  gender: 'Male' | 'Female';
  dob: string;
  vin: string;
  submitted: string;
}

export const KYC_QUEUE: KycItem[] = [
  { id: 'KYC-3301', userId: 'U-10234', applicant: 'Danjuma Bako',    role: 'Eyewitness', state: 'Kaduna',      lga: 'Kaduna North',   ward: 'Unguwar Sarki', pollingUnit: 'PU 021 · Unguwar Sarki Open Space', gender: 'Male',   dob: '27 Jun 1995', vin: '90F5C4 1129 6638 514', submitted: '12m ago' },
  { id: 'KYC-3302', userId: 'U-10240', applicant: 'Joy Eteng',       role: 'Volunteer',  state: 'Cross River', lga: 'Calabar',        ward: 'Calabar Municipal', pollingUnit: 'PU 005 · Calabar Town Hall',    gender: 'Female', dob: '08 Feb 1994', vin: '90F5H6 8841 2253 470', submitted: '38m ago' },
  { id: 'KYC-3303', userId: 'U-10236', applicant: 'Fatima Abubakar', role: 'Eyewitness', state: 'Kano',        lga: 'Nassarawa',      ward: 'Gwammaja',      pollingUnit: 'PU 003 · Gwammaja Mosque Square',  gender: 'Female', dob: '11 Jan 1990', vin: '90F5D7 4420 7749 627', submitted: '1h ago' },
  { id: 'KYC-3304', userId: 'U-10241', applicant: 'Kunle Adebayo',   role: 'Eyewitness', state: 'Ogun',        lga: 'Abeokuta South', ward: 'Ake',           pollingUnit: 'PU 018 · Ake Palace Ground',       gender: 'Male',   dob: '23 Aug 1987', vin: '90F5G3 7753 1072 956', submitted: '2h ago' },
  { id: 'KYC-3305', userId: 'U-10238', applicant: 'Halima Yusuf',    role: 'Eyewitness', state: 'Sokoto',      lga: 'Sokoto South',   ward: 'Gagi',          pollingUnit: 'PU 012 · Gagi Central Pry School',  gender: 'Female', dob: '19 Dec 1993', vin: '90F5E2 5531 8850 733', submitted: '3h ago' },
  { id: 'KYC-3306', userId: 'U-10231', applicant: 'Amara Okonkwo',   role: 'Eyewitness', state: 'Lagos',       lga: 'Ikeja',          ward: 'Alausa',        pollingUnit: 'PU 014 · Alausa Primary School',   gender: 'Female', dob: '14 Mar 1992', vin: '90F5A8 2207 4416 318', submitted: '5h ago' },
  { id: 'KYC-3307', userId: 'U-10232', applicant: 'Bola Ahmed',      role: 'Eyewitness', state: 'Oyo',         lga: 'Ibadan North',   ward: 'Yemetu',        pollingUnit: 'PU 007 · Yemetu Town Hall',        gender: 'Male',   dob: '02 Sep 1988', vin: '90F5B1 3318 5527 209', submitted: '6h ago' },
  { id: 'KYC-3308', userId: 'U-10233', applicant: 'Chioma Nnamdi',   role: 'Volunteer',  state: 'Anambra',     lga: 'Awka South',     ward: 'Awka',          pollingUnit: 'PU 010 · Awka Central School',      gender: 'Female', dob: '30 Jul 1996', vin: '90F5J2 9952 3364 581', submitted: '8h ago' },
];

/* ─── Onboarding & platform training ────────────────────────────────────── */
export type TraineeRole =
  | 'Eyewitness Reporter'
  | 'Volunteer'
  | 'State Coordinator'
  | 'LGA Coordinator'
  | 'Ward Coordinator'
  | 'Admin';

/** Training lifecycle:
 *  requested → not-started → in-progress → completed (awaiting approval) → certified */
export type TrainingStatus =
  | 'requested'
  | 'not-started'
  | 'in-progress'
  | 'completed'
  | 'certified';

export interface Trainee {
  id: string;
  name: string;
  email: string;
  role: TraineeRole;
  state: string;
  lga: string;
  electionId: string;        // assigned election (ELECTIONS id)
  status: TrainingStatus;
  progress: number;          // 0–100, modules completed
  session: string;           // training cohort / session label
  attended: boolean;         // attended the live session
  requestedOn?: string;      // for training requests
  completedOn?: string;      // when training finished
  approvedBy?: string;       // admin who certified
}

export const TRAINEE_ROLES: TraineeRole[] = [
  'Eyewitness Reporter', 'Volunteer', 'State Coordinator', 'LGA Coordinator', 'Ward Coordinator', 'Admin',
];

export const TRAINING_STATUS_META: Record<TrainingStatus, { label: string; cls: string }> = {
  requested:     { label: 'Requested',         cls: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25' },
  'not-started': { label: 'Not started',       cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
  'in-progress': { label: 'In progress',       cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  completed:     { label: 'Awaiting approval', cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  certified:     { label: 'Certified',         cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
};

export const TRAINEES: Trainee[] = [
  { id: 'TR-601', name: 'Adaeze Eze',       email: 'adaeze.eze@gmail.com',       role: 'Eyewitness Reporter', state: 'Lagos',      lga: 'Alimosho',  electionId: 'EL-2026-GOV-LA', status: 'certified',   progress: 100, session: 'Cohort 11 · Jan 28', attended: true,  completedOn: 'Feb 1',  approvedBy: 'Chinedu Okafor (SA-00)' },
  { id: 'TR-602', name: 'Femi Olatunji',    email: 'femi.olatunji@gmail.com',    role: 'Ward Coordinator',    state: 'Osun',       lga: 'Osogbo',    electionId: 'EL-2026-GOV-LA', status: 'certified',   progress: 100, session: 'Cohort 11 · Jan 28', attended: true,  completedOn: 'Feb 5',  approvedBy: 'Chinedu Okafor (SA-00)' },
  { id: 'TR-603', name: 'Grace Adeleke',    email: 'grace.adeleke@gmail.com',    role: 'State Coordinator',   state: 'Ogun',       lga: 'Abeokuta South', electionId: 'EL-2026-GOV-OG', status: 'certified', progress: 100, session: 'Cohort 10 · Jan 14', attended: true, completedOn: 'Jan 20', approvedBy: 'Chinedu Okafor (SA-00)' },
  { id: 'TR-604', name: 'Bashir Mohammed',  email: 'bashir.m@gmail.com',         role: 'Eyewitness Reporter', state: 'Kano',       lga: 'Fagge',     electionId: 'EL-2026-GOV-KN', status: 'in-progress', progress: 65,  session: 'Cohort 12 · Feb 8',  attended: true,  },
  { id: 'TR-605', name: 'Chinwe Okeke',     email: 'chinwe.okeke@gmail.com',     role: 'Volunteer',           state: 'Anambra',    lga: 'Onitsha',   electionId: 'EL-2026-SEN-AN', status: 'in-progress', progress: 40,  session: 'Cohort 12 · Feb 8',  attended: true,  },
  { id: 'TR-606', name: 'David Akpan',      email: 'david.akpan@gmail.com',      role: 'LGA Coordinator',     state: 'Akwa Ibom',  lga: 'Uyo',       electionId: 'EL-2027-PRES',   status: 'not-started', progress: 0,   session: 'Cohort 13 · Feb 22', attended: false, },
  { id: 'TR-607', name: 'Esther John',      email: 'esther.john@gmail.com',      role: 'Volunteer',           state: 'Plateau',    lga: 'Jos North', electionId: 'EL-2027-PRES',   status: 'not-started', progress: 0,   session: 'Cohort 13 · Feb 22', attended: false, },
  { id: 'TR-608', name: 'Ibrahim Sani',     email: 'ibrahim.sani@gmail.com',     role: 'Ward Coordinator',    state: 'Kano',       lga: 'Nassarawa', electionId: 'EL-2026-GOV-KN', status: 'in-progress', progress: 80,  session: 'Cohort 12 · Feb 8',  attended: true,  },
  { id: 'TR-609', name: 'Patience Effiong', email: 'patience.e@gmail.com',       role: 'Eyewitness Reporter', state: 'Rivers',     lga: 'Port Harcourt', electionId: 'EL-2027-PRES', status: 'completed', progress: 100, session: 'Cohort 12 · Feb 8',  attended: true,  completedOn: 'Feb 12' },
  { id: 'TR-610', name: 'Yakubu Danladi',   email: 'yakubu.d@gmail.com',         role: 'LGA Coordinator',     state: 'Kaduna',     lga: 'Zaria',     electionId: 'EL-2027-PRES',   status: 'completed',   progress: 100, session: 'Cohort 12 · Feb 8',  attended: true,  completedOn: 'Feb 12' },
  { id: 'TR-611', name: 'Folake Bello',     email: 'folake.bello@gmail.com',     role: 'State Coordinator',   state: 'Oyo',        lga: 'Ibadan North', electionId: 'EL-2027-PRES', status: 'completed', progress: 100, session: 'Cohort 11 · Jan 28', attended: true, completedOn: 'Feb 2' },
  { id: 'TR-612', name: 'Emeka Nwankwo',    email: 'emeka.nwankwo@gmail.com',    role: 'Eyewitness Reporter', state: 'Enugu',      lga: 'Enugu North', electionId: 'EL-2027-PRES', status: 'requested', progress: 0, session: '—', attended: false, requestedOn: 'Feb 13' },
  { id: 'TR-613', name: 'Halima Yusuf',     email: 'halima.yusuf@gmail.com',     role: 'Volunteer',           state: 'Borno',      lga: 'Maiduguri', electionId: 'EL-2027-PRES',   status: 'requested',   progress: 0,   session: '—',                  attended: false, requestedOn: 'Feb 13' },
  { id: 'TR-614', name: 'Tunde Bakare',     email: 'tunde.bakare@gmail.com',     role: 'Ward Coordinator',    state: 'Lagos',      lga: 'Ikeja',     electionId: 'EL-2026-GOV-LA', status: 'requested',   progress: 0,   session: '—',                  attended: false, requestedOn: 'Feb 12' },
  { id: 'TR-615', name: 'Aisha Garba',      email: 'aisha.garba@gmail.com',      role: 'Admin',               state: 'FCT - Abuja',lga: 'Municipal', electionId: 'EL-2027-PRES',   status: 'not-started', progress: 10,  session: 'Cohort 13 · Feb 22', attended: false, },
  { id: 'TR-616', name: 'Samuel Oluwole',   email: 'samuel.o@gmail.com',         role: 'Eyewitness Reporter', state: 'Ondo',       lga: 'Akure South', electionId: 'EL-2027-PRES', status: 'in-progress', progress: 55, session: 'Cohort 12 · Feb 8', attended: true, },
];

/** Resolve an assigned election's display name from its id. */
export function electionName(id: string): string {
  return ELECTIONS.find(e => e.id === id)?.name ?? id;
}

/* ─── Elections ─────────────────────────────────────────────────────────── */
export interface ElectionItem {
  id: string;
  name: string;
  type: 'Presidential' | 'Governorship' | 'Senatorial' | 'House of Reps' | 'State Assembly' | 'LG Chairmanship';
  date: string;
  state: string;
  status: 'upcoming' | 'active' | 'collation' | 'concluded';
  pollingUnits: number;
  registeredVoters: string;
  constituency?: {
    id: string;
    code: string;
    name: string;
    level: 'senatorial' | 'federal' | 'state_assembly';
  } | null;
}

/* dates stored ISO (YYYY-MM-DD) so the create/edit form can use a native date input */
export const ELECTIONS: ElectionItem[] = [
  { id: 'EL-2026-GOV-LA', name: 'Lagos State Governorship 2026',     type: 'Governorship',   date: '2026-02-15', state: 'Lagos',     status: 'active',    pollingUnits: 13325, registeredVoters: '7.06M' },
  { id: 'EL-2026-GOV-OG', name: 'Ogun State Governorship 2026',      type: 'Governorship',   date: '2026-02-15', state: 'Ogun',      status: 'active',    pollingUnits: 5263,  registeredVoters: '2.69M' },
  { id: 'EL-2026-GOV-KN', name: 'Kano State Governorship 2026',      type: 'Governorship',   date: '2026-02-15', state: 'Kano',      status: 'collation', pollingUnits: 11222, registeredVoters: '5.92M' },
  { id: 'EL-2026-SEN-AN', name: 'Anambra Senatorial By-election',    type: 'Senatorial',     date: '2026-03-02', state: 'Anambra',   status: 'upcoming',  pollingUnits: 5720,  registeredVoters: '2.46M' },
  { id: 'EL-2027-PRES',   name: '2027 Presidential Election',        type: 'Presidential',   date: '2027-02-13', state: 'National',  status: 'upcoming',  pollingUnits: 176846,registeredVoters: '93.4M' },
  { id: 'EL-2025-PRES',   name: 'Presidential Election 2025',        type: 'Presidential',   date: '2025-02-25', state: 'National',  status: 'concluded', pollingUnits: 176846,registeredVoters: '93.4M' },
  { id: 'EL-2024-GOV-ED', name: 'Edo State Governorship 2024',       type: 'Governorship',   date: '2024-09-21', state: 'Edo',       status: 'concluded', pollingUnits: 4519,  registeredVoters: '2.63M' },
  { id: 'EL-2024-GOV-ON', name: 'Ondo State Governorship 2024',      type: 'Governorship',   date: '2024-11-16', state: 'Ondo',      status: 'concluded', pollingUnits: 3933,  registeredVoters: '2.05M' },
];

export const ELECTION_STATUS_META: Record<ElectionItem['status'], { label: string; cls: string }> = {
  upcoming:  { label: 'Upcoming',  cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  active:    { label: 'Active',    cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  collation: { label: 'Collation',cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  concluded: { label: 'Concluded',cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

/** Lifecycle grouping the admin filters by: ongoing = active|collation, upcoming, past = concluded */
export type ElectionPhase = 'ongoing' | 'upcoming' | 'past';
export function electionPhase(status: ElectionItem['status']): ElectionPhase {
  if (status === 'concluded') return 'past';
  if (status === 'upcoming') return 'upcoming';
  return 'ongoing';
}

export const ELECTION_TYPES: ElectionItem['type'][] = [
  'Presidential', 'Governorship', 'Senatorial', 'House of Reps', 'State Assembly', 'LG Chairmanship',
];

/** Nigeria's 36 states + FCT, with "National" for country-wide (e.g. presidential) elections */
export const NIGERIA_STATES: string[] = [
  'National',
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
];

/** Deterministic date formatter (no locale/Date — avoids SSR/client hydration drift) */
const ELECTION_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtElectionDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso || '—';
  return `${ELECTION_MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
}

/* ─── Political parties ──────────────────────────────────────────────────── */
export type PartyStatus = 'active' | 'pending' | 'suspended';

export interface PartyItem {
  id: string;
  code: string;          // acronym, e.g. APC
  name: string;
  color: string;         // brand colour (hex)
  email: string;
  phone: string;
  logoUrl?: string;
  status: PartyStatus;
  coordinatorName?: string;
  coordinatorEmail?: string;
  coordinatorPhone?: string;
  elections: string[];   // election ids the party is contesting
  candidates: number;
}

export const PARTY_STATUS_META: Record<PartyStatus, { label: string; cls: string }> = {
  active:    { label: 'Active',    cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  pending:   { label: 'Pending',   cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  suspended: { label: 'Suspended', cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

export const PARTIES: PartyItem[] = [
  { id: 'PTY-A',    code: 'A',    name: 'Accord',                          color: '#FFBF00', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/A.jpg',     email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-AA',   code: 'AA',   name: 'Action Alliance',                 color: '#0096FF', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/AA.jpg',    email: 'info@aa.ng',         phone: '+234 808 343 9090', status: 'pending', elections: [], candidates: 3 },
  { id: 'PTY-ADP',  code: 'ADP',  name: 'Action Democratic Party',         color: '#0000FF', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/ADP.png',   email: 'info@adp.ng',        phone: '+234 809 121 5656', status: 'pending', elections: [], candidates: 4 },
  { id: 'PTY-APP',  code: 'APP',  name: 'Action Peoples Party',            color: '#A52A2A', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/APP.png',   email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-AAC',  code: 'AAC',  name: 'African Action Congress',         color: '#6E260E', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/AAC.jpg',   email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-ADC',  code: 'ADC',  name: 'African Democratic Congress',     color: '#50C878', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/ADC.jpg',   email: 'info@adc.ng',        phone: '+234 802 333 7788', status: 'active',  coordinatorName: 'Mrs. Ngozi Eze',           coordinatorEmail: 'ngozi.eze@adc.ng',          coordinatorPhone: '+234 802 333 7788', elections: ['EL-2027-PRES'], candidates: 9 },
  { id: 'PTY-APC',  code: 'APC',  name: 'All Progressives Congress',       color: '#4169E1', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/apclogo.jpg', email: 'info@apc.ng',      phone: '+234 809 123 4567', status: 'active',  coordinatorName: 'Dr. Ahmed Bello',          coordinatorEmail: 'ahmed.bello@apc.ng',        coordinatorPhone: '+234 801 234 5678', elections: ['EL-2027-PRES', 'EL-2026-GOV-LA', 'EL-2026-GOV-OG', 'EL-2026-GOV-KN', 'EL-2025-PRES'], candidates: 36 },
  { id: 'PTY-APGA', code: 'APGA', name: 'All Progressives Grand Alliance', color: '#FFC000', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/APGA.jpg',  email: 'info@apga.ng',       phone: '+234 803 444 5566', status: 'active',  coordinatorName: 'Mr. Emeka Nwosu',          coordinatorEmail: 'emeka.nwosu@apga.ng',       coordinatorPhone: '+234 803 444 5566', elections: ['EL-2026-SEN-AN', 'EL-2027-PRES'], candidates: 12 },
  { id: 'PTY-APM',  code: 'APM',  name: 'Allied Peoples Movement',         color: '#088F8F', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/APM.jpg',   email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-BP',   code: 'BP',   name: 'Boot Party',                      color: '#32CD32', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2019/09/BootParty.jpg', email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-LP',   code: 'LP',   name: 'Labour Party',                    color: '#228B22', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/LP.jpg',    email: 'info@labourparty.ng',phone: '+234 805 555 7890', status: 'active',  coordinatorName: 'Prof. Chioma Okwu',        coordinatorEmail: 'chioma.okwu@labourparty.ng',coordinatorPhone: '+234 803 456 7890', elections: ['EL-2027-PRES', 'EL-2026-GOV-LA', 'EL-2025-PRES'], candidates: 29 },
  { id: 'PTY-NRM',  code: 'NRM',  name: 'National Rescue Movement',        color: '#800000', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/NRM.png',   email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-NNPP', code: 'NNPP', name: 'New Nigeria Peoples Party',       color: '#DC143C', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/WhatsApp-Image-2024-08-12-at-5.01.39-PM.jpeg', email: 'info@nnpp.ng', phone: '+234 806 222 1133', status: 'active',  coordinatorName: 'Alhaji Musa Sani',         coordinatorEmail: 'musa.sani@nnpp.ng',         coordinatorPhone: '+234 808 222 1133', elections: ['EL-2027-PRES', 'EL-2026-GOV-KN'], candidates: 18 },
  { id: 'PTY-PDP',  code: 'PDP',  name: 'Peoples Democratic Party',        color: '#8B0000', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/PDP.jpg',   email: 'contact@pdp.ng',     phone: '+234 807 987 6543', status: 'active',  coordinatorName: 'Chief Adebayo Adebawale',  coordinatorEmail: 'adebayo.adebawale@pdp.ng',  coordinatorPhone: '+234 802 345 6789', elections: ['EL-2027-PRES', 'EL-2026-GOV-LA', 'EL-2026-GOV-OG', 'EL-2025-PRES'], candidates: 34 },
  { id: 'PTY-PRP',  code: 'PRP',  name: 'Peoples Redemption Party',        color: '#1B1212', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/WhatsApp-Image-2024-08-12-at-5.01.40-PM-1.jpeg', email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-SDP',  code: 'SDP',  name: 'Social Democratic Party',         color: '#CC5500', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/SDP.png',   email: 'info@sdp.ng',        phone: '+234 805 678 1212', status: 'active',  coordinatorName: 'Dr. Tunde Bakare',         coordinatorEmail: 'tunde.bakare@sdp.ng',       coordinatorPhone: '+234 805 678 1212', elections: ['EL-2026-GOV-OG'], candidates: 7 },
  { id: 'PTY-YPP',  code: 'YPP',  name: 'Young Progressive Party',         color: '#FFC000', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2021/04/YPP-Logo.jpeg', email: 'info@ypp.ng',      phone: '+234 807 909 3434', status: 'active',  coordinatorName: 'Miss Aisha Bello',         coordinatorEmail: 'aisha.bello@ypp.ng',        coordinatorPhone: '+234 807 909 3434', elections: ['EL-2026-SEN-AN'], candidates: 5 },
  { id: 'PTY-YP',   code: 'YP',   name: 'Youth Party',                     color: '#023020', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2023/07/Screenshot-2023-07-12-at-4.33.10-PM.png', email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
  { id: 'PTY-ZLP',  code: 'ZLP',  name: 'Zenith Labour Party',             color: '#FFA500', logoUrl: 'https://inecnigeria.org/wp-content/uploads/2018/10/ZLP.jpg',   email: '', phone: '', status: 'active',  elections: [], candidates: 0 },
];

/* ─── Candidates ────────────────────────────────────────────────────────── */
export type CandidateStatus = 'approved' | 'pending' | 'rejected';

export const CANDIDATE_STATUS_META: Record<CandidateStatus, { label: string; cls: string }> = {
  approved: { label: 'Approved', cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  pending:  { label: 'Pending',  cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  rejected: { label: 'Rejected', cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

export const CANDIDATE_POSITIONS = [
  'President', 'Governor', 'Senator', 'House of Reps', 'House of Assembly', 'Chairman', 'Councillor',
] as const;

export interface CandidateItem {
  id: string;
  name: string;
  age?: number;
  gender?: 'Male' | 'Female';
  qualification?: string;
  deputyName?: string;
  deputyAge?: number;
  deputyGender?: 'Male' | 'Female';
  deputyQualification?: string;
  party: string;        // party acronym/code
  position: string;
  region: string;       // region / constituency
  state: string;
  election: string;     // election id
  status: CandidateStatus;
  votes?: number;
  imageUrl?: string;
}

export const CANDIDATES: CandidateItem[] = [
  { id: 'CN-001', name: 'Babajide Sanwo-Olu',     age: 60, gender: 'Male',   qualification: 'B.Sc, MBA',        deputyName: 'Obafemi Hamzat',     deputyAge: 60, deputyGender: 'Male',   deputyQualification: 'B.Sc, M.Sc, PhD', party: 'APC',  position: 'Governor',  region: 'Lagos',         state: 'Lagos',   election: 'EL-2026-GOV-LA', status: 'approved', imageUrl: undefined },
  { id: 'CN-002', name: 'Gbadebo Rhodes-Vivour',  age: 41, gender: 'Male',   qualification: 'B.Arch, M.Sc',     deputyName: 'Islamiyat Oyefusi',  deputyAge: 47, deputyGender: 'Female', deputyQualification: 'B.Sc, MBA',       party: 'LP',   position: 'Governor',  region: 'Lagos',         state: 'Lagos',   election: 'EL-2026-GOV-LA', status: 'approved' },
  { id: 'CN-003', name: 'Abdul-Azeez Adediran',   age: 51, gender: 'Male',   qualification: 'B.Sc, MBA',        deputyName: 'Funke Akindele',     deputyAge: 47, deputyGender: 'Female', deputyQualification: 'B.A, HND',        party: 'PDP',  position: 'Governor',  region: 'Lagos',         state: 'Lagos',   election: 'EL-2026-GOV-LA', status: 'approved' },
  { id: 'CN-004', name: 'Dapo Abiodun',           age: 64, gender: 'Male',   qualification: 'B.Sc Accounting',  deputyName: 'Noimot Salako-Oyedele', deputyAge: 60, deputyGender: 'Female', deputyQualification: 'B.Sc, FNSE',   party: 'APC',  position: 'Governor',  region: 'Ogun',          state: 'Ogun',    election: 'EL-2026-GOV-OG', status: 'approved' },
  { id: 'CN-005', name: 'Ladi Adebutu',           age: 58, gender: 'Male',   qualification: 'B.Sc, MBA',        deputyName: 'Adekunle Akinlade',  deputyAge: 52, deputyGender: 'Male',   deputyQualification: 'B.Eng',           party: 'PDP',  position: 'Governor',  region: 'Ogun',          state: 'Ogun',    election: 'EL-2026-GOV-OG', status: 'approved' },
  { id: 'CN-006', name: 'Abba Kabir Yusuf',       age: 59, gender: 'Male',   qualification: 'B.Eng, M.Sc',      deputyName: 'Aminu Abdussalam',   deputyAge: 55, deputyGender: 'Male',   deputyQualification: 'B.A, M.A',        party: 'NNPP', position: 'Governor',  region: 'Kano',          state: 'Kano',    election: 'EL-2026-GOV-KN', status: 'approved' },
  { id: 'CN-007', name: 'Nasir Gawuna',           age: 57, gender: 'Male',   qualification: 'B.Sc, PhD',        deputyName: 'Murtala Sule Garo',  deputyAge: 54, deputyGender: 'Male',   deputyQualification: 'B.Sc, M.Sc',      party: 'APC',  position: 'Governor',  region: 'Kano',          state: 'Kano',    election: 'EL-2026-GOV-KN', status: 'pending' },
  { id: 'CN-008', name: 'Chukwuma Soludo',        age: 64, gender: 'Male',   qualification: 'B.Sc, M.Sc, PhD',  party: 'APGA', position: 'Senator',   region: 'Anambra South', state: 'Anambra', election: 'EL-2026-SEN-AN', status: 'pending' },
  { id: 'CN-009', name: 'Bola Ahmed Tinubu',      age: 73, gender: 'Male',   qualification: 'B.Sc Accounting',  deputyName: 'Kashim Shettima',    deputyAge: 59, deputyGender: 'Male',   deputyQualification: 'B.Sc, M.Sc',      party: 'APC',  position: 'President', region: 'National',      state: 'National', election: 'EL-2027-PRES',   status: 'approved' },
  { id: 'CN-010', name: 'Atiku Abubakar',         age: 79, gender: 'Male',   qualification: 'Diploma in Law',   deputyName: 'Ifeanyi Okowa',      deputyAge: 63, deputyGender: 'Male',   deputyQualification: 'DVM',             party: 'PDP',  position: 'President', region: 'National',      state: 'National', election: 'EL-2027-PRES',   status: 'approved' },
  { id: 'CN-011', name: 'Peter Obi',              age: 64, gender: 'Male',   qualification: 'B.A, MBA',         deputyName: 'Yusuf Datti Baba-Ahmed', deputyAge: 56, deputyGender: 'Male', deputyQualification: 'B.Sc, M.Sc, PhD', party: 'LP',   position: 'President', region: 'National',      state: 'National', election: 'EL-2027-PRES',   status: 'approved' },
  { id: 'CN-012', name: 'Rabiu Kwankwaso',        age: 68, gender: 'Male',   qualification: 'B.Eng, M.Sc, PhD', deputyName: 'Isaac Idahosa',      deputyAge: 66, deputyGender: 'Male',   deputyQualification: 'B.A, M.A',        party: 'NNPP', position: 'President', region: 'National',      state: 'National', election: 'EL-2027-PRES',   status: 'pending' },
];

/* ─── Election result batches (two-key bulk publish) ────────────────────── */
export interface ResultBatch {
  id: string;
  election: string;
  level: string;
  unitsCollated: number;
  unitsTotal: number;
  leading: string;
  status: 'draft' | 'in-review' | 'pending-publish' | 'published';
  submittedBy: string;
}
export const RESULT_BATCHES: ResultBatch[] = [
  { id: 'RB-901', election: 'Lagos Gov 2026',   level: 'Ikeja LGA',       unitsCollated: 480,  unitsTotal: 512,   leading: 'APC',  status: 'in-review',       submittedBy: 'COR-24' },
  { id: 'RB-902', election: 'Lagos Gov 2026',   level: 'Eti-Osa LGA',     unitsCollated: 610,  unitsTotal: 610,   leading: 'LP',   status: 'pending-publish', submittedBy: 'ERR-11' },
  { id: 'RB-903', election: 'Kano Gov 2026',    level: 'Nassarawa LGA',   unitsCollated: 388,  unitsTotal: 402,   leading: 'NNPP', status: 'in-review',       submittedBy: 'COR-24' },
  { id: 'RB-904', election: 'Ogun Gov 2026',    level: 'Abeokuta South',  unitsCollated: 295,  unitsTotal: 410,   leading: 'APC',  status: 'draft',           submittedBy: 'COR-24' },
  { id: 'RB-905', election: 'Lagos Gov 2026',   level: 'Surulere LGA',    unitsCollated: 533,  unitsTotal: 533,   leading: 'LP',   status: 'published',       submittedBy: 'ERR-11' },
];

/* ─── Polling-unit result review (multi eyewitness submissions) ─────────── */
export const RESULT_PARTIES = ['APC', 'PDP', 'LP', 'NNPP'] as const;
export type PartyKey = typeof RESULT_PARTIES[number];
export type PartyVotes = Record<PartyKey, number>;

export const PARTY_COLOR: Record<PartyKey, string> = {
  APC: '#4169E1', PDP: '#8B0000', LP: '#228B22', NNPP: '#DC143C',
};
export const PARTY_NAME: Record<PartyKey, string> = {
  APC: 'All Progressives Congress', PDP: 'Peoples Democratic Party',
  LP: 'Labour Party', NNPP: 'New Nigeria Peoples Party',
};

export type SubmissionStatus = 'pending' | 'verified' | 'rejected';

export type DocType = 'BVAS' | 'EC8A';

export const RESULT_DOC_IMAGE: Record<DocType, string> = {
  BVAS: '/documents/bvas-accredited.png',
  EC8A: '/documents/ec8a-form.png',
};
export const DOC_LABEL: Record<DocType, string> = {
  BVAS: 'BVAS Accreditation Screen',
  EC8A: 'INEC EC8A Form',
};

export interface SubmissionDoc {
  type: DocType;
  label: string;
  fileName: string;
  caption: string;
  image: string;
}

/** Build a report's required EC8A evidence and optional BVAS evidence. */
export const mkDocs = (puCode: string, accredited: number, includeBvas = true): SubmissionDoc[] => [
  {
    type: 'EC8A',
    label: DOC_LABEL.EC8A,
    fileName: `EC8A_${puCode}.jpg`,
    caption: `Signed Form EC8A — Statement of Result of Poll at ${puCode}.`,
    image: RESULT_DOC_IMAGE.EC8A,
  },
  ...(includeBvas ? [{
    type: 'BVAS' as const,
    label: DOC_LABEL.BVAS,
    fileName: `BVAS_${puCode}.jpg`,
    caption: `BVAS machine summary screen showing ${accredited.toLocaleString()} accredited voters at ${puCode}.`,
    image: RESULT_DOC_IMAGE.BVAS,
  }] : []),
];

export interface EyewitnessSubmission {
  id: string;
  reporter: string;
  reporterId: string;
  submittedAt: string;
  accredited: number;
  rejectedBallots: number;
  votes: PartyVotes;
  documents: SubmissionDoc[];
  status: SubmissionStatus;
}

export type PuResultStatus = 'pending' | 'verified' | 'published';
export type ElectionType = 'Presidential' | 'Gubernatorial' | 'Senatorial' | 'House of Reps' | 'State Assembly';

export interface PuResult {
  id: string;
  election: string;
  electionType: ElectionType;
  electionStatus: 'Ongoing' | 'Concluded';
  state: string;
  lga: string;
  ward: string;
  puCode: string;
  puName: string;
  registered: number;
  accredited: number;
  validVotes: number;
  rejectedVotes: number;
  discrepancy: boolean;
  lastUpdated: string;
  status: PuResultStatus;
  submissions: EyewitnessSubmission[];
}

export const subTotal = (s: EyewitnessSubmission): number => s.votes.APC + s.votes.PDP + s.votes.LP + s.votes.NNPP;

/* ─── Official INEC IReV Form EC8A (downloaded from the IReV portal) ────── */
export interface IrevRecord {
  puCode: string;
  votes: PartyVotes;
  accredited: number;
  rejectedBallots: number;
  fileName: string;
  downloadedAt: string;
  image: string;
  caption: string;
}

const mkIrev = (puCode: string, votes: PartyVotes, accredited: number, rejectedBallots: number, downloadedAt: string): IrevRecord => ({
  puCode, votes, accredited, rejectedBallots, downloadedAt,
  fileName: `IReV_EC8A_${puCode}.pdf`,
  image: RESULT_DOC_IMAGE.EC8A,
  caption: `Official Form EC8A for ${puCode} as downloaded from the INEC IReV portal. Use it to cross-check every eyewitness submission.`,
});

/** Official IReV EC8A per polling unit, keyed by puCode. Static reference data (not editable by admins). */
export const IREV_EC8A: Record<string, IrevRecord> = {
  PU001: mkIrev('PU001', { APC: 245, PDP: 123, LP: 50, NNPP: 17 }, 520, 10, '28/02/2027, 15:02'),
  PU002: mkIrev('PU002', { APC: 90, PDP: 70, LP: 200, NNPP: 15 }, 420, 3, '28/02/2027, 15:41'),
  PU003: mkIrev('PU003', { APC: 180, PDP: 95, LP: 40, NNPP: 250 }, 595, 12, '28/02/2027, 17:05'),
  PU004: mkIrev('PU004', { APC: 150, PDP: 210, LP: 40, NNPP: 0 }, 410, 8, '21/09/2026, 18:00'),
  PU005: mkIrev('PU005', { APC: 120, PDP: 300, LP: 80, NNPP: 10 }, 540, 7, '28/02/2027, 16:32'),
  PU006: mkIrev('PU006', { APC: 320, PDP: 180, LP: 150, NNPP: 15 }, 750, 12, '28/02/2027, 14:44'),
  PU007: mkIrev('PU007', { APC: 80, PDP: 60, LP: 210, NNPP: 10 }, 380, 3, '28/02/2027, 17:01'),
  PU009: mkIrev('PU009', { APC: 280, PDP: 200, LP: 150, NNPP: 10 }, 690, 9, '28/02/2027, 14:38'),
  PU011: mkIrev('PU011', { APC: 190, PDP: 120, LP: 60, NNPP: 10 }, 398, 3, '28/02/2027, 16:48'),
};

export const PU_RESULTS: PuResult[] = [
  {
    id: 'PR-1001', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Ongoing',
    state: 'Lagos', lga: 'Ikeja', ward: 'Ward 1', puCode: 'PU001', puName: 'Ungwar Sarki Open Space',
    registered: 920, accredited: 520, validVotes: 435, rejectedVotes: 10, discrepancy: true,
    lastUpdated: '28/02/2027, 14:30', status: 'pending',
    submissions: [
      { id: 'SUB-001', reporter: 'John Adebayo',  reporterId: 'EWR-2027-0001', submittedAt: '28/02/2027, 14:30', accredited: 520, rejectedBallots: 10, votes: { APC: 245, PDP: 123, LP: 50, NNPP: 17 }, documents: mkDocs('PU001', 520), status: 'pending' },
      { id: 'SUB-002', reporter: 'Mary Okafor',   reporterId: 'EWR-2027-0002', submittedAt: '28/02/2027, 14:35', accredited: 518, rejectedBallots: 12, votes: { APC: 240, PDP: 125, LP: 55, NNPP: 15 }, documents: mkDocs('PU001', 518), status: 'pending' },
      { id: 'SUB-003', reporter: 'Peter Eze',     reporterId: 'EWR-2027-0003', submittedAt: '28/02/2027, 14:40', accredited: 522, rejectedBallots: 9,  votes: { APC: 248, PDP: 118, LP: 52, NNPP: 17 }, documents: mkDocs('PU001', 522), status: 'pending' },
    ],
  },
  {
    id: 'PR-1002', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Ongoing',
    state: 'Lagos', lga: 'Surulere', ward: 'Ward 3', puCode: 'PU002', puName: 'Aguda Primary School',
    registered: 820, accredited: 420, validVotes: 375, rejectedVotes: 3, discrepancy: false,
    lastUpdated: '28/02/2027, 15:20', status: 'verified',
    submissions: [
      { id: 'SUB-004', reporter: 'Ngozi Obi',     reporterId: 'EWR-2027-0004', submittedAt: '28/02/2027, 15:10', accredited: 420, rejectedBallots: 3, votes: { APC: 90, PDP: 70, LP: 200, NNPP: 15 }, documents: mkDocs('PU002', 420), status: 'verified' },
      { id: 'SUB-005', reporter: 'Bashir Lawal',  reporterId: 'EWR-2027-0005', submittedAt: '28/02/2027, 15:18', accredited: 420, rejectedBallots: 3, votes: { APC: 92, PDP: 70, LP: 198, NNPP: 15 }, documents: mkDocs('PU002', 420), status: 'verified' },
    ],
  },
  {
    id: 'PR-1003', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Ongoing',
    state: 'Kano', lga: 'Kano Municipal', ward: 'Ward 2', puCode: 'PU003', puName: 'Gwammaja Mosque Square',
    registered: 1200, accredited: 595, validVotes: 565, rejectedVotes: 12, discrepancy: true,
    lastUpdated: '28/02/2027, 16:45', status: 'pending',
    submissions: [
      { id: 'SUB-006', reporter: 'Halima Yusuf',  reporterId: 'EWR-2027-0006', submittedAt: '28/02/2027, 16:30', accredited: 595, rejectedBallots: 12, votes: { APC: 180, PDP: 95, LP: 40, NNPP: 250 }, documents: mkDocs('PU003', 595), status: 'verified' },
      { id: 'SUB-007', reporter: 'Sadiq Bello',   reporterId: 'EWR-2027-0007', submittedAt: '28/02/2027, 16:44', accredited: 590, rejectedBallots: 14, votes: { APC: 205, PDP: 90, LP: 38, NNPP: 232 }, documents: mkDocs('PU003', 590), status: 'pending' },
    ],
  },
  {
    id: 'PR-1004', election: '2026 Edo Gubernatorial Election', electionType: 'Gubernatorial', electionStatus: 'Concluded',
    state: 'Edo', lga: 'Oredo', ward: 'Ward 1', puCode: 'PU004', puName: 'Benin City Town Hall',
    registered: 760, accredited: 410, validVotes: 392, rejectedVotes: 8, discrepancy: true,
    lastUpdated: '21/09/2026, 17:30', status: 'verified',
    submissions: [
      { id: 'SUB-008', reporter: 'Osaze Igbinedion', reporterId: 'EWR-2026-0008', submittedAt: '21/09/2026, 17:10', accredited: 410, rejectedBallots: 8,  votes: { APC: 150, PDP: 210, LP: 40, NNPP: 0 }, documents: mkDocs('PU004', 410), status: 'verified' },
      { id: 'SUB-009', reporter: 'Grace Edeki',      reporterId: 'EWR-2026-0009', submittedAt: '21/09/2026, 17:28', accredited: 405, rejectedBallots: 11, votes: { APC: 168, PDP: 198, LP: 39, NNPP: 0 }, documents: mkDocs('PU004', 405), status: 'rejected' },
    ],
  },
  {
    id: 'PR-1005', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Ongoing',
    state: 'Rivers', lga: 'Port Harcourt', ward: 'Ward 2', puCode: 'PU005', puName: 'Diobu Market Square',
    registered: 980, accredited: 540, validVotes: 510, rejectedVotes: 7, discrepancy: false,
    lastUpdated: '28/02/2027, 16:15', status: 'pending',
    submissions: [
      { id: 'SUB-010', reporter: 'Tamuno Briggs',  reporterId: 'EWR-2027-0010', submittedAt: '28/02/2027, 16:05', accredited: 540, rejectedBallots: 7, votes: { APC: 120, PDP: 300, LP: 80, NNPP: 10 }, documents: mkDocs('PU005', 540), status: 'pending' },
      { id: 'SUB-011', reporter: 'Ibrahim Musa',   reporterId: 'EWR-2027-0011', submittedAt: '28/02/2027, 16:14', accredited: 540, rejectedBallots: 7, votes: { APC: 120, PDP: 300, LP: 80, NNPP: 10 }, documents: mkDocs('PU005', 540), status: 'pending' },
    ],
  },
  {
    id: 'PR-1006', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Ongoing',
    state: 'Lagos', lga: 'Alimosho', ward: 'Ward 5', puCode: 'PU006', puName: 'Egbeda Community Centre',
    registered: 1150, accredited: 750, validVotes: 665, rejectedVotes: 12, discrepancy: true,
    lastUpdated: '28/02/2027, 14:15', status: 'pending',
    submissions: [
      { id: 'SUB-012', reporter: 'Funke Adeyemi',  reporterId: 'EWR-2027-0012', submittedAt: '28/02/2027, 14:00', accredited: 750, rejectedBallots: 12, votes: { APC: 320, PDP: 180, LP: 150, NNPP: 15 }, documents: mkDocs('PU006', 750), status: 'verified' },
      { id: 'SUB-013', reporter: 'Chidi Nwankwo',  reporterId: 'EWR-2027-0013', submittedAt: '28/02/2027, 14:08', accredited: 748, rejectedBallots: 13, votes: { APC: 300, PDP: 175, LP: 175, NNPP: 14 }, documents: mkDocs('PU006', 748), status: 'pending' },
      { id: 'SUB-014', reporter: 'Aisha Garba',    reporterId: 'EWR-2027-0014', submittedAt: '28/02/2027, 14:14', accredited: 752, rejectedBallots: 11, votes: { APC: 318, PDP: 190, LP: 148, NNPP: 12 }, documents: mkDocs('PU006', 752), status: 'pending' },
    ],
  },
  {
    id: 'PR-1007', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Concluded',
    state: 'Lagos', lga: 'Lagos Island', ward: 'Ward 2', puCode: 'PU007', puName: 'Marina Central School',
    registered: 680, accredited: 380, validVotes: 360, rejectedVotes: 3, discrepancy: false,
    lastUpdated: '28/02/2027, 16:45', status: 'published',
    submissions: [
      { id: 'SUB-015', reporter: 'Emeka Obiora',   reporterId: 'EWR-2027-0015', submittedAt: '28/02/2027, 16:30', accredited: 380, rejectedBallots: 3, votes: { APC: 80, PDP: 60, LP: 210, NNPP: 10 }, documents: mkDocs('PU007', 380), status: 'verified' },
    ],
  },
  {
    id: 'PR-1008', election: '2027 Presidential Election', electionType: 'Presidential', electionStatus: 'Ongoing',
    state: 'FCT', lga: 'AMAC', ward: 'Ward 1', puCode: 'PU009', puName: 'Garki Area 1 Pavilion',
    registered: 1050, accredited: 690, validVotes: 640, rejectedVotes: 9, discrepancy: true,
    lastUpdated: '28/02/2027, 14:15', status: 'pending',
    submissions: [
      { id: 'SUB-016', reporter: 'Daniel Okon',    reporterId: 'EWR-2027-0016', submittedAt: '28/02/2027, 14:00', accredited: 690, rejectedBallots: 9,  votes: { APC: 280, PDP: 200, LP: 150, NNPP: 10 }, documents: mkDocs('PU009', 690), status: 'pending' },
      { id: 'SUB-017', reporter: 'Zainab Aliyu',   reporterId: 'EWR-2027-0017', submittedAt: '28/02/2027, 14:09', accredited: 685, rejectedBallots: 11, votes: { APC: 270, PDP: 230, LP: 140, NNPP: 10 }, documents: mkDocs('PU009', 685), status: 'pending' },
      { id: 'SUB-018', reporter: 'Victor Ekanem',  reporterId: 'EWR-2027-0018', submittedAt: '28/02/2027, 14:15', accredited: 692, rejectedBallots: 8,  votes: { APC: 282, PDP: 198, LP: 160, NNPP: 0 }, documents: mkDocs('PU009', 692), status: 'pending' },
    ],
  },
  {
    id: 'PR-1009', election: '2027 Lagos Senatorial Election', electionType: 'Senatorial', electionStatus: 'Concluded',
    state: 'Lagos', lga: 'Badagry', ward: 'Ward 2', puCode: 'PU011', puName: 'Badagry Grammar School',
    registered: 756, accredited: 398, validVotes: 380, rejectedVotes: 3, discrepancy: false,
    lastUpdated: '28/02/2027, 16:30', status: 'published',
    submissions: [
      { id: 'SUB-019', reporter: 'Yetunde Cole',   reporterId: 'EWR-2027-0019', submittedAt: '28/02/2027, 16:20', accredited: 398, rejectedBallots: 3, votes: { APC: 190, PDP: 120, LP: 60, NNPP: 10 }, documents: mkDocs('PU011', 398), status: 'verified' },
    ],
  },
];

/* ─── Tasks ─────────────────────────────────────────────────────────────── */
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'active' | 'in-progress' | 'completed' | 'archived';

export const TASK_CATEGORIES = [
  'Authentication', 'Documentation', 'Equipment', 'Accreditation',
  'Security', 'Results', 'Compliance', 'Logistics', 'Training',
] as const;
export type TaskCategory = typeof TASK_CATEGORIES[number];

export const TASK_PRIORITY_META: Record<TaskPriority, { label: string; cls: string }> = {
  critical: { label: 'Critical', cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
  high:     { label: 'High',     cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  medium:   { label: 'Medium',   cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  low:      { label: 'Low',      cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

export const TASK_STATUS_META: Record<TaskStatus, { label: string; cls: string }> = {
  active:        { label: 'Active',      cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  'in-progress': { label: 'In progress', cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  completed:     { label: 'Completed',   cls: 'bg-accent/12 text-accent border border-accent/25' },
  archived:      { label: 'Archived',    cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  groups: GroupMemberType[];   // target audience segments (one or many user types)
  election: string;            // election id, or '' for general / all elections
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  created: string;             // ISO date (YYYY-MM-DD)
}
export const TASKS: TaskItem[] = [
  { id: 'TK-340', title: 'App Login Verification',            description: 'Log into the mobile application using your assigned credentials before polls open and confirm GPS access is enabled.', groups: ['Polling Unit Agents', 'Eyewitness Reporters'], election: 'EL-2027-PRES',   priority: 'high',     category: 'Authentication', status: 'active',      created: '2026-01-15' },
  { id: 'TK-341', title: 'Polling Unit Arrival Documentation', description: 'Capture a geo-tagged image of the polling unit facility upon arrival to confirm presence and setup.', groups: ['Polling Unit Agents'], election: 'EL-2027-PRES',   priority: 'high',     category: 'Documentation',  status: 'active',      created: '2026-01-15' },
  { id: 'TK-342', title: 'BVAS Machine Serial Number Capture', description: 'Photograph the BVAS machine serial number clearly for verification and post-election audit.', groups: ['Polling Unit Agents'], election: 'EL-2026-GOV-LA', priority: 'high',     category: 'Equipment',      status: 'active',      created: '2026-01-15' },
  { id: 'TK-343', title: 'Initial Accreditation Count',       description: 'Capture an image of the accredited voters count at the beginning of accreditation.', groups: ['Polling Unit Agents', 'Eyewitness Reporters'], election: 'EL-2026-GOV-LA', priority: 'high', category: 'Accreditation', status: 'in-progress', created: '2026-01-15' },
  { id: 'TK-344', title: 'Final Accreditation Count',         description: 'Capture an image of the accredited voters count at the end of accreditation before voting begins.', groups: ['Polling Unit Agents'], election: 'EL-2026-GOV-OG', priority: 'high',     category: 'Accreditation',  status: 'active',      created: '2026-01-15' },
  { id: 'TK-345', title: 'Incident Reporting',                description: 'Document any incidents including late INEC arrivals, missing materials, vote buying, ballot snatching or violence.', groups: ['Eyewitness Reporters', 'Volunteers'], election: 'EL-2027-PRES', priority: 'critical', category: 'Security',       status: 'active',      created: '2026-01-15' },
  { id: 'TK-346', title: 'Election Results Documentation',     description: 'Capture polling-unit results when collation is possible and accessible for parallel tabulation.', groups: ['Polling Unit Agents', 'State Coordinators'], election: 'EL-2026-GOV-KN', priority: 'high', category: 'Results', status: 'in-progress', created: '2026-01-15' },
  { id: 'TK-347', title: 'EC60 Form Capture',                 description: 'Photograph the INEC EC60 form mandated by the Electoral Act to be posted at polling units after counting.', groups: ['Polling Unit Agents', 'Eyewitness Reporters'], election: 'EL-2027-PRES', priority: 'critical', category: 'Compliance', status: 'active', created: '2026-01-15' },
];

/* ─── Communication: group chats, messages & broadcasts ─────────────────── */
export type CommsChannel = 'In-app' | 'Push' | 'SMS' | 'WhatsApp' | 'Email';
export const COMMS_CHANNELS: CommsChannel[] = ['In-app', 'Push', 'SMS', 'WhatsApp', 'Email'];

/** Audience segments that can be added to a group chat (single type or many) */
export const GROUP_MEMBER_TYPES = [
  'Eyewitness Reporters',
  'Volunteers',
  'State Coordinators',
  'LGA Coordinators',
  'Ward Coordinators',
  'Polling Unit Agents',
  'Party Coordinators',
  'Admin Teams',
] as const;
export type GroupMemberType = typeof GROUP_MEMBER_TYPES[number];

/** Approximate headcount per segment — used to derive group member totals */
export const MEMBER_TYPE_SIZE: Record<GroupMemberType, number> = {
  'Eyewitness Reporters': 38902,
  'Volunteers': 5120,
  'State Coordinators': 37,
  'LGA Coordinators': 774,
  'Ward Coordinators': 8809,
  'Polling Unit Agents': 24500,
  'Party Coordinators': 19,
  'Admin Teams': 16,
};

export type GroupChatStatus = 'active' | 'archived';

export const GROUP_CHAT_STATUS_META: Record<GroupChatStatus, { label: string; cls: string }> = {
  active:   { label: 'Active',   cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  archived: { label: 'Archived', cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

export interface GroupMessage {
  id: string;
  sender: string;
  body: string;
  when: string;
  kind: 'message' | 'broadcast';
  channel?: CommsChannel;
  seq?: number;                // monotonic order key for the unified history timeline
}

export interface GroupChatItem {
  id: string;
  name: string;
  description: string;
  memberTypes: string[];
  election: string;            // election id, or '' for general / cross-election
  status: GroupChatStatus;
  unread: number;
  lastMessage: string;         // relative-time label (deterministic, no Date)
  messages: GroupMessage[];
}

export const GROUP_CHATS: GroupChatItem[] = [
  {
    id: 'GC-001', name: 'National Party Coordinators',
    description: 'Communication hub for all party coordinators nationwide.',
    memberTypes: ['Party Coordinators', 'State Coordinators'], election: 'EL-2027-PRES',
    status: 'active', unread: 5, lastMessage: '2 hours ago',
    messages: [
      { id: 'GM-0011', sender: 'Chinedu Okafor', body: 'Reminder: submit your state readiness reports before Friday.', when: '2 hours ago', kind: 'message' },
      { id: 'GM-0012', sender: 'Aisha Bello', body: 'Kano report submitted ✅', when: '1 hour ago', kind: 'message' },
    ],
  },
  {
    id: 'GC-002', name: 'Polling Unit Agents Network',
    description: 'Direct communication with polling agents across all states.',
    memberTypes: ['Polling Unit Agents'], election: 'EL-2027-PRES',
    status: 'active', unread: 23, lastMessage: '1 hour ago',
    messages: [
      { id: 'GM-0021', sender: 'Results Desk', body: 'Upload result sheets immediately after collation.', when: '1 hour ago', kind: 'broadcast', channel: 'Push' },
    ],
  },
  {
    id: 'GC-003', name: 'Eyewitness Reporter Network',
    description: 'Communication channel for eyewitness reporters and the verification team.',
    memberTypes: ['Eyewitness Reporters'], election: '',
    status: 'active', unread: 8, lastMessage: '30 minutes ago',
    messages: [
      { id: 'GM-0031', sender: 'Verification Team', body: 'Great work today — 4,210 reports verified so far.', when: '30 minutes ago', kind: 'message' },
    ],
  },
  {
    id: 'GC-004', name: 'State Coordinators Hub',
    description: 'Central communication for state-level coordination.',
    memberTypes: ['State Coordinators', 'LGA Coordinators'], election: 'EL-2026-GOV-LA',
    status: 'active', unread: 2, lastMessage: '4 hours ago',
    messages: [
      { id: 'GM-0041', sender: 'Chinedu Okafor', body: 'Lagos LGAs, confirm your agent deployment counts.', when: '4 hours ago', kind: 'message' },
    ],
  },
  {
    id: 'GC-005', name: 'Lagos Volunteer Mobilisation',
    description: 'Volunteer coordination for the Lagos State governorship election.',
    memberTypes: ['Volunteers', 'Ward Coordinators'], election: 'EL-2026-GOV-LA',
    status: 'active', unread: 0, lastMessage: '6 hours ago',
    messages: [
      { id: 'GM-0051', sender: 'Volunteer Desk', body: 'Briefing holds Saturday 10AM at the Ikeja office.', when: '6 hours ago', kind: 'message' },
    ],
  },
  {
    id: 'GC-006', name: 'Emergency Response Team',
    description: 'Critical communication for emergency and security situations.',
    memberTypes: ['Admin Teams', 'LGA Coordinators'], election: '',
    status: 'active', unread: 0, lastMessage: '6 hours ago',
    messages: [
      { id: 'GM-0061', sender: 'Security Desk', body: 'All clear across monitored zones as of 6PM.', when: '6 hours ago', kind: 'message' },
    ],
  },
];

export interface BroadcastItem {
  id: string;
  title: string;
  audience: string;
  channel: CommsChannel;
  status: 'draft' | 'scheduled' | 'sent';
  reach: string;
  when: string;
  election?: string;       // election id, or undefined for general
  groups?: string[];       // target group-chat ids
  seq?: number;            // monotonic order key for the unified history timeline
}
export const BROADCASTS: BroadcastItem[] = [
  { id: 'BC-220', title: 'Close of polls reminder',        audience: 'Eyewitness Reporter Network',  channel: 'Push',     status: 'sent',      reach: '4,210', when: '10m ago',     groups: ['GC-003'] },
  { id: 'BC-221', title: 'Submit final PU results by 5PM',  audience: 'Polling Unit Agents Network',   channel: 'In-app',   status: 'sent',      reach: '24,500',when: '1h ago',      groups: ['GC-002'], election: 'EL-2027-PRES' },
  { id: 'BC-222', title: 'Volunteer briefing — Lagos',      audience: 'Lagos Volunteer Mobilisation',  channel: 'WhatsApp', status: 'scheduled', reach: '13,929',when: 'Feb 14, 8AM', groups: ['GC-005'], election: 'EL-2026-GOV-LA' },
  { id: 'BC-223', title: 'Platform maintenance window',     audience: 'Emergency Response Team',        channel: 'Email',    status: 'draft',     reach: '790',   when: '—',           groups: ['GC-006'] },
];

/* Stamp a deterministic, monotonic `seq` across all seed comms so the history
   timeline has a stable newest-first order. Runs identically on server & client. */
{
  let _s = 1;
  for (const g of GROUP_CHATS) for (const m of g.messages) m.seq = _s++;
  for (let i = BROADCASTS.length - 1; i >= 0; i--) BROADCASTS[i].seq = _s++;
}

/* ─── Donations ─────────────────────────────────────────────────────────── */
export type DonationStatus = 'settled' | 'pending' | 'refund-requested' | 'refund-approved' | 'refunded';
export type DonorType = 'Individual' | 'Organization' | 'NGO' | 'Anonymous';
export interface DonationItem {
  id: string;
  donor: string;
  donorType: DonorType;
  email: string;
  amount: number;
  method: string;           // payment gateway / method display name
  purpose: string;
  status: DonationStatus;
  date: string;
  /** donor origin — used by the Analytics & Data dashboards */
  locale: UserLocale;       // Local (Nigeria) | Diaspora
  state?: string;           // Nigerian state, when locale === 'Local'
  country?: string;         // country, when locale === 'Diaspora'
  /** populated when a donor has asked for a refund */
  refundReason?: string;
  refundRequestedBy?: string;
}
export const DONATIONS: DonationItem[] = [
  { id: 'DN-5501', donor: 'Efe Oghenekaro',        donorType: 'Individual',   email: 'efe.o@gmail.com',          amount: 50000,  method: 'Paystack',      purpose: 'Election Transparency Support', status: 'settled', date: 'Feb 12', locale: 'Local',    state: 'Delta' },
  { id: 'DN-5502', donor: 'Lateef Salami',         donorType: 'Individual',   email: 'l.salami@yahoo.com',        amount: 25000,  method: 'Flutterwave',   purpose: 'Platform Development',          status: 'settled', date: 'Feb 12', locale: 'Local',    state: 'Lagos' },
  { id: 'DN-5503', donor: 'Dangote Foundation',    donorType: 'Organization', email: 'grants@dangote.org',        amount: 500000, method: 'Bank Transfer', purpose: 'Voter Education Campaign',      status: 'settled', date: 'Feb 11', locale: 'Local',    state: 'Kano' },
  { id: 'DN-5504', donor: 'Anonymous',             donorType: 'Anonymous',    email: 'hidden',                     amount: 100000, method: 'Stripe',        purpose: 'General Donation',              status: 'pending', date: 'Feb 11', locale: 'Local',    state: 'FCT' },
  { id: 'DN-5505', donor: 'Open Society Foundation', donorType: 'NGO',         email: 'naija@opensociety.org',     amount: 250000, method: 'PayPal',        purpose: 'Democracy Promotion',           status: 'pending', date: 'Feb 11', locale: 'Diaspora', country: 'United States' },
  { id: 'DN-5506', donor: 'Grace Bassey',          donorType: 'Individual',   email: 'grace.b@gmail.com',         amount: 75000,  method: 'Apple Pay',     purpose: 'Eyewitness Reporter Fund',      status: 'settled', date: 'Feb 10', locale: 'Diaspora', country: 'United Kingdom' },
  { id: 'DN-5507', donor: 'Chidi Umeh',            donorType: 'Individual',   email: 'chidi.umeh@gmail.com',      amount: 10000,  method: 'Google Pay',    purpose: 'General Donation',              status: 'refund-requested', date: 'Feb 10', locale: 'Local',    state: 'Anambra', refundReason: 'I donated twice by mistake and would like the duplicate charge returned.', refundRequestedBy: 'Chidi Umeh' },
  { id: 'DN-5508', donor: 'Bola Tinubu Jr.',       donorType: 'Individual',   email: 'bola.jr@outlook.com',       amount: 30000,  method: 'Crypto Wallet', purpose: 'Platform Development',          status: 'refund-requested', date: 'Feb 9',  locale: 'Diaspora', country: 'Canada', refundReason: 'Transaction was made in error — wrong wallet selected.', refundRequestedBy: 'Bola Tinubu Jr.' },
  { id: 'DN-5509', donor: 'Aliko Trading Ltd',     donorType: 'Organization', email: 'finance@alikotrading.com',  amount: 120000, method: 'Paystack',      purpose: 'Voter Education Campaign',      status: 'refund-approved', date: 'Feb 8',  locale: 'Local',    state: 'Kano', refundReason: 'Pledged amount exceeded approved budget; partial reversal agreed.', refundRequestedBy: 'Aliko Trading Ltd' },
  { id: 'DN-5510', donor: 'Sani Bello',            donorType: 'Individual',   email: 's.bello@gmail.com',         amount: 5000,   method: 'USSD',          purpose: 'General Donation',              status: 'refunded', date: 'Feb 7',  locale: 'Local',    state: 'Niger', refundReason: 'Donation page froze and I was unsure it went through, so I paid again.', refundRequestedBy: 'Sani Bello' },
  { id: 'DN-5511', donor: 'Halima Yusuf',          donorType: 'Individual',   email: 'halima.y@gmail.com',        amount: 15000,  method: 'Flutterwave',   purpose: 'Eyewitness Reporter Fund',      status: 'refunded', date: 'Feb 6',  locale: 'Local',    state: 'Sokoto', refundReason: 'Requested cancellation within the cooling-off window.', refundRequestedBy: 'Halima Yusuf' },
  { id: 'DN-5512', donor: 'Chidinma Okeke',        donorType: 'Individual',   email: 'chidinma.okeke@gmail.com',  amount: 40000,  method: 'PayPal',        purpose: 'Election Transparency Support', status: 'settled', date: 'Feb 9',  locale: 'Diaspora', country: 'United Kingdom' },
  { id: 'DN-5513', donor: 'Olu Martins',           donorType: 'Individual',   email: 'olu.martins@gmail.com',     amount: 60000,  method: 'Stripe',        purpose: 'Eyewitness Reporter Fund',      status: 'settled', date: 'Feb 8',  locale: 'Diaspora', country: 'Canada' },
  { id: 'DN-5514', donor: 'Aisha Mohammed',        donorType: 'Individual',   email: 'aisha.m@yahoo.com',         amount: 20000,  method: 'Paystack',      purpose: 'Voter Education Campaign',      status: 'settled', date: 'Feb 7',  locale: 'Local',    state: 'Kano' },
  { id: 'DN-5515', donor: 'Tunde Bakare',          donorType: 'Individual',   email: 'tunde.b@outlook.com',       amount: 35000,  method: 'Flutterwave',   purpose: 'Platform Development',          status: 'settled', date: 'Feb 6',  locale: 'Local',    state: 'FCT' },
  { id: 'DN-5516', donor: 'Bisi Adeyemi',          donorType: 'Individual',   email: 'bisi.a@gmail.com',          amount: 45000,  method: 'Apple Pay',     purpose: 'Democracy Promotion',           status: 'settled', date: 'Feb 5',  locale: 'Diaspora', country: 'Germany' },
  { id: 'DN-5517', donor: 'Ngozi Eze',             donorType: 'Individual',   email: 'ngozi.eze@gmail.com',       amount: 15000,  method: 'Paystack',      purpose: 'General Donation',              status: 'settled', date: 'Feb 5',  locale: 'Local',    state: 'Lagos' },
];

/* ─── Reporter adoptions ────────────────────────────────────────────────── */
/** Subscribers/users pay to "adopt" (sponsor) an eyewitness reporter for an election. */
export type AdoptionStatus = 'active' | 'refund-requested' | 'refund-approved' | 'refunded' | 'refund-declined';
export interface AdoptionItem {
  id: string;
  subscriber: string;          // user / subscriber who paid for the adoption
  subscriberType: DonorType;   // Individual | Organization | NGO | Anonymous
  email: string;
  account: string;             // refund destination
  reporter: string;            // eyewitness reporter being adopted
  reporterLocation: string;
  electionType: string;        // type of election the adoption supports
  amount: number;
  method: string;              // payment method / gateway display name
  status: AdoptionStatus;
  date: string;
  /** populated once a user has asked for a refund */
  refundReason?: string;
  refundRequestedBy?: string;
  approvedBy?: string;
  processedDate?: string;
  /** populated once a refund request has been declined */
  declinedBy?: string;
  declinedReason?: string;
  declinedDate?: string;
}
export const ADOPTIONS: AdoptionItem[] = [
  { id: 'AD-3001', subscriber: 'Ngozi Eze',            subscriberType: 'Individual',   email: 'ngozi.eze@gmail.com',      account: 'GTBank ••••2231',  reporter: 'Amara Okonkwo',  reporterLocation: 'Lagos · Ikeja',          electionType: 'Governorship',    amount: 50000,  method: 'Paystack',      status: 'active', date: 'Feb 12' },
  { id: 'AD-3002', subscriber: 'Tunde Bakare',         subscriberType: 'Individual',   email: 'tunde.bakare@outlook.com', account: 'OPay ••••7790',    reporter: 'Bola Ahmed',     reporterLocation: 'Oyo · Ibadan North',     electionType: 'Presidential',    amount: 75000,  method: 'Flutterwave',   status: 'active', date: 'Feb 12' },
  { id: 'AD-3003', subscriber: 'Chidinma Okeke',       subscriberType: 'Individual',   email: 'chidinma.okeke@gmail.com', account: 'PayPal ••••okeke', reporter: 'Fatima Abubakar', reporterLocation: 'Kano · Nassarawa',       electionType: 'Senatorial',      amount: 40000,  method: 'PayPal',        status: 'active', date: 'Feb 11' },
  { id: 'AD-3004', subscriber: 'Dangote Foundation',   subscriberType: 'Organization', email: 'grants@dangote.org',       account: 'Access ••••0041',  reporter: 'Kunle Adebayo',  reporterLocation: 'Ogun · Abeokuta South',  electionType: 'Governorship',    amount: 250000, method: 'Bank Transfer', status: 'active', date: 'Feb 11' },
  { id: 'AD-3005', subscriber: 'Olu Martins',          subscriberType: 'Individual',   email: 'olu.martins@gmail.com',    account: 'Apple ••••martins',reporter: 'Grace Effiong',  reporterLocation: 'Akwa Ibom · Uyo',        electionType: 'House of Reps',   amount: 60000,  method: 'Apple Pay',     status: 'active', date: 'Feb 10' },
  { id: 'AD-3006', subscriber: 'Aisha Mohammed',       subscriberType: 'Individual',   email: 'aisha.mohammed@yahoo.com', account: 'Zenith ••••5523',  reporter: 'Danjuma Bako',   reporterLocation: 'Kaduna · Kaduna North',  electionType: 'State Assembly',  amount: 30000,  method: 'USSD',          status: 'active', date: 'Feb 10' },
  { id: 'AD-3007', subscriber: 'Emeka Nwosu',          subscriberType: 'Individual',   email: 'emeka.nwosu@gmail.com',    account: 'Stripe ••••nwosu', reporter: 'Chukwu Emeka',   reporterLocation: 'Rivers · Port Harcourt', electionType: 'Presidential',    amount: 90000,  method: 'Stripe',        status: 'refund-requested', date: 'Feb 9',  refundReason: 'My card was charged twice for the same adoption package.', refundRequestedBy: 'Emeka Nwosu' },
  { id: 'AD-3008', subscriber: 'Sade Williams',        subscriberType: 'Individual',   email: 'sade.williams@gmail.com',  account: 'Google ••••sade',  reporter: 'Halima Yusuf',   reporterLocation: 'Sokoto · Sokoto South',  electionType: 'LG Chairmanship', amount: 20000,  method: 'Google Pay',    status: 'refund-requested', date: 'Feb 9',  refundReason: 'I adopted the wrong reporter and would like to re-do it.', refundRequestedBy: 'Sade Williams' },
  { id: 'AD-3009', subscriber: 'Open Society Foundation', subscriberType: 'NGO',       email: 'naija@opensociety.org',    account: 'Access ••••8870',  reporter: 'Ikenna Obi',     reporterLocation: 'Enugu · Enugu East',     electionType: 'Senatorial',      amount: 150000, method: 'Paystack',      status: 'refund-approved', date: 'Feb 8',  refundReason: 'Reporter was suspended; sponsorship reallocated by agreement.', refundRequestedBy: 'Open Society Foundation', approvedBy: 'Ngozi Eze (FIN-20)' },
  { id: 'AD-3010', subscriber: 'Lateef Salami',        subscriberType: 'Individual',   email: 'lateef.salami@yahoo.com',  account: 'UBA ••••3312',     reporter: 'Joy Eteng',      reporterLocation: 'Cross River · Calabar',  electionType: 'Governorship',    amount: 35000,  method: 'Flutterwave',   status: 'refund-approved', date: 'Feb 8',  refundReason: 'Duplicate adoption — already sponsored under AD-2980.', refundRequestedBy: 'Lateef Salami', approvedBy: 'Ngozi Eze (FIN-20)' },
  { id: 'AD-3011', subscriber: 'Efe Oghenekaro',       subscriberType: 'Individual',   email: 'efe.oghenekaro@gmail.com', account: 'GTBank ••••1180',  reporter: 'Gbenga Soyinka', reporterLocation: 'Lagos · Surulere',       electionType: 'House of Reps',   amount: 45000,  method: 'Crypto Wallet', status: 'refunded', date: 'Feb 6',  refundReason: 'Cancelled within the cooling-off window.', refundRequestedBy: 'Efe Oghenekaro', approvedBy: 'Ngozi Eze (FIN-20)', processedDate: 'Feb 7' },
  { id: 'AD-3012', subscriber: 'Aliko Trading Ltd',    subscriberType: 'Organization', email: 'finance@alikotrading.com', account: 'Zenith ••••6604',  reporter: 'Chioma Nnamdi',  reporterLocation: 'Anambra · Awka South',   electionType: 'State Assembly',  amount: 80000,  method: 'Bank Transfer', status: 'refunded', date: 'Feb 5',  refundReason: 'Budget reversal approved by board.', refundRequestedBy: 'Aliko Trading Ltd', approvedBy: 'Ngozi Eze (FIN-20)', processedDate: 'Feb 6' },
  { id: 'AD-3013', subscriber: 'Bashir Lawal',         subscriberType: 'Individual',   email: 'bashir.lawal@gmail.com',   account: 'UBA ••••9920',     reporter: 'Ngozi Maduka',   reporterLocation: 'Imo · Owerri Municipal', electionType: 'Senatorial',      amount: 25000,  method: 'Paystack',      status: 'refund-declined', date: 'Feb 5',  refundReason: 'Changed my mind after adopting.', refundRequestedBy: 'Bashir Lawal', declinedBy: 'Ngozi Eze (FIN-20)', declinedReason: 'Adoption already delivered reporting coverage; outside the refund window.', declinedDate: 'Feb 6' },
];

/* ─── Payment gateways / methods ────────────────────────────────────────── */
export type GatewayKind = 'card' | 'bank' | 'ussd' | 'wallet' | 'crypto';
export interface PaymentGateway {
  id: string;
  name: string;
  kind: GatewayKind;
  scope: 'Local' | 'International';
  status: 'active' | 'disabled';
  feePercent: number;
  publicKey: string;
  secretKey: string;
  totalProcessed: number;
  successRate: number;
}
export const GATEWAY_KIND_META: Record<GatewayKind, { label: string }> = {
  card:   { label: 'Card processor' },
  bank:   { label: 'Bank transfer' },
  ussd:   { label: 'USSD / mobile' },
  wallet: { label: 'Digital wallet' },
  crypto: { label: 'Crypto' },
};
export const PAYMENT_GATEWAYS: PaymentGateway[] = [
  { id: 'PG-01', name: 'Paystack',      kind: 'card',   scope: 'Local',         status: 'active',   feePercent: 1.5, publicKey: 'pk_live_paystack_8f3a2c91',  secretKey: 'sk_live_paystack_d7e1b40a',  totalProcessed: 4250000, successRate: 98.5 },
  { id: 'PG-02', name: 'Flutterwave',   kind: 'card',   scope: 'Local',         status: 'active',   feePercent: 1.4, publicKey: 'FLWPUBK-9a21c0fe-X',           secretKey: 'FLWSECK-3b77e9d2-X',          totalProcessed: 3120000, successRate: 97.8 },
  { id: 'PG-03', name: 'Stripe',        kind: 'card',   scope: 'International',  status: 'active',   feePercent: 2.9, publicKey: 'pk_live_stripe_51Hab2',        secretKey: 'sk_live_stripe_51HxQ9',       totalProcessed: 1890000, successRate: 99.1 },
  { id: 'PG-04', name: 'PayPal',        kind: 'wallet', scope: 'International',  status: 'active',   feePercent: 3.4, publicKey: 'AaXc_paypal_client_id_7721',   secretKey: 'ELb2_paypal_secret_5530',     totalProcessed: 980000,  successRate: 96.4 },
  { id: 'PG-05', name: 'Google Pay',    kind: 'wallet', scope: 'International',  status: 'active',   feePercent: 1.8, publicKey: 'gpay_merchant_BCR2DN_44',      secretKey: 'gpay_gateway_key_91ac',       totalProcessed: 540000,  successRate: 98.0 },
  { id: 'PG-06', name: 'Apple Pay',     kind: 'wallet', scope: 'International',  status: 'active',   feePercent: 1.8, publicKey: 'merchant.com.ngpolls.pay',     secretKey: 'applepay_cert_key_0x7d',      totalProcessed: 410000,  successRate: 98.7 },
  { id: 'PG-07', name: 'Bank Transfer', kind: 'bank',   scope: 'Local',         status: 'active',   feePercent: 0.1, publicKey: 'ng-bank-collection-9920',      secretKey: 'ng-bank-settle-3a55',         totalProcessed: 6300000, successRate: 100  },
  { id: 'PG-08', name: 'Crypto Wallet', kind: 'crypto', scope: 'International',  status: 'disabled', feePercent: 1.0, publicKey: '0xPUB_ngpolls_usdt_treasury',   secretKey: '0xKEY_ngpolls_cold_signer',   totalProcessed: 220000,  successRate: 94.2 },
  { id: 'PG-09', name: 'BTCPay Server', kind: 'crypto', scope: 'International',  status: 'active',   feePercent: 0,   publicKey: 'https://pay.ngelectionpolls.ng', secretKey: 'btcpay_api_key_9f2e6c1b',    totalProcessed: 0,       successRate: 100  },
  { id: 'PG-10', name: 'NOWPayments',   kind: 'crypto', scope: 'International',  status: 'active',   feePercent: 0.5, publicKey: 'NP-PUB-ngpolls-7c31e9a4',        secretKey: 'np_api_key_e51d20b7c9a3',    totalProcessed: 15419500, successRate: 98.8 },
];

/* ─── Payout requests (user-requested disbursements, two-key approval) ───── */
export type PayoutStatus = 'requested' | 'approved' | 'disbursed' | 'rejected';
export interface PayoutItem {
  id: string;
  recipient: string;
  recipientType: string;   // Eyewitness Reporter, Polling Unit Agent, Volunteer, Coordinator…
  email: string;
  account: string;         // masked destination account / wallet
  location: string;        // state · LGA
  points: number;          // points redeemed for this payout
  amount: number;
  method: string;          // requested payment method / gateway
  status: PayoutStatus;
  requestedDate: string;
  note?: string;           // note from requester / rejection reason
  approvedBy?: string;     // second-key approver
  processedDate?: string;  // when disbursed or rejected
}
export const PAYOUTS: PayoutItem[] = [
  { id: 'PO-7001', recipient: 'Amara Okonkwo',   recipientType: 'Eyewitness Reporter', email: 'amara.okonkwo@gmail.com', account: 'GTBank ••••4821', location: 'Lagos · Ikeja',         points: 1840, amount: 92000,  method: 'Bank Transfer', status: 'requested', requestedDate: 'Feb 12', note: 'Payout for 184 verified field reports during the Lagos LGA elections.' },
  { id: 'PO-7002', recipient: 'Bola Ahmed',      recipientType: 'Polling Unit Agent',  email: 'bola.ahmed@yahoo.com',    account: 'OPay ••••2290',   location: 'Oyo · Ibadan North',    points: 1190, amount: 59500,  method: 'Paystack',      status: 'requested', requestedDate: 'Feb 12', note: 'Accreditation & result-sheet coverage across 6 polling units.' },
  { id: 'PO-7003', recipient: 'Fatima Abubakar', recipientType: 'Ward Coordinator',    email: 'fatima.a@gmail.com',      account: 'Access ••••7741', location: 'Kano · Nassarawa',      points: 870,  amount: 43500,  method: 'Flutterwave',   status: 'requested', requestedDate: 'Feb 11', note: 'Coordination stipend for 12 ward agents.' },
  { id: 'PO-7011', recipient: 'Emeka Nwosu',     recipientType: 'Polling Unit Agent',  email: 'e.nwosu@gmail.com',       account: 'Zenith ••••4402', location: 'Anambra · Awka South',  points: 560,  amount: 28000,  method: 'Paystack',      status: 'requested', requestedDate: 'Feb 12', note: 'PU-level result documentation, Awka South.' },
  { id: 'PO-7004', recipient: 'Chukwu Emeka',    recipientType: 'Eyewitness Reporter', email: 'c.emeka@gmail.com',       account: 'Zenith ••••1188', location: 'Rivers · Port Harcourt', points: 1500, amount: 75000, method: 'Bank Transfer', status: 'approved',  requestedDate: 'Feb 11', note: 'High-volume incident reporting in Port Harcourt.', approvedBy: 'Ngozi Eze (FIN-20)' },
  { id: 'PO-7005', recipient: 'Halima Yusuf',    recipientType: 'Volunteer',           email: 'halima.y@gmail.com',      account: 'PayPal ••••halima', location: 'Abuja · AMAC',        points: 700,  amount: 35000,  method: 'PayPal',        status: 'approved',  requestedDate: 'Feb 10', note: 'Voter-education booth volunteering.', approvedBy: 'Ngozi Eze (FIN-20)' },
  { id: 'PO-7006', recipient: 'Kunle Adebayo',   recipientType: 'Polling Unit Agent',  email: 'kunle.a@gmail.com',       account: 'UBA ••••9032',    location: 'Ogun · Abeokuta',       points: 980,  amount: 49000,  method: 'Paystack',      status: 'approved',  requestedDate: 'Feb 10', note: 'Result transmission from 5 polling units.', approvedBy: 'Ngozi Eze (FIN-20)' },
  { id: 'PO-7007', recipient: 'Ibrahim Musa',    recipientType: 'State Coordinator',   email: 'i.musa@gmail.com',        account: 'First ••••5567',  location: 'Kaduna · Kaduna North', points: 2100, amount: 105000, method: 'Bank Transfer', status: 'disbursed', requestedDate: 'Feb 8',  note: 'State-wide coordination, Jan–Feb cycle.', approvedBy: 'Ngozi Eze (FIN-20)', processedDate: 'Feb 9' },
  { id: 'PO-7008', recipient: 'Grace Effiong',   recipientType: 'Eyewitness Reporter', email: 'grace.e@gmail.com',       account: 'GTBank ••••3310', location: 'Akwa Ibom · Uyo',       points: 640,  amount: 32000,  method: 'Flutterwave',   status: 'disbursed', requestedDate: 'Feb 7',  note: 'Verified reports, Uyo metropolis.', approvedBy: 'Ngozi Eze (FIN-20)', processedDate: 'Feb 8' },
  { id: 'PO-7009', recipient: 'Tunde Bakare',    recipientType: 'Volunteer',           email: 't.bakare@gmail.com',      account: 'USDT ••••0xA9',   location: 'Lagos · Surulere',      points: 420,  amount: 21000,  method: 'Crypto Wallet', status: 'disbursed', requestedDate: 'Feb 6',  note: 'Logistics support volunteering.', approvedBy: 'Ngozi Eze (FIN-20)', processedDate: 'Feb 7' },
  { id: 'PO-7010', recipient: 'Aisha Bello',     recipientType: 'LGA Coordinator',     email: 'aisha.b@gmail.com',       account: 'Access ••••6620', location: 'Sokoto · Wamakko',      points: 300,  amount: 15000,  method: 'Bank Transfer', status: 'rejected',  requestedDate: 'Feb 6',  note: 'Duplicate request — already paid under PO-6981.', processedDate: 'Feb 7' },
];

/* ─── Support & ticket management ───────────────────────────────────────── */
/** Type of request a user can raise with the support desk */
export const SUPPORT_TYPES = [
  'Enquiry',
  'Feedback',
  'Suggestion',
  'Technical Issue',
  'Account',
  'Payment',
  'Partnership',
] as const;
export type SupportType = typeof SUPPORT_TYPES[number];

export const SUPPORT_TYPE_META: Record<SupportType, { cls: string }> = {
  'Enquiry':         { cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  'Feedback':        { cls: 'bg-purple-500/12 text-purple-600 dark:text-purple-400 border border-purple-500/25' },
  'Suggestion':      { cls: 'bg-teal-500/12 text-teal-600 dark:text-teal-400 border border-teal-500/25' },
  'Technical Issue': { cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
  'Account':         { cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  'Payment':         { cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  'Partnership':     { cls: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25' },
};

/** Every group of users a support requester can belong to (incl. Subscribers) */
export const SUPPORT_USER_GROUPS = [
  'Subscribers',
  'Eyewitness Reporters',
  'Volunteers',
  'State Coordinators',
  'LGA Coordinators',
  'Ward Coordinators',
  'Polling Unit Agents',
  'Party Coordinators',
  'Admin Teams',
] as const;
export type SupportUserGroup = typeof SUPPORT_USER_GROUPS[number];

export type TicketPriority = 'low' | 'medium' | 'high';
export const TICKET_PRIORITY_META: Record<TicketPriority, { label: string; cls: string }> = {
  high:   { label: 'High',   cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
  medium: { label: 'Medium', cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  low:    { label: 'Low',    cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

export type TicketStatus = 'open' | 'reviewing' | 'resolved';
export const TICKET_STATUS_META: Record<TicketStatus, { label: string; cls: string }> = {
  open:      { label: 'Open',         cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  reviewing: { label: 'Under review', cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  resolved:  { label: 'Resolved',     cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
};

export interface TicketReply {
  id: string;
  author: string;
  role: 'admin' | 'user';
  body: string;
  when: string;                // relative-time label (deterministic, no Date)
}

export interface TicketItem {
  id: string;
  subject: string;
  body: string;                // the user's original message
  requester: string;
  group: SupportUserGroup;     // which group of users the requester belongs to
  type: SupportType;
  election: string;            // election id, or '' when not election-specific
  priority: TicketPriority;
  status: TicketStatus;
  created: string;             // ISO date (YYYY-MM-DD)
  updated: string;             // relative-time label (deterministic, no Date)
  replies: TicketReply[];
}

export const TICKETS: TicketItem[] = [
  {
    id: 'TS-9001', subject: 'Cannot upload PU result photo',
    body: 'Every time I try to upload the result sheet photo for my polling unit the app freezes at around 80% and then fails. I have tried on both WiFi and mobile data with no luck.',
    requester: 'Bola Ahmed', group: 'Polling Unit Agents', type: 'Technical Issue',
    election: 'EL-2027-PRES', priority: 'high', status: 'open', created: '2026-06-13', updated: '6m ago',
    replies: [],
  },
  {
    id: 'TS-9002', subject: 'Payout not received after field work',
    body: 'I completed all my assignments for the Lagos governorship election but my stipend has still not been paid. It has been 5 days now.',
    requester: 'Kunle Adebayo', group: 'Volunteers', type: 'Payment',
    election: 'EL-2026-GOV-LA', priority: 'high', status: 'reviewing', created: '2026-06-12', updated: '22m ago',
    replies: [
      { id: 'TR-01', author: 'Chinedu Okafor', role: 'admin', body: 'Thanks for reaching out, Kunle. We are reviewing your payout batch with the finance team and will update you shortly.', when: '20m ago' },
    ],
  },
  {
    id: 'TS-9003', subject: 'How do I reset my PVC verification status?',
    body: 'My PVC was marked as unverified by mistake. How can I get it re-verified so I can continue submitting reports?',
    requester: 'Joy Eteng', group: 'Eyewitness Reporters', type: 'Account',
    election: '', priority: 'low', status: 'open', created: '2026-06-13', updated: '1h ago',
    replies: [],
  },
  {
    id: 'TS-9004', subject: 'NGO partnership enquiry',
    body: 'YIAGA Africa would like to explore a data-sharing partnership for the 2027 general elections. Who is the right person to speak to about this?',
    requester: 'YIAGA Africa', group: 'Admin Teams', type: 'Partnership',
    election: 'EL-2027-PRES', priority: 'medium', status: 'open', created: '2026-06-11', updated: '2h ago',
    replies: [],
  },
  {
    id: 'TS-9005', subject: 'Suggestion: add an offline reporting mode',
    body: 'In many rural wards the network is very poor. It would help a lot if we could capture reports offline and have them sync automatically once back online.',
    requester: 'Aisha Mohammed', group: 'Ward Coordinators', type: 'Suggestion',
    election: 'EL-2026-GOV-KN', priority: 'medium', status: 'open', created: '2026-06-10', updated: '5h ago',
    replies: [],
  },
  {
    id: 'TS-9006', subject: 'Great experience using the new dashboard',
    body: 'Just wanted to say the new coordinator dashboard is excellent and made tracking my LGA so much easier. Thank you to the whole team!',
    requester: 'Emeka Nwosu', group: 'LGA Coordinators', type: 'Feedback',
    election: 'EL-2026-GOV-LA', priority: 'low', status: 'resolved', created: '2026-06-09', updated: '1d ago',
    replies: [
      { id: 'TR-02', author: 'Chinedu Okafor', role: 'admin', body: 'Thank you so much for the kind words, Emeka. We have shared this with the product team and we really appreciate it.', when: '1d ago' },
    ],
  },
  {
    id: 'TS-9007', subject: 'App crashes on launch on Android 11',
    body: 'The app consistently crashes on launch on my Samsung phone running Android 11, ever since the last update.',
    requester: 'Ikenna Obi', group: 'Subscribers', type: 'Technical Issue',
    election: '', priority: 'medium', status: 'resolved', created: '2026-06-08', updated: '2d ago',
    replies: [
      { id: 'TR-03', author: 'Chinedu Okafor', role: 'admin', body: 'This was fixed in v2.3.1 — please update from the Play Store and let us know if the problem persists.', when: '2d ago' },
    ],
  },
  {
    id: 'TS-9008', subject: 'Charged twice for my subscription',
    body: 'I was charged twice for my monitoring subscription this month. Can you help me get a refund for the duplicate charge?',
    requester: 'Grace Bassey', group: 'Subscribers', type: 'Payment',
    election: '', priority: 'high', status: 'open', created: '2026-06-13', updated: '15m ago',
    replies: [],
  },
];

/* ─── Store: products & inventory ───────────────────────────────────────── */
export type ProductStatus = 'active' | 'low-stock' | 'out-of-stock' | 'archived';
export const STORE_CATEGORIES = ['Apparel', 'Accessories', 'Drinkware', 'Stickers & Pins', 'Stationery'] as const;
export type StoreCategory = (typeof STORE_CATEGORIES)[number];

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: StoreCategory;
  price: number;        // sale price (₦)
  cost: number;         // unit cost (₦) — used for margin
  stock: number;        // units on hand
  reorderLevel: number; // low-stock threshold
  sold: number;         // lifetime units sold
  status: ProductStatus;
}

/** Derive a product's stock status from its on-hand level (archived wins). */
export function stockStatus(stock: number, reorderLevel: number, archived = false): ProductStatus {
  if (archived) return 'archived';
  if (stock <= 0) return 'out-of-stock';
  if (stock <= reorderLevel) return 'low-stock';
  return 'active';
}

export const PRODUCTS: ProductItem[] = [
  { id: 'PR-01', sku: 'APP-TEE-ACC', name: '"Accountability" Heavyweight Tee', category: 'Apparel',          price: 12500, cost: 5200,  stock: 240, reorderLevel: 60,  sold: 4218, status: 'active' },
  { id: 'PR-02', sku: 'APP-HOO-DEF', name: '"Defend the Vote" Hoodie',         category: 'Apparel',          price: 24000, cost: 11800, stock: 54,  reorderLevel: 40,  sold: 1890, status: 'active' },
  { id: 'PR-03', sku: 'APP-CAP-EYE', name: '"Eyes on 2027" Cap',               category: 'Apparel',          price: 8500,  cost: 3100,  stock: 18,  reorderLevel: 50,  sold: 2475, status: 'low-stock' },
  { id: 'PR-04', sku: 'ACC-TOT-WAT', name: 'Watchdog Canvas Tote',             category: 'Accessories',      price: 6500,  cost: 2400,  stock: 430, reorderLevel: 80,  sold: 3102, status: 'active' },
  { id: 'PR-05', sku: 'ACC-BND-VOT', name: 'Voter Wristbands (Pack of 5)',     category: 'Accessories',      price: 3000,  cost: 900,   stock: 0,   reorderLevel: 120, sold: 5640, status: 'out-of-stock' },
  { id: 'PR-06', sku: 'PIN-ENA-TRA', name: 'Transparency Enamel Pin Set',      category: 'Stickers & Pins',  price: 4500,  cost: 1500,  stock: 96,  reorderLevel: 40,  sold: 1344, status: 'active' },
  { id: 'PR-07', sku: 'DRK-MUG-CIV', name: '"Civic Duty" Ceramic Mug',         category: 'Drinkware',        price: 5500,  cost: 2000,  stock: 33,  reorderLevel: 40,  sold: 2210, status: 'low-stock' },
  { id: 'PR-08', sku: 'DRK-BOT-REP', name: 'Field Reporter Water Bottle',      category: 'Drinkware',        price: 9000,  cost: 3800,  stock: 150, reorderLevel: 50,  sold: 1680, status: 'active' },
  { id: 'PR-09', sku: 'PIN-STK-EVC', name: '"Every Vote Counts" Sticker Pack', category: 'Stickers & Pins',  price: 2500,  cost: 600,   stock: 880, reorderLevel: 150, sold: 6890, status: 'active' },
  { id: 'PR-10', sku: 'STA-JRN-BAL', name: 'Ballot Journal & Pen Set',         category: 'Stationery',       price: 7500,  cost: 2900,  stock: 62,  reorderLevel: 40,  sold: 980,  status: 'active' },
];

/* ─── Store: orders & transactions ──────────────────────────────────────── */
export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'refund-requested' | 'refunded';
export type Fulfillment = 'unfulfilled' | 'processing' | 'shipped' | 'delivered';
export const STORE_COURIERS = ['GIG Logistics', 'DHL Express', 'Kwik Delivery', 'Sendbox', 'NIPOST'] as const;

export interface OrderLine { sku: string; name: string; qty: number; price: number; }
export interface StoreOrderItem {
  id: string;
  customer: string;
  email: string;
  phone: string;
  lines: OrderLine[];
  subtotal: number;
  shippingFee: number;
  amount: number;          // grand total = subtotal + shippingFee
  channel: 'Web' | 'Instagram' | 'Phone' | 'POS';
  payMethod: string;       // Paystack, Flutterwave, Card, Bank Transfer, Pay on Delivery
  status: OrderStatus;
  fulfillment: Fulfillment;
  courier?: string;
  tracking?: string;
  address: string;
  city: string;
  state: string;
  date: string;
}

/** Short human label for an order's contents. */
export function orderSummary(o: StoreOrderItem): string {
  if (o.lines.length === 0) return '—';
  const first = o.lines[0];
  const extra = o.lines.length - 1;
  const base = first.qty > 1 ? `${first.name} ×${first.qty}` : first.name;
  return extra > 0 ? `${base} +${extra} more` : base;
}
/** Total units across an order's line items. */
export function orderUnits(o: StoreOrderItem): number {
  return o.lines.reduce((n, l) => n + l.qty, 0);
}

export const STORE_ORDERS: StoreOrderItem[] = [
  { id: 'OR-4413', customer: 'Amara Okonkwo', email: 'amara.okonkwo@gmail.com', phone: '0803 555 0192',
    lines: [{ sku: 'APP-TEE-ACC', name: '"Accountability" Heavyweight Tee', qty: 1, price: 12500 }, { sku: 'PIN-STK-EVC', name: '"Every Vote Counts" Sticker Pack', qty: 2, price: 2500 }],
    subtotal: 17500, shippingFee: 1500, amount: 19000, channel: 'Web', payMethod: 'Paystack',
    status: 'paid', fulfillment: 'unfulfilled', address: '14 Allen Avenue', city: 'Ikeja', state: 'Lagos', date: 'Feb 12' },
  { id: 'OR-4412', customer: 'Ibrahim Musa', email: 'i.musa@gmail.com', phone: '0701 222 8841',
    lines: [{ sku: 'APP-HOO-DEF', name: '"Defend the Vote" Hoodie', qty: 1, price: 24000 }],
    subtotal: 24000, shippingFee: 1500, amount: 25500, channel: 'Web', payMethod: 'Flutterwave',
    status: 'paid', fulfillment: 'unfulfilled', address: '7 Ahmadu Bello Way', city: 'Kaduna North', state: 'Kaduna', date: 'Feb 12' },
  { id: 'OR-4411', customer: 'Grace Effiong', email: 'grace.e@gmail.com', phone: '0816 904 5512',
    lines: [{ sku: 'DRK-MUG-CIV', name: '"Civic Duty" Ceramic Mug', qty: 2, price: 5500 }, { sku: 'DRK-BOT-REP', name: 'Field Reporter Water Bottle', qty: 1, price: 9000 }],
    subtotal: 20000, shippingFee: 1500, amount: 21500, channel: 'Instagram', payMethod: 'Bank Transfer',
    status: 'paid', fulfillment: 'unfulfilled', address: '23 Oron Road', city: 'Uyo', state: 'Akwa Ibom', date: 'Feb 11' },
  { id: 'OR-4410', customer: 'Tunde Bakare', email: 't.bakare@gmail.com', phone: '0805 661 0034',
    lines: [{ sku: 'APP-CAP-EYE', name: '"Eyes on 2027" Cap', qty: 1, price: 8500 }, { sku: 'ACC-TOT-WAT', name: 'Watchdog Canvas Tote', qty: 1, price: 6500 }],
    subtotal: 15000, shippingFee: 1500, amount: 16500, channel: 'Web', payMethod: 'Paystack',
    status: 'paid', fulfillment: 'processing', address: '5 Bode Thomas St', city: 'Surulere', state: 'Lagos', date: 'Feb 11' },
  { id: 'OR-4409', customer: 'Halima Yusuf', email: 'halima.y@gmail.com', phone: '0809 117 7720',
    lines: [{ sku: 'PIN-ENA-TRA', name: 'Transparency Enamel Pin Set', qty: 3, price: 4500 }],
    subtotal: 13500, shippingFee: 1500, amount: 15000, channel: 'Web', payMethod: 'Card',
    status: 'paid', fulfillment: 'processing', address: '12 Shehu Shagari Way', city: 'AMAC', state: 'Abuja', date: 'Feb 11' },
  { id: 'OR-4408', customer: 'Kunle Adebayo', email: 'kunle.a@gmail.com', phone: '0802 445 9981',
    lines: [{ sku: 'APP-TEE-ACC', name: '"Accountability" Heavyweight Tee', qty: 2, price: 12500 }],
    subtotal: 25000, shippingFee: 0, amount: 25000, channel: 'Web', payMethod: 'Paystack',
    status: 'paid', fulfillment: 'shipped', courier: 'GIG Logistics', tracking: 'GIG-7741200', address: '9 Kuto Rd', city: 'Abeokuta', state: 'Ogun', date: 'Feb 10' },
  { id: 'OR-4407', customer: 'Ngozi Eze', email: 'ngozi.eze@gmail.com', phone: '0703 880 2210',
    lines: [{ sku: 'ACC-TOT-WAT', name: 'Watchdog Canvas Tote', qty: 3, price: 6500 }],
    subtotal: 19500, shippingFee: 1500, amount: 21000, channel: 'Phone', payMethod: 'Bank Transfer',
    status: 'paid', fulfillment: 'shipped', courier: 'DHL Express', tracking: 'DHL-5582914', address: '31 Zik Avenue', city: 'Awka', state: 'Anambra', date: 'Feb 10' },
  { id: 'OR-4406', customer: 'Chukwu Emeka', email: 'c.emeka@gmail.com', phone: '0814 220 7765',
    lines: [{ sku: 'DRK-BOT-REP', name: 'Field Reporter Water Bottle', qty: 1, price: 9000 }, { sku: 'PIN-STK-EVC', name: '"Every Vote Counts" Sticker Pack', qty: 4, price: 2500 }],
    subtotal: 19000, shippingFee: 1500, amount: 20500, channel: 'Web', payMethod: 'Flutterwave',
    status: 'paid', fulfillment: 'delivered', courier: 'Kwik Delivery', tracking: 'KWK-3390021', address: '2 Aba Rd', city: 'Port Harcourt', state: 'Rivers', date: 'Feb 9' },
  { id: 'OR-4405', customer: 'Sani Bello', email: 'sani.bello@yahoo.com', phone: '0806 339 1187',
    lines: [{ sku: 'STA-JRN-BAL', name: 'Ballot Journal & Pen Set', qty: 1, price: 7500 }],
    subtotal: 7500, shippingFee: 1500, amount: 9000, channel: 'Web', payMethod: 'Pay on Delivery',
    status: 'pending', fulfillment: 'unfulfilled', address: '18 Sokoto Rd', city: 'Wamakko', state: 'Sokoto', date: 'Feb 12' },
  { id: 'OR-4404', customer: 'Fatima Abubakar', email: 'fatima.a@gmail.com', phone: '0708 551 9023',
    lines: [{ sku: 'APP-HOO-DEF', name: '"Defend the Vote" Hoodie', qty: 1, price: 24000 }],
    subtotal: 24000, shippingFee: 1500, amount: 25500, channel: 'Web', payMethod: 'Paystack',
    status: 'refund-requested', fulfillment: 'delivered', courier: 'GIG Logistics', tracking: 'GIG-7740011', address: '44 Nassarawa GRA', city: 'Nassarawa', state: 'Kano', date: 'Feb 8' },
  { id: 'OR-4403', customer: 'Aisha Bello', email: 'aisha.b@gmail.com', phone: '0810 226 7741',
    lines: [{ sku: 'APP-CAP-EYE', name: '"Eyes on 2027" Cap', qty: 1, price: 8500 }],
    subtotal: 8500, shippingFee: 1500, amount: 10000, channel: 'Instagram', payMethod: 'Card',
    status: 'refund-requested', fulfillment: 'shipped', courier: 'Sendbox', tracking: 'SBX-1190284', address: '6 Wamakko Close', city: 'Sokoto', state: 'Sokoto', date: 'Feb 8' },
  { id: 'OR-4402', customer: 'Grace Bassey', email: 'grace.bassey@gmail.com', phone: '0803 778 5520',
    lines: [{ sku: 'APP-CAP-EYE', name: '"Eyes on 2027" Cap', qty: 1, price: 8500 }],
    subtotal: 8500, shippingFee: 1500, amount: 10000, channel: 'Web', payMethod: 'Paystack',
    status: 'refunded', fulfillment: 'delivered', courier: 'NIPOST', tracking: 'NPS-0042918', address: '15 Marian Rd', city: 'Calabar', state: 'Cross River', date: 'Feb 6' },
  { id: 'OR-4401', customer: 'Peter Obiora', email: 'p.obiora@gmail.com', phone: '0701 990 3312',
    lines: [{ sku: 'ACC-BND-VOT', name: 'Voter Wristbands (Pack of 5)', qty: 2, price: 3000 }],
    subtotal: 6000, shippingFee: 1500, amount: 7500, channel: 'Web', payMethod: 'Flutterwave',
    status: 'cancelled', fulfillment: 'unfulfilled', address: '8 Okpara Ave', city: 'Enugu', state: 'Enugu', date: 'Feb 7' },
];

/* ─── Store: refund requests (review → approve for payout) ───────────────── */
export type RefundStatus = 'pending' | 'approved' | 'denied';
export interface RefundRequest {
  id: string;
  orderId: string;
  customer: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  date: string;
  resolvedBy?: string;
}
export const REFUND_REQUESTS: RefundRequest[] = [
  { id: 'RF-2207', orderId: 'OR-4404', customer: 'Fatima Abubakar', amount: 25500, reason: 'Hoodie arrived with a stitching defect on the left sleeve. Requesting full refund.', status: 'pending', date: 'Feb 10' },
  { id: 'RF-2206', orderId: 'OR-4403', customer: 'Aisha Bello',     amount: 10000, reason: 'Ordered the wrong cap size and would like a refund instead of an exchange.',      status: 'pending', date: 'Feb 9' },
  { id: 'RF-2205', orderId: 'OR-4402', customer: 'Grace Bassey',    amount: 10000, reason: 'Item never delivered — courier marked delivered but nothing arrived.',           status: 'approved', date: 'Feb 7', resolvedBy: 'Chinedu Okafor (SA-00)' },
  { id: 'RF-2204', orderId: 'OR-4391', customer: 'Yemi Adeyemi',    amount: 6500,  reason: 'Changed mind after 30-day window. Outside returns policy.',                      status: 'denied', date: 'Feb 4', resolvedBy: 'Chinedu Okafor (SA-00)' },
];

/* ─── Store: discount / promo codes ─────────────────────────────────────── */
export type DiscountKind = 'percent' | 'fixed';
export interface DiscountItem {
  id: string;
  code: string;
  kind: DiscountKind;
  value: number;     // percent (e.g. 15) or naira amount
  uses: number;
  maxUses: number;   // 0 = unlimited
  active: boolean;
  note: string;
}
export const DISCOUNTS: DiscountItem[] = [
  { id: 'DSC-01', code: 'VOTE2027',   kind: 'percent', value: 15,   uses: 412, maxUses: 0,    active: true,  note: 'Evergreen 15% off — civic supporter discount.' },
  { id: 'DSC-02', code: 'FREESHIP',   kind: 'fixed',   value: 1500, uses: 188, maxUses: 500,  active: true,  note: 'Waives the ₦1,500 delivery fee.' },
  { id: 'DSC-03', code: 'LAUNCH25',   kind: 'percent', value: 25,   uses: 500, maxUses: 500,  active: false, note: 'Store-launch promo — fully redeemed.' },
  { id: 'DSC-04', code: 'EYEWITNESS', kind: 'fixed',   value: 2000, uses: 64,  maxUses: 1000, active: true,  note: '₦2,000 off for field reporters.' },
];

/* ─── Permission requests (admins requesting elevated access) ────────────── */
export interface PermissionRequest {
  id: string;
  requester: string;
  roleId: string;
  domain: string;
  requested: string; // requested access level / action
  reason: string;
  status: 'pending' | 'approved' | 'denied';
  when: string;
}
export const PERMISSION_REQUESTS: PermissionRequest[] = [
  { id: 'PR-1201', requester: 'Emeka Nwosu',    roleId: 'COR-24', domain: 'Eyewitness Reports', requested: 'Full (from Limited)',  reason: 'Need to publish verified reports for Ikeja LGA during election day.', status: 'pending', when: '15m ago' },
  { id: 'PR-1202', requester: 'Olu Babatunde',  roleId: 'SUP-13', domain: 'Finance — Donations', requested: 'donation:reconcile',  reason: 'Resolving duplicate-charge tickets requires reconcile access.',        status: 'pending', when: '1h ago' },
  { id: 'PR-1203', requester: 'Hauwa Sani',     roleId: 'VOL-12', domain: 'KYC / Verification',  requested: 'kyc_doc:approve',     reason: 'Coordinators in my region are blocked on verification turnaround.',     status: 'pending', when: '3h ago' },
  { id: 'PR-1204', requester: 'Sade Williams',  roleId: 'DAT-28', domain: 'Analytics & Data',    requested: 'data_export:run',     reason: 'Board reporting needs the monthly turnout export.',                     status: 'approved', when: '1d ago' },
  { id: 'PR-1205', requester: 'Peter Obiora',   roleId: 'TRN-14', domain: 'Content & Resources', requested: 'policy_doc:edit',     reason: 'Updating training code-of-conduct doc.',                                status: 'denied', when: '2d ago' },
];

/* ─── Notifications (admin-facing) ──────────────────────────────────────── */
export interface AdminNotif { id: string; title: string; body: string; type: 'security' | 'finance' | 'report' | 'system' | 'request'; time: string; unread: boolean; }
export const ADMIN_NOTIFS: AdminNotif[] = [
  { id: 'AN-01', title: 'Two-key approval needed', body: 'Payout PO-7001 (₦92,000) awaits your second key.', type: 'finance',  time: '5m ago',  unread: true },
  { id: 'AN-02', title: 'High-risk KYC flagged',   body: 'KYC-3304 (Rita Anyim) scored high risk.',          type: 'security', time: '20m ago', unread: true },
  { id: 'AN-03', title: 'New permission request',  body: 'Emeka Nwosu requests Full access to Reports.',      type: 'request',  time: '15m ago', unread: true },
  { id: 'AN-04', title: 'Result batch ready',      body: 'Eti-Osa collation is pending publish (two-key).',   type: 'report',   time: '38m ago', unread: false },
  { id: 'AN-05', title: 'Feature flag changed',    body: 'live_collation flag enabled by System Admin.',      type: 'system',   time: '2h ago',  unread: false },
];

/* ─── Notification Management (admin-authored, sent to users) ────────────── */
export type NotifPriority = 'normal' | 'important' | 'critical';
export const NOTIF_PRIORITY_META: Record<NotifPriority, { label: string; cls: string }> = {
  normal:    { label: 'Normal',    cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
  important: { label: 'Important', cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  critical:  { label: 'Critical alert', cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

export type NotifStatus = 'sent' | 'scheduled' | 'draft';
export const NOTIF_STATUS_META: Record<NotifStatus, { label: string; cls: string }> = {
  sent:      { label: 'Sent',      cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  draft:     { label: 'Draft',     cls: 'bg-black/5 dark:bg-white/5 text-muted border border-default' },
};

export const NOTIF_CATEGORIES = [
  'General', 'Security Alert', 'Results', 'Logistics', 'Reminder', 'Finance', 'System',
] as const;
export type NotifCategory = typeof NOTIF_CATEGORIES[number];

/** A managed notification: sent to one or many audience segments, or a single user */
export interface NotifItem {
  id: string;
  title: string;
  body: string;
  audienceKind: 'segments' | 'user';
  groups: GroupMemberType[];   // when audienceKind === 'segments'
  recipient: string;           // when audienceKind === 'user' — recipient display name
  channel: CommsChannel;
  priority: NotifPriority;
  category: NotifCategory;
  election: string;            // election id, or '' for general / all elections
  status: NotifStatus;
  reach: number;               // recipients reached (1 for a single user)
  when: string;                // relative-time / schedule label (deterministic, no Date)
  created: string;             // ISO date (YYYY-MM-DD)
}

export const MANAGED_NOTIFICATIONS: NotifItem[] = [
  { id: 'NT-700', title: 'Polls open — begin live monitoring', body: 'Voting has officially started. Begin live monitoring of your assigned polling units and submit updates promptly.', audienceKind: 'segments', groups: ['Polling Unit Agents', 'Eyewitness Reporters'], recipient: '', channel: 'Push', priority: 'critical', category: 'Reminder', election: 'EL-2027-PRES', status: 'sent', reach: 63402, when: '5m ago', created: '2026-02-12' },
  { id: 'NT-701', title: 'Security alert: avoid restricted zones', body: 'Reports of tension at select wards. Maintain a safe distance, do not engage, and escalate incidents through the app.', audienceKind: 'segments', groups: ['Eyewitness Reporters', 'Volunteers', 'Ward Coordinators'], recipient: '', channel: 'SMS', priority: 'critical', category: 'Security Alert', election: 'EL-2027-PRES', status: 'sent', reach: 52831, when: '22m ago', created: '2026-02-12' },
  { id: 'NT-702', title: 'Submit final PU results by 5PM', body: 'All polling unit agents must capture and submit the EC8A result sheet before 5PM today.', audienceKind: 'segments', groups: ['Polling Unit Agents'], recipient: '', channel: 'In-app', priority: 'important', category: 'Results', election: 'EL-2027-PRES', status: 'sent', reach: 24500, when: '1h ago', created: '2026-02-12' },
  { id: 'NT-703', title: 'State coordinators sync — 8AM', body: 'Mandatory pre-election coordination call for all state coordinators ahead of the governorship poll.', audienceKind: 'segments', groups: ['State Coordinators'], recipient: '', channel: 'WhatsApp', priority: 'important', category: 'Logistics', election: 'EL-2026-GOV-LA', status: 'scheduled', reach: 37, when: 'Feb 14, 8AM', created: '2026-02-11' },
  { id: 'NT-704', title: 'Volunteer briefing — Lagos', body: 'Lagos volunteers should report to the Ikeja coordination office by 9AM for accreditation and kit collection.', audienceKind: 'segments', groups: ['Volunteers'], recipient: '', channel: 'Email', priority: 'normal', category: 'Logistics', election: 'EL-2026-GOV-LA', status: 'scheduled', reach: 5120, when: 'Feb 13, 9AM', created: '2026-02-11' },
  { id: 'NT-705', title: 'Payout processed', body: 'Your reporter payout of ₦12,000 has been approved and processed. Funds arrive within 24 hours.', audienceKind: 'user', groups: [], recipient: 'Amara Okonkwo', channel: 'Push', priority: 'normal', category: 'Finance', election: '', status: 'sent', reach: 1, when: '3h ago', created: '2026-02-12' },
  { id: 'NT-706', title: 'Account verification complete', body: 'Your KYC verification is approved. You now have full access to result-submission features.', audienceKind: 'user', groups: [], recipient: 'Bola Ahmed', channel: 'In-app', priority: 'normal', category: 'General', election: '', status: 'sent', reach: 1, when: '5h ago', created: '2026-02-12' },
  { id: 'NT-707', title: 'Platform maintenance window', body: 'Scheduled maintenance Saturday 1AM–2AM. The app may be briefly unavailable during this window.', audienceKind: 'segments', groups: ['Admin Teams'], recipient: '', channel: 'Email', priority: 'normal', category: 'System', election: '', status: 'draft', reach: 16, when: '—', created: '2026-02-10' },
];

/* ─── Audit log seed (immutable record of privileged actions) ───────────── */
export interface AuditEntry { id: string; actor: string; action: string; target: string; flagged: boolean; time: string; }
export const AUDIT_LOG_SEED: AuditEntry[] = [
  { id: 'LOG-9920', actor: 'Chinedu Okafor (SA-00)', action: 'permission:grant',   target: 'COR-24 → reports:full',  flagged: true,  time: 'Feb 12, 09:41' },
  { id: 'LOG-9919', actor: 'Ngozi Eze (FIN-20)',     action: 'payout:propose',     target: 'PO-7001 · ₦92,000',      flagged: false, time: 'Feb 12, 09:30' },
  { id: 'LOG-9918', actor: 'Ibrahim Musa (TNS-22)',  action: 'user:suspend',       target: 'U-10238 · Halima Yusuf', flagged: false, time: 'Feb 12, 09:12' },
  { id: 'LOG-9917', actor: 'Chinedu Okafor (SA-00)', action: 'admin_user:invite',  target: 'AU-013 · Sade Williams', flagged: false, time: 'Feb 12, 08:55' },
  { id: 'LOG-9916', actor: 'Tunde Adeyemi (ERR-11)', action: 'result:publish',     target: 'RB-905 · Surulere',      flagged: false, time: 'Feb 11, 18:20' },
  { id: 'LOG-9915', actor: 'Funke Akintola (KYC-23)',action: 'kyc_doc:reject',     target: 'KYC-3306 · Uche Madu',   flagged: false, time: 'Feb 11, 16:04' },
];

/* ─── Dashboard KPIs / chart series ─────────────────────────────────────── */
export const DASHBOARD_STATS = {
  totalUsers: 38902,
  activeEyewitnesses: 12410,
  reportsToday: 1842,
  pendingReports: 217,
  kycPending: 4,
  payoutsPending: 2,
  donationsToday: 425000,
  openTickets: 3,
  adminCount: 16,
  twoKeyPending: 3,
};

export const STATE_ACTIVITY = [
  { state: 'Lagos',   reports: 4210, share: 100 },
  { state: 'Kano',    reports: 3180, share: 76 },
  { state: 'Oyo',     reports: 2640, share: 63 },
  { state: 'Rivers',  reports: 2110, share: 50 },
  { state: 'Kaduna',  reports: 1980, share: 47 },
  { state: 'Anambra', reports: 1720, share: 41 },
];

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
