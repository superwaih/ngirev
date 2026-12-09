/**
 * Generates src/data/osunAnalytics.ts — the Osun 2026 Demographics dataset.
 *
 * Source: scripts/erad-osun-demographics.json — REAL official figures extracted
 * from the erad.ng /demographics publication bundle (snapshot 2026-08-12):
 * per-LGA registered voters (2,339,233 statewide), gender split, 9-band age
 * demography, per-ward register totals, per-LGA PU counts, PWD by disability
 * type, and occupation ranking.
 *
 * Only PVC collection rates remain MODELLED (erad publishes PVC data for Ekiti
 * only); they are deterministic and disclosed in the UI.
 *
 * Age-band collapse: youth = 18–35, mid = 36–59, old = 60+.
 */
import { promises as fs } from 'fs';
import path from 'path';

interface AgeRow {
  total: number; age18_35: number; age36_39: number; age40_44: number; age45_49: number;
  age50_54: number; age55_59: number; age60_64: number; age65_69: number; age70Plus: number;
}
interface Source {
  asOf: string; source: string; lgas: string[];
  gender: Record<string, { female: number; male: number; total: number }>;
  age: Record<string, AgeRow>;
  wards: Record<string, { ward: string; delim: string; total: number }[]>;
  puCount: Record<string, number>;
  pwdByLga: Record<string, number>;
  pwdByType: Record<string, number>;
  occupations: { name: string; total: number }[];
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0);
}
const frac = (s: string) => hash(s) / 4294967296; // [0,1)

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).replace(/\s+/g, ' ').trim();
}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const OCC_LABELS: Record<string, string> = {
  'CIVIL SERVANT': 'Civil Servant', 'PUBLIC SERVANT': 'Public Servant', BUSINESS: 'Business',
  STUDENT: 'Student', TRADING: 'Trading', ARTISAN: 'Artisan', OTHER: 'Other',
  'FARMING/FISHING': 'Farming / Fishing', 'HOUSE WIFE': 'Housewife',
};
const PWD_LABELS: Record<string, string> = {
  others: 'Others', albinism: 'Albinism', physical: 'Physical', deafness: 'Deafness',
  blindness: 'Blindness', autism: 'Autism', stature: 'Little Stature', cognitive: 'Cognitive',
  downs: 'Down Syndrome', spinal: 'Spinal Cord',
};

async function main() {
  const p = path.join(process.cwd(), 'scripts', 'erad-osun-demographics.json');
  const src = JSON.parse(await fs.readFile(p, 'utf8')) as Source;

  const lgaBlocks: string[] = [];
  let tF = 0, tM = 0, tY = 0, tMid = 0, tO = 0, tPwd = 0, tReg = 0, tPus = 0, tWards = 0;

  for (let idx = 0; idx < src.lgas.length; idx++) {
    const key = src.lgas[idx];
    const name = titleCase(key);
    const id = slug(name);
    const g = src.gender[key];
    const a = src.age[key];
    const wards = src.wards[key];
    const pus = src.puCount[key];
    const pwd = src.pwdByLga[key] ?? 0;
    if (!g || !a || !wards || !pus) throw new Error(`missing source data for ${key}`);

    const registered = g.total;
    const wardSum = wards.reduce((s, w) => s + w.total, 0);
    if (wardSum !== registered || a.total !== registered || g.female + g.male !== registered) {
      throw new Error(`rollup mismatch for ${key}`);
    }

    // real age-band collapse
    const youth = a.age18_35;
    const mid = a.age36_39 + a.age40_44 + a.age45_49 + a.age50_54 + a.age55_59;
    const old = a.age60_64 + a.age65_69 + a.age70Plus;
    if (youth + mid + old !== registered) throw new Error(`age collapse mismatch ${key}`);

    // PVC collection is the ONLY modelled series (deterministic, disclosed in UI)
    const pvcRate = 0.93 + frac(`osun-pvc-${id}`) * 0.065; // 93–99.5%
    const pvcsPct = Math.round(pvcRate * 1000) / 10;
    const yPct = Math.round((youth / registered) * 100);
    const oPct = Math.round((old / registered) * 100);
    const mPct = 100 - yPct - oPct;

    const wardLines = wards.map(w => {
      const pvcs = Math.round(w.total * (pvcsPct / 100));
      return `    { name: ${JSON.stringify(w.ward.replace(/\s+/g, ' ').trim())}, registered: ${w.total}, pvcs: ${pvcs}, pvcsPct: ${pvcsPct}, youth: ${yPct}, mid: ${mPct}, old: ${oPct} },`;
    }).join('\n');

    tF += g.female; tM += g.male; tY += youth; tMid += mid; tO += old; tPwd += pwd;
    tReg += registered; tPus += pus; tWards += wards.length;

    lgaBlocks.push(
`  { id: '${id}', code: ${idx + 1}, name: ${JSON.stringify(name)}, registered: ${registered}, pus: ${pus}, wards: ${wards.length}, downloaded: ${pus}, female: ${g.female}, male: ${g.male}, pwd: ${pwd},
    age: { youth: ${youth}, mid: ${mid}, old: ${old} },
    wardBreakdown: [
${wardLines}
  ] },`);
  }

  if (tF + tM !== tReg || tY + tMid + tO !== tReg) throw new Error('state rollup mismatch');

  const occ = [...src.occupations].sort((x, y) => y.total - x.total);
  const occSum = occ.reduce((s, o) => s + o.total, 0);
  if (occSum !== tReg) throw new Error(`occupation sum ${occSum} != register ${tReg}`);

  const pwdTypes = Object.entries(src.pwdByType)
    .map(([k, v]) => ({ label: PWD_LABELS[k] ?? titleCase(k), count: v }))
    .sort((x, y) => y.count - x.count);
  const pwdTypeSum = pwdTypes.reduce((s, o) => s + o.count, 0);
  if (pwdTypeSum !== tPwd) throw new Error(`pwd type sum ${pwdTypeSum} != lga pwd sum ${tPwd}`);

  const out = `// ────────────────────────────────────────────────────────────────────────────
// Osun 2026 demographics dataset — powers the Osun Demographics tab.
// AUTO-GENERATED by scripts/gen-osun-analytics.ts — do not edit by hand.
//
// Source: REAL official figures from the erad.ng /demographics publication
// (snapshot ${src.asOf}): registered voters (${tReg.toLocaleString('en-US')} across ${tWards} wards,
// ${tPus} PUs, ${src.lgas.length} LGAs), gender split, age demography (collapsed from erad's
// 9 bands: youth = 18–35, mid = 36–59, old = 60+), per-ward register totals,
// PWD by disability type and occupation ranking. Only the PVC collection
// rates are MODELLED (erad publishes PVC data for Ekiti only).
// ────────────────────────────────────────────────────────────────────────────
import type { LgaAnalytics } from './ekitiAnalytics';

export const OSUN_ANALYTICS_AS_OF = '${src.asOf}';

export const OSUN_ANALYTICS_LGAS: LgaAnalytics[] = [
${lgaBlocks.join('\n')}
];

export const OSUN_DEMO_TOTALS = {
  registered: ${tReg},
  lgas: ${src.lgas.length},
  wards: ${tWards},
  pus: ${tPus},
  female: ${tF},
  male: ${tM},
  age: { youth: ${tY}, mid: ${tMid}, old: ${tO} },
};

export const OSUN_OCCUPATIONS: { label: string; count: number }[] = [
${occ.map(o => `  { label: ${JSON.stringify(OCC_LABELS[o.name] ?? titleCase(o.name))}, count: ${o.total} },`).join('\n')}
];

export const OSUN_PWD_BY_TYPE: { label: string; count: number }[] = [
${pwdTypes.map(o => `  { label: ${JSON.stringify(o.label)}, count: ${o.count} },`).join('\n')}
];
export const OSUN_PWD_TOTAL = ${tPwd};
`;

  const outPath = path.join(process.cwd(), 'src', 'data', 'osunAnalytics.ts');
  await fs.writeFile(outPath, out);
  console.log(`wrote ${outPath}: reg=${tReg} wards=${tWards} pus=${tPus} F=${tF} M=${tM} Y=${tY} Mid=${tMid} O=${tO} PWD=${tPwd}`);
}
main().catch(e => { console.error(e); process.exit(1); });
