// Assemble the per-PU EC8A collation overlay for Osun 2026 from out/extract/.
// Output: src/data/osunCollated2026.json — {generatedAt, source, pus:{code:…}}.
// Only legible, successfully-extracted sheets with at least one readable party
// figure are included; everything else stays Pending in the UI (never guess).
import fs from 'node:fs';
import path from 'node:path';

const DIR = import.meta.dirname;
const EXT = path.join(DIR, 'out', 'extract');
const OUT = path.join(DIR, '..', '..', 'src', 'data', 'osunCollated2026.json');

const pus = {};
let ok = 0, skippedBad = 0;
for (const f of fs.readdirSync(EXT).sort()) {
  const rec = JSON.parse(fs.readFileSync(path.join(EXT, f), 'utf8'));
  if (rec.status !== 'ok' || !rec.data?.legible || !rec.data.votes || Object.keys(rec.data.votes).length === 0) {
    skippedBad++;
    continue;
  }
  const d = rec.data;
  pus[rec.puCode] = {
    votes: d.votes,
    accredited: d.accredited ?? null,
    registered: d.registered ?? null,
    validVotes: d.validVotes ?? null,
    totalVotesCast: d.totalVotesCast ?? null,
    rejected: d.rejected ?? null,
    presidingOfficer: d.presidingOfficer ?? null,
    dateOnForm: d.dateOnForm ?? null,
    docUrl: rec.docUrl,
  };
  ok++;
}

// Every PU whose sheet was downloaded from IReV — including sheets excluded
// from collation (blank/illegible forms). Drives the "Result Downloaded"
// count, which is about sheet availability, not collatability.
const sheetPus = fs.readdirSync(EXT).filter(f => f.endsWith('.json')).map(f => f.replace('.json', '')).sort();

const out = {
  generatedAt: new Date().toISOString(),
  source: 'AI-collated from INEC Form EC8A polling-unit result sheets (IReV via ERAD download ledger). Unofficial until INEC declares.',
  sheetPus,
  pus,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));

// Sanity summary
const partyTotals = {};
let accTotal = 0, validTotal = 0;
for (const p of Object.values(pus)) {
  for (const [k, v] of Object.entries(p.votes)) partyTotals[k] = (partyTotals[k] ?? 0) + v;
  accTotal += p.accredited ?? 0;
  validTotal += p.validVotes ?? 0;
}
console.log(`collated PUs: ${ok} (excluded: ${skippedBad})`);
console.log('accredited total:', accTotal, 'valid total:', validTotal);
console.log('party totals:', Object.entries(partyTotals).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' '));
