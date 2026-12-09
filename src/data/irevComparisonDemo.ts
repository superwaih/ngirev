import type { ComparisonRecord, ComparisonResponse, PublicSheet } from '@/lib/irev-comparison';

// User-specified nationwide expectation; detailed comparison records below remain synthetic.
export const PRESIDENTIAL_DEMO_EXPECTED_PUS = 176_846;

// All numbers, ward names, PU names and codes are invented, not historical results.
const areas = [
  ['Lagos', 'Ikeja', 'Surulere'],
  ['Kano', 'Dala', 'Nassarawa'],
  ['Rivers', 'Port Harcourt', 'Obio/Akpor'],
  ['Osun', 'Osogbo', 'Ife Central'],
  ['FCT', 'Abuja Municipal', 'Bwari'],
  ['Enugu', 'Enugu North', 'Nsukka'],
] as const;
const sampleTime = '2027-02-20T12:00:00Z'; // Fictional scenario timestamp, never a real retrieval.
const parties = ['APC', 'PDP', 'LP', 'NNPP', 'ADC', 'SDP'] as const;

function makeSheet(seed: number, id: string, source: 'irev' | 'eyewitness'): PublicSheet {
  const votes = Object.fromEntries(parties.map((party, index) => [party, [120, 82, 97, 31, 9, 6][index] + (seed * (index + 3)) % 25]));
  const validVotes = Object.values(votes).reduce((a, b) => a + b, 0);
  const rejected = 5 + seed % 7;
  return {
    votes, registered: 900 + seed * 7, accredited: validVotes + rejected,
    rejected, validVotes, totalVotesCast: validVotes + rejected,
    publicSheetUrl: `/api/irev-comparison/demo-sheets/${id}/${source}`,
    retrievedAt: '', provenance: `FICTIONAL DEMO · ${source === 'irev' ? 'IReV-side' : 'eyewitness-side'} sample, not obtained from INEC or a reporter`,
  };
}

export function presidentialDemo(): ComparisonResponse {
  const records: ComparisonRecord[] = [];
  areas.forEach(([state, ...lgas], stateIndex) => {
    lgas.forEach((lga, lgaIndex) => {
      for (let wardIndex = 0; wardIndex < 2; wardIndex++) {
        for (let puIndex = 0; puIndex < 2; puIndex++) {
          const seed = records.length;
          const id = `demo-${stateIndex + 1}-${lgaIndex + 1}-${wardIndex + 1}-${puIndex + 1}`;
          let irev: PublicSheet | null = makeSheet(seed, id, 'irev');
          let eyewitness: PublicSheet | null = makeSheet(seed, id, 'eyewitness');
          const scenario = seed % 8;
          if (scenario === 0 || scenario === 3) {
            // Internally reconciled but different party allocation: 30 votes moved.
            eyewitness.votes.APC = irev.votes.APC! - 30;
            eyewitness.votes.LP = irev.votes.LP! + 30;
          } else if (scenario === 4) {
            irev = null;
          } else if (scenario === 5) {
            eyewitness = null;
          } else if (scenario === 6) {
            eyewitness.votes.APC = null;
          }
          records.push({
            id, puCode: `DEMO/${stateIndex + 1}/${lgaIndex + 1}/${wardIndex + 1}/${puIndex + 1}`,
            puName: `Sample ${puIndex === 0 ? 'Community Hall' : 'Primary School'} ${wardIndex + 1}`,
            state, lga, ward: `Demo Ward ${wardIndex + 1}`,
            irev, eyewitness, checkedAt: scenario === 7 ? null : sampleTime,
          });
        }
      }
    });
  });
  return {
    mode: 'demo',
    election: { id: 'presidential-demo', label: 'Presidential Election · Fictional demo' },
    sources: {
      irev: { status: 'demo', label: 'IReV-side sample', detail: 'Synthetic EC8A-style forms, not fetched from INEC. Six-party teaching example, not a complete official ballot.' },
      eyewitness: { status: 'demo', label: 'Eyewitness-side sample', detail: 'Synthetic reporter-side forms. No real reporter, submission or personal information is used.' },
    },
    retrievedAt: null, records,
  };
}
