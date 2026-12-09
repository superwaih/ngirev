// Extract EC8A data for every Osun 2026 Governorship polling-unit sheet on
// ERAD's download ledger. Resumable: one JSON per PU in out/extract/, skips
// existing files, so re-running picks up only NEW sheets as the ledger grows.
// Usage: node scripts/osun26/extract.mjs [concurrency]
import fs from 'node:fs';
import path from 'node:path';

const DIR = import.meta.dirname;
const EXT = path.join(DIR, 'out', 'extract');
const TMP = '/tmp/ec8a-osun26';
fs.mkdirSync(EXT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const KEY = process.env.AI_INTEGRATIONS_GEMINI_API_KEY;
const BASE = process.env.AI_INTEGRATIONS_GEMINI_BASE_URL;
if (!KEY || !BASE) { console.error('missing gemini env'); process.exit(1); }

// Same ledger strategy as /api/osun-sheets: dedicated osun26 endpoint first,
// generic ledger fallback, filtered to Osun "29-…" completed rows.
const DOWNLOAD_URLS = [
  'https://erad.ng/api/api_get_downloads_osun26',
  'https://erad.ng/api/api_get_downloads_ekiti26',
];
async function fetchLedger() {
  for (const url of DOWNLOAD_URLS) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) continue;
      const body = await r.json().catch(() => null);
      if (Array.isArray(body)) return body;
    } catch { /* next */ }
  }
  // Fallback: the app's own cached sheet map (pu_code → url).
  try {
    const r = await fetch('http://127.0.0.1:5000/api/osun-sheets', { signal: AbortSignal.timeout(20000) });
    const body = await r.json();
    if (body?.sheets) {
      return Object.entries(body.sheets).map(([pu_code, url]) => ({ pu_code, url, download_status: 'completed' }));
    }
  } catch { /* fall through */ }
  throw new Error('no download ledger available upstream');
}

const byCode = new Map(); // pu_code -> url (last write wins, like /api/osun-sheets)

// Primary source: the IReV crawl (scripts/osun26/irev-sheets.mjs) — one
// document URL per reported PU, straight from INEC's portal backend. Run that
// script first to refresh it; erad's ledger lags far behind on election day.
const IREV_SHEETS = path.join(DIR, 'out', 'irev-sheets.json');
if (fs.existsSync(IREV_SHEETS)) {
  const { sheets, fetchedAt } = JSON.parse(fs.readFileSync(IREV_SHEETS, 'utf8'));
  for (const [code, url] of Object.entries(sheets)) {
    if (/^29-\d{2}-\d{2}-\d{3}$/.test(code) && /^https:\/\//.test(url)) byCode.set(code, url);
  }
  console.log(`irev sheet map (${fetchedAt}): ${byCode.size}`);
}

// Secondary: erad's download ledger (may carry PUs IReV has since replaced).
try {
  const ledger = await fetchLedger();
  for (const r of ledger) {
    if (!r.pu_code?.startsWith('29-') || !r.url) continue;
    if (String(r.download_status ?? '').toLowerCase() !== 'completed') continue;
    if (!/^https:\/\//.test(r.url)) continue;
    if (!byCode.has(r.pu_code)) byCode.set(r.pu_code, r.url);
  }
} catch (e) {
  if (byCode.size === 0) throw e; // no source at all
  console.log('ledger unavailable — proceeding with IReV sheet map only');
}
const tasks = [...byCode.entries()].map(([code, url]) => ({ code, url }));
console.log(`total sheets to process: ${tasks.length}`);

// The 15 parties on the Osun 2026 Governorship ballot, in EC8A row order
// (verified against an actual sheet: A, AA, AAC, ADC, ADP, APC, APGA, APM,
// APP, BP, NNPP, PRP, SDP, YPP, ZLP — no LP/PDP/NRM columns on this form).
const PARTIES = ['A','AA','AAC','ADC','ADP','APC','APGA','APM','APP','BP','NNPP','PRP','SDP','YPP','ZLP'];
const PROMPT = `This is a scanned INEC Nigeria Form EC8A (polling unit result sheet) from the Osun State 2026 Governorship election. Extract as JSON:
{"registered":int|null,"accredited":int|null,"rejected":int|null,"validVotes":int|null,"totalVotesCast":int|null,"votes":{"A":int,"AA":int,"AAC":int,"ADC":int,"ADP":int,"APC":int,"APGA":int,"APM":int,"APP":int,"BP":int,"NNPP":int,"PRP":int,"SDP":int,"YPP":int,"ZLP":int},"presidingOfficer":string|null,"dateOnForm":string|null,"legible":bool}
The form lists exactly these 15 parties in this order: A, AA, AAC, ADC, ADP, APC, APGA, APM, APP, BP, NNPP, PRP, SDP, YPP, ZLP. Read the "VOTES SCORED IN FIGURES" column for each; only include party keys you can actually read a figure for. Use null for unreadable scalar fields. presidingOfficer = presiding officer name as written (title-case it). legible=false only if the whole sheet is unreadable. Reply with ONLY the JSON.`;

async function fetchImg(url, dest) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 1000) throw new Error('too small');
      fs.writeFileSync(dest, buf);
      return true;
    } catch { await new Promise((s) => setTimeout(s, 2000 * (i + 1))); }
  }
  return false;
}

async function callGemini(b64, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`${BASE}/models/gemini-3-flash-preview:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [
          { inline_data: { mime_type: 'image/jpeg', data: b64 } },
          { text: PROMPT },
        ] }] }),
        signal: AbortSignal.timeout(120000),
      });
      if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const text = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') ?? '';
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error('no json in response');
      return JSON.parse(m[0]);
    } catch (e) {
      lastErr = e;
      await new Promise((s) => setTimeout(s, 3000 * (i + 1)));
    }
  }
  throw lastErr;
}

function sanitize(raw) {
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 100000 ? Math.round(v) : null);
  const votes = {};
  if (raw?.votes && typeof raw.votes === 'object') {
    for (const p of PARTIES) {
      const v = num(raw.votes[p]);
      if (v !== null) votes[p] = v;
    }
  }
  return {
    registered: num(raw?.registered),
    accredited: num(raw?.accredited),
    rejected: num(raw?.rejected),
    validVotes: num(raw?.validVotes),
    totalVotesCast: num(raw?.totalVotesCast),
    votes,
    presidingOfficer: typeof raw?.presidingOfficer === 'string' && raw.presidingOfficer.trim() ? raw.presidingOfficer.trim().slice(0, 80) : null,
    dateOnForm: typeof raw?.dateOnForm === 'string' ? raw.dateOnForm.slice(0, 20) : null,
    legible: raw?.legible !== false,
  };
}

let done = 0, skipped = 0, failed = 0;
const t0 = Date.now();

async function processTask({ code, url }) {
  const outFile = path.join(EXT, `${code}.json`);
  if (fs.existsSync(outFile)) { skipped++; return; }
  const img = path.join(TMP, `${code}.jpg`);
  try {
    if (!(await fetchImg(url, img))) throw new Error('download failed');
    const b64 = fs.readFileSync(img).toString('base64');
    const data = sanitize(await callGemini(b64));
    fs.writeFileSync(outFile, JSON.stringify({ puCode: code, docUrl: url, status: 'ok', data }));
    done++;
  } catch (e) {
    fs.writeFileSync(outFile, JSON.stringify({ puCode: code, docUrl: url, status: 'error', error: String(e).slice(0, 200) }));
    failed++;
  } finally {
    fs.rmSync(img, { force: true });
  }
}

const CONC = Number(process.argv[2]) || 6;
let idx = 0;
await Promise.all(Array.from({ length: CONC }, async () => {
  while (idx < tasks.length) {
    const i = idx++;
    await processTask(tasks[i]);
    const total = done + skipped + failed;
    if (total % 20 === 0) console.log(`${total}/${tasks.length} (ok:${done} skip:${skipped} fail:${failed}) ${((Date.now() - t0) / 60000).toFixed(1)}m`);
  }
}));
console.log(`DONE ${tasks.length} — ok:${done} skip:${skipped} fail:${failed}`);
