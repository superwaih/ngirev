export type PublicFaqItem = {
  q: string;
  a: string;
};

export const CONTACT_FAQ_TABS = ['General', 'Account Setup', 'Technical', 'Privacy & Data'] as const;

export const CONTACT_FAQ_ITEMS: Record<string, PublicFaqItem[]> = {
  General: [
    {
      q: 'An Eyewitness is…',
      a: 'An Eyewitness is a verified citizen reporter who attends a polling unit on election day to observe, document, and report activities in real-time through the NGelectionpolls platform. They form the backbone of our monitoring network.',
    },
    {
      q: 'Is NGelectionpolls free to use?',
      a: 'Yes. The platform is completely free for Eyewitness Reporters, Subscribers, and Volunteers. We are a non-partisan, non-profit initiative funded by donations and partner organisations.',
    },
    {
      q: 'Which Elections and States does NGelectionpolls cover?',
      a: 'We cover all 36 states and the FCT across federal, state, and local government elections in Nigeria — monitoring all 176,000+ polling units nationwide.',
    },
    {
      q: 'Can Subscribers and Volunteers become an Eyewitness?',
      a: 'Absolutely. Any registered user can apply to upgrade their account to Eyewitness Reporter. You will need to complete identity verification and our online training course before your first election assignment.',
    },
  ],
  'Account Setup': [
    {
      q: 'How do I verify my identity?',
      a: 'During registration, you will be prompted to upload a government-issued ID (NIN, Voters Card, or International Passport). Our verification team reviews submissions within 24 hours.',
    },
    {
      q: 'Can I link multiple roles to one account?',
      a: 'Yes. You can hold multiple roles and switch between them from your dashboard at any time without creating a new account.',
    },
  ],
  Technical: [
    {
      q: 'What devices are supported?',
      a: 'NGelectionpolls works on any modern web browser and we have native iOS and Android apps (coming soon). Reports can be submitted even on low-bandwidth connections.',
    },
    {
      q: 'What happens if I lose internet access at a polling unit?',
      a: 'The mobile app supports offline submissions. Reports are queued locally and automatically synced once connectivity is restored.',
    },
  ],
  'Privacy & Data': [
    {
      q: 'Is my identity kept confidential?',
      a: 'Yes. Eyewitness identities are never disclosed publicly. All submissions are anonymised before publication to protect reporters from potential threats.',
    },
    {
      q: 'How is my data stored and protected?',
      a: 'All data is encrypted at rest and in transit using AES-256 and TLS 1.3. We comply with NDPA (Nigeria Data Protection Act) and never sell data to third parties.',
    },
  ],
};

export const RESOURCE_FAQS: PublicFaqItem[] = [
  {
    q: 'How do I become an accredited Eyewitness Reporter?',
    a: 'Complete registration on the platform, upload a valid Permanent Voters Card (PVC), and pass our identity verification process. Only one Eyewitness Reporter is accredited per polling unit on a first-come, first-served basis.',
  },
  {
    q: 'Is NGElectionPolls affiliated with any political party?',
    a: 'No. NGElectionPolls is strictly non-partisan. We do not endorse, support, or affiliate with any political party, candidate, or government body. Our mission is transparency and democratic accountability.',
  },
  {
    q: 'How are submitted reports verified?',
    a: 'Reports are cross-referenced against official INEC collation data using our AI fact-check system. Discrepancies trigger a secondary manual review by our operations team before publication.',
  },
  {
    q: 'Can Eyewitness Reporters earn compensation?',
    a: 'Yes. Verified and approved Eyewitness Reporters are eligible for compensation via our incentive programme. Bank details collected during registration are used. Payments are processed after election results are certified.',
  },
  {
    q: 'What should I do if I witness violence at my polling unit?',
    a: 'Use the Incident Report feature in the app immediately. Your report is timestamped and geo-tagged, then escalated to our operations team and relevant security agencies. Your identity is fully protected.',
  },
  {
    q: 'Can I monitor more than one polling unit?',
    a: 'No. Each Eyewitness Reporter is assigned to exactly one polling unit on election day. This ensures the accuracy and integrity of the reports we publish to the public.',
  },
];

export const DIASPORA_FAQS: PublicFaqItem[] = [
  {
    q: 'Can I support election protection if I do not live in Nigeria?',
    a: 'Yes. Diaspora citizens can support the work financially, volunteer remotely, share verified information and help trusted people in Nigeria participate safely.',
  },
  {
    q: 'Is NGelectionpolls affiliated with a political party?',
    a: 'No. NGelectionpolls is citizen-powered and non-partisan. Our work is focused on credible evidence, equal visibility and public accountability across parties and regions.',
  },
  {
    q: 'How do I know where support goes?',
    a: 'We publish the work behind the watch and make our accountability tools available publicly. Visit the transparency page to understand the evidence, activity and stewardship behind the mission.',
  },
  {
    q: 'Can a diaspora group partner with NGelectionpolls?',
    a: 'We welcome conversations with community groups, professional networks, student associations, media and civic organisations. Contact the team with what you have in mind.',
  },
];