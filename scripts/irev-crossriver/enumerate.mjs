// Enumerate all Cross River polling units for the 2023 Presidential election from IReV.
// Output: app/scripts/irev-crossriver/out/registry.json
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://dolphin-app-sleqh.ondigitalocean.app/api/v1';
const EID = '63f8f25b594e164f8146a213'; // Presidential 2023
const STATE_ID = 9; // Cross River
const MIRROR = 'https://irev-results.lon1.digitaloceanspaces.com';
const OUT = path.join(import.meta.dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

if (fs.existsSync(path.join(OUT, 'registry.json'))) {
  console.log('registry.json already exists — skipping enumeration');
  process.exit(0);
}

function toMirror(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  if (raw.startsWith(MIRROR)) return raw;
  const m = raw.match(/\/elections_prod\/(\d+)\/(.+)$/);
  if (!m) return null;
  return `${MIRROR}/${m[1]}/elections_prod/${m[1]}/${m[2]}`;
}

// Cross River sheets are mostly JPEG scans on the incportals cache (API exposes the
// thumbnail URL; the full-size scan is the same path without the _thumb suffix).
function toDocUrl(doc) {
  const pdf = toMirror(doc?.document_url) ?? toMirror(doc?.url);
  if (pdf) return pdf;
  for (const raw of [doc?.document_url, doc?.url]) {
    if (typeof raw === 'string' && raw.includes('inc-s3-cache.incportals.com')) {
      return raw.replace('_thumb.jpg', '.jpg');
    }
  }
  return null;
}

async function getJson(url, tries = 5) {
  let err;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0', accept: 'application/json' },
        signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      err = e;
      await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
    }
  }
  throw err;
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let idx = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (idx < items.length) {
      const i = idx++;
      out[i] = await fn(items[i], i);
    }
  }));
  return out;
}

const lgaPayload = await getJson(`${BASE}/elections/${EID}/lga/state/${STATE_ID}`);
const lgas = (lgaPayload.data || []).map((r) => ({
  id: r.lga?._id, name: r.lga?.name, code: r.lga?.code,
  wards: (r.wards || []).map((w) => ({ id: w._id, name: w.name, code: w.code }))
    .sort((a, b) => a.code.localeCompare(b.code)),
})).filter((l) => l.id).sort((a, b) => a.code.localeCompare(b.code));

console.log(`LGAs: ${lgas.length}, wards: ${lgas.reduce((s, l) => s + l.wards.length, 0)}`);

const allWards = lgas.flatMap((l) => l.wards.map((w) => ({ ...w, lgaCode: l.code })));
let done = 0;
await mapLimit(allWards, 16, async (w) => {
  const p = await getJson(`${BASE}/elections/${EID}/pus?ward=${w.id}`);
  w.pus = (p.data || []).map((pu) => ({
    id: pu._id,
    name: pu.name,
    code: pu.pu_code || pu.code || '',
    docUrl: toDocUrl(pu.document),
    updatedAt: pu.document?.updated_at ?? null,
  })).filter((x) => x.id).sort((a, b) => a.code.localeCompare(b.code));
  done++;
  if (done % 20 === 0) console.log(`wards done: ${done}/${allWards.length}`);
});

for (const l of lgas) for (const w of l.wards) {
  const src = allWards.find((x) => x.id === w.id);
  w.pus = src?.pus ?? [];
}

const totalPus = lgas.reduce((s, l) => s + l.wards.reduce((t, w) => t + w.pus.length, 0), 0);
const withDocs = lgas.reduce((s, l) => s + l.wards.reduce((t, w) => t + w.pus.filter((p) => p.docUrl).length, 0), 0);
console.log(`PUs: ${totalPus}, with sheets: ${withDocs}`);

fs.writeFileSync(path.join(OUT, 'registry.json'), JSON.stringify({ eid: EID, stateId: STATE_ID, state: 'CROSS RIVER', lgas }, null, 1));
console.log('wrote out/registry.json');
