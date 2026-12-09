// Aggregate per-PU extraction output into the typed dataset consumed by the app.
// Reads out/registry.json + out/extract/*.json → writes app/src/data/crossRiverPres2023.json
import fs from 'node:fs';
import path from 'node:path';

const DIR = import.meta.dirname;
const OUT = path.join(DIR, 'out');
const EXT = path.join(OUT, 'extract');
const DEST = path.join(DIR, '..', '..', 'src', 'data', 'crossRiverPres2023.json');

const registry = JSON.parse(fs.readFileSync(path.join(OUT, 'registry.json'), 'utf8'));

const PARTIES = ['A','AA','AAC','ADC','ADP','APC','APGA','APM','APP','BP','LP','NNPP','NRM','PDP','PRP','SDP','YPP','ZLP'];

function readExtract(puId) {
  const f = path.join(EXT, `${puId}.json`);
  if (!fs.existsSync(f)) return null;
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; }
}

function resultsArr(votes) {
  return PARTIES.filter((p) => (votes[p] ?? 0) > 0 || ['APC','LP','NNPP','PDP','SDP','ADC'].includes(p))
    .map((p) => ({ code: p, votes: votes[p] ?? 0 }));
}

let counts = { ok: 0, no_sheet: 0, error: 0, missing: 0, unreadable: 0 };
const lgas = [];

for (const rl of registry.lgas) {
  const wards = [];
  for (const rw of rl.wards) {
    const pus = [];
    for (const rp of rw.pus) {
      const ex = readExtract(rp.id);
      let status = ex?.status ?? 'missing';
      const d = ex?.data;
      const hasVotes = status === 'ok' && d && Object.keys(d.votes || {}).length > 0;
      if (status === 'ok' && !hasVotes) status = 'unreadable';
      counts[status] = (counts[status] ?? 0) + 1;
      pus.push({
        id: rp.id,
        name: rp.name,
        code: rp.code,
        status,
        docUrl: rp.docUrl ?? null,
        results: hasVotes ? PARTIES.filter((p) => d.votes[p] !== undefined).map((p) => ({ code: p, votes: d.votes[p] })) : [],
        registered: hasVotes ? d.registered ?? null : null,
        accredited: hasVotes ? d.accredited ?? null : null,
        presidingOfficer: hasVotes ? d.presidingOfficer ?? null : null,
      });
    }
    const votes = {};
    let reg = 0, acc = 0, reported = 0;
    for (const p of pus) {
      for (const r of p.results) votes[r.code] = (votes[r.code] ?? 0) + r.votes;
      reg += p.registered ?? 0;
      acc += p.accredited ?? 0;
      if (p.results.length > 0) reported++;
    }
    wards.push({
      id: rw.id, name: rw.name, code: rw.code,
      results: resultsArr(votes),
      registered: reg, accredited: acc,
      pusReported: reported, pus,
    });
  }
  const votes = {};
  let reg = 0, acc = 0, reported = 0, totalPus = 0;
  for (const w of wards) {
    for (const r of w.results) votes[r.code] = (votes[r.code] ?? 0) + r.votes;
    reg += w.registered; acc += w.accredited; reported += w.pusReported; totalPus += w.pus.length;
  }
  lgas.push({
    id: rl.id, name: rl.name, code: rl.code,
    results: resultsArr(votes),
    registered: reg, accredited: acc,
    pusReported: reported, totalPus, wards,
  });
}

const votes = {};
let reg = 0, acc = 0, reported = 0, totalPus = 0;
for (const l of lgas) {
  for (const r of l.results) votes[r.code] = (votes[r.code] ?? 0) + r.votes;
  reg += l.registered; acc += l.accredited; reported += l.pusReported; totalPus += l.totalPus;
}

const dataset = {
  meta: {
    election: '2023 Presidential Election',
    scope: 'Cross River State',
    dateLabel: 'Saturday, 25 February 2023',
    source: 'INEC IReV Form EC8A result sheets (AI-extracted)',
    generatedAt: new Date().toISOString(),
  },
  results: resultsArr(votes),
  registered: reg,
  accredited: acc,
  pusReported: reported,
  totalPus,
  lgas,
};

fs.writeFileSync(DEST, JSON.stringify(dataset));
console.log(`state totals:`, dataset.results.filter((r) => r.votes > 0).sort((a, b) => b.votes - a.votes).slice(0, 5));
console.log(`reg=${reg} acc=${acc} pus=${reported}/${totalPus}`);
console.log('extract statuses:', counts);
console.log('wrote', DEST);
