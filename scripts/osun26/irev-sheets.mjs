// Crawl INEC IReV for the Osun 2026 Governorship election: every ward's
// polling units + their EC8A result-sheet document URLs.
// Writes out/irev-sheets.json  { "29-LL-WW-NNN": "https://…jpg", … }
// Resumable-ish: full re-crawl each run (332 ward calls), ~2-3 min.
// Usage: node scripts/osun26/irev-sheets.mjs
import fs from 'node:fs';
import path from 'node:path';

const DIR = import.meta.dirname;
const OUT = path.join(DIR, 'out');
fs.mkdirSync(OUT, { recursive: true });

const API = 'https://dolphin-app-sleqh.ondigitalocean.app/api/v1';
const EID = '6a7f788adcbc755a763f082a'; // Osun 2026 Governorship (matches erad ledger election_id)
const STATE_ID = 30; // IReV state id for Osun

async function getJson(url, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { lastErr = e; await new Promise(s => setTimeout(s, 2000 * (i + 1))); }
  }
  throw lastErr;
}

const lgas = (await getJson(`${API}/elections/${EID}/lga/state/${STATE_ID}`)).data;
const wards = lgas.flatMap(l => l.wards.map(w => w._id));
console.log(`lgas: ${lgas.length}, wards: ${wards.length}`);

const sheets = {}; // canonical "29-LL-WW-NNN" -> document url
let done = 0, withDoc = 0;
const CONC = 8;
let idx = 0;
await Promise.all(Array.from({ length: CONC }, async () => {
  while (idx < wards.length) {
    const wid = wards[idx++];
    try {
      const pus = (await getJson(`${API}/elections/${EID}/pus?ward=${wid}`)).data ?? [];
      for (const p of pus) {
        const raw = (p.pu_code ?? '').trim();          // "29/15/09/002"
        const url = p.document?.url;
        if (!url || !/^https:\/\//.test(url)) continue;
        const m = raw.match(/^29\/(\d{2})\/(\d{2})\/(\d{3})$/);
        if (!m) continue;
        sheets[`29-${m[1]}-${m[2]}-${m[3]}`] = url;
        withDoc++;
      }
    } catch (e) {
      console.error(`ward ${wid} failed: ${String(e).slice(0, 80)}`);
    }
    if (++done % 50 === 0) console.log(`${done}/${wards.length} wards, ${Object.keys(sheets).length} sheets`);
  }
}));

const file = path.join(OUT, 'irev-sheets.json');
fs.writeFileSync(file, JSON.stringify({ fetchedAt: new Date().toISOString(), eid: EID, sheets }, null, 0));
console.log(`DONE — ${Object.keys(sheets).length} unique PUs with sheets → ${file}`);
