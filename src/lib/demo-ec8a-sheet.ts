import type { ComparisonRecord, PublicSheet } from './irev-comparison';

const escape = (value: unknown) => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]!));

/** Clearly watermarked teaching sheet, deliberately no INEC seal or signature. */
export function renderDemoSheet(record: ComparisonRecord, source: 'irev' | 'eyewitness', sheet: PublicSheet) {
  const label = source === 'irev' ? 'IReV-side sample' : 'Eyewitness-side sample';
  const text = (x: number, y: number, value: unknown, size = 16, bold = false) =>
    `<text x="${x}" y="${y}" font-size="${size}"${bold ? ' font-weight="700"' : ''}>${escape(value)}</text>`;
  const box = (x: number, y: number, width: number, height: number) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="#748078"/>`;
  const figure = (value: number | null) => value === null ? 'UNREADABLE' : String(value);
  const partyRows = Object.entries(sheet.votes).map(([party, votes], index) => {
    const y = 445 + index * 38;
    return `${box(40, y, 720, 38)}${text(58, y + 25, index + 1)}${text(120, y + 25, party)}${text(470, y + 25, figure(votes), 19, true)}`;
  }).join('');
  const summary = [
    ['Registered voters', sheet.registered], ['Accredited voters', sheet.accredited],
    ['Total valid votes', sheet.validVotes], ['Rejected ballots', sheet.rejected],
    ['Total votes cast', sheet.totalVotesCast],
  ].map(([name, value], index) => {
    const y = 702 + index * 36;
    return `${box(40, y, 720, 36)}${text(56, y + 24, name)}${text(470, y + 24, figure(value as number | null), 18, true)}`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1050" viewBox="0 0 800 1050" role="img" aria-label="${escape(label)} fictional EC8A-style demonstration">
  <rect width="800" height="1050" fill="#fffdf5"/>
  <g font-family="Arial, sans-serif" fill="#173d2b">
  <rect width="800" height="56" fill="#78350f"/>
  <text x="400" y="35" text-anchor="middle" font-size="23" font-weight="700" fill="white">FICTIONAL DEMO — NOT AN INEC DOCUMENT</text>
  ${text(40, 105, 'EC8A-STYLE RESULT SHEET', 28, true)}
  ${text(40, 138, 'Presidential Election · Illustrative teaching sample', 18)}
  ${text(40, 174, label, 21, true)}
  ${text(40, 206, 'Not issued by INEC. No official seal, signature or certification.', 15)}
  ${box(40, 230, 720, 158)}
  ${text(56, 260, `State / FCT: ${record.state}    LGA / Area Council: ${record.lga}`, 16, true)}
  ${text(56, 294, `Ward: ${record.ward}`)}
  ${text(56, 328, `Polling unit: ${record.puName}`)}
  ${text(56, 362, `Fictional code: ${record.puCode}`)}
  ${text(40, 424, 'S/N       PARTY                                     VOTES RECORDED', 18, true)}
  ${partyRows}${summary}
  ${text(40, 924, 'Six selected parties for demonstration, not an official ballot.', 15)}
  ${text(40, 952, 'Signatures intentionally omitted. All numbers and PU identities are fictional.', 14)}
  ${text(40, 990, 'NGelectionpolls · EC8A comparison training sample', 16, true)}
  <g transform="translate(400 550) rotate(-30)" opacity="0.13">
    <text text-anchor="middle" font-size="88" font-weight="900">SAMPLE ONLY</text>
  </g></g></svg>`;
}
