// Extract EC8A data for every Cross River 2023 Presidential polling unit.
// Resumable: writes one JSON per PU into out/extract/, skips existing.
// Usage: node scripts/irev-crossriver/extract.mjs [concurrency]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DIR = import.meta.dirname;
const OUT = path.join(DIR, 'out');
const EXT = path.join(OUT, 'extract');
const TMP = '/tmp/ec8a-crossriver';
fs.mkdirSync(EXT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const KEY = process.env.AI_INTEGRATIONS_GEMINI_API_KEY;
const BASE = process.env.AI_INTEGRATIONS_GEMINI_BASE_URL;
if (!KEY || !BASE) { console.error('missing gemini env'); process.exit(1); }

const registry = JSON.parse(fs.readFileSync(path.join(OUT, 'registry.json'), 'utf8'));
const tasks = [];
for (const lga of registry.lgas)
  for (const ward of lga.wards)
    for (const pu of ward.pus)
      tasks.push({ pu, ward, lga });

const PARTIES = ['A','AA','AAC','ADC','ADP','APC','APGA','APM','APP','BP','LP','NNPP','NRM','PDP','PRP','SDP','YPP','ZLP'];
const PROMPT = `This is a scanned INEC Nigeria Form EC8A (polling unit result sheet) from the 2023 Presidential election. Extract as JSON:
{"registered":int|null,"accredited":int|null,"rejected":int|null,"validVotes":int|null,"totalVotesCast":int|null,"votes":{"A":int,"AA":int,"AAC":int,"ADC":int,"ADP":int,"APC":int,"APGA":int,"APM":int,"APP":int,"BP":int,"LP":int,"NNPP":int,"NRM":int,"PDP":int,"PRP":int,"SDP":int,"YPP":int,"ZLP":int},"presidingOfficer":string|null,"dateOnForm":string|null,"legible":bool}
The party column on the form lists all 18 parties in that order; read the "VOTES SCORED IN FIGURES" column. Use null for unreadable scalar fields and omit unreadable party keys. presidingOfficer = presiding officer name as written (title-case it). legible=false only if the whole sheet is unreadable. Reply with ONLY the JSON.`;

async function fetchPdf(url, dest) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 1000) throw new Error('too small');
      fs.writeFileSync(dest, buf);
      return true;
    } catch (e) { await new Promise((s) => setTimeout(s, 2000 * (i + 1))); }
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
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [
            { inline_data: { mime_type: 'image/jpeg', data: b64 } },
            { text: PROMPT },
          ] }],
        }),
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

let done = 0, skipped = 0, failed = 0, noDoc = 0;
const t0 = Date.now();

async function processTask({ pu, ward, lga }) {
  const outFile = path.join(EXT, `${pu.id}.json`);
  if (fs.existsSync(outFile)) { skipped++; return; }
  const base = { puId: pu.id, puCode: pu.code, puName: pu.name, wardCode: ward.code, lgaCode: lga.code, docUrl: pu.docUrl };
  if (!pu.docUrl) {
    fs.writeFileSync(outFile, JSON.stringify({ ...base, status: 'no_sheet' }));
    noDoc++; return;
  }
  const isJpg = /\.jpe?g$/i.test(pu.docUrl);
  const pdf = path.join(TMP, `${pu.id}${isJpg ? '.jpg' : '.pdf'}`);
  try {
    if (!(await fetchPdf(pu.docUrl, pdf))) throw new Error('download failed');
    let img = pdf;
    if (!isJpg) {
      const prefix = path.join(TMP, pu.id);
      execFileSync('pdftoppm', ['-jpeg', '-r', '150', '-f', '1', '-l', '1', pdf, prefix], { timeout: 60000 });
      img = `${prefix}-1.jpg`;
      if (!fs.existsSync(img)) throw new Error('render failed');
    }
    const b64 = fs.readFileSync(img).toString('base64');
    const data = sanitize(await callGemini(b64));
    fs.writeFileSync(outFile, JSON.stringify({ ...base, status: 'ok', data }));
    fs.rmSync(img, { force: true });
    done++;
  } catch (e) {
    fs.writeFileSync(outFile, JSON.stringify({ ...base, status: 'error', error: String(e).slice(0, 200) }));
    failed++;
  } finally {
    fs.rmSync(pdf, { force: true });
  }
}

const CONC = Number(process.argv[2]) || 6;
let idx = 0;
await Promise.all(Array.from({ length: CONC }, async () => {
  while (idx < tasks.length) {
    const i = idx++;
    await processTask(tasks[i]);
    const total = done + skipped + failed + noDoc;
    if (total % 50 === 0) {
      const mins = ((Date.now() - t0) / 60000).toFixed(1);
      console.log(`${total}/${tasks.length} (ok:${done} skip:${skipped} fail:${failed} nodoc:${noDoc}) ${mins}m`);
    }
  }
}));
console.log(`DONE ${tasks.length} — ok:${done} skip:${skipped} fail:${failed} nodoc:${noDoc}`);
