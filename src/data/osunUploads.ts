/**
 * Osun 2026 — INEC IReV upload-monitoring aggregation.
 *
 * Mirrors the Ekiti 2026 upload monitor (aggregateEkitiUploads) but is driven
 * by the real Osun geography tree instead of static Ekiti constants. Consumes
 * ERAD's download ledger filtered to Osun polling units ("29-LL-WW-NNN") plus
 * the verified feed for result-sheet quality flags. Until erad.ng starts
 * publishing Osun sheets, every figure is genuinely zero — no simulation.
 */
import type { EradDownloadRecord, EradRecord, EkUploadStats, EkUploadLga, EkUploadQuality } from './ekitiLive';
import { computePuFlags } from './ekitiLive';
import { QUALITY_FLAG_ORDER, type EkFlaggedPU, type EkPendingPU, type QualityFlagKey } from './ekitiResults';
import { titleCase, type OsunStateTree } from './osunRace';
import { apportion } from './osunRegister';

/** Canonical Osun delimiter: state 29, 2-digit LGA (01–30), 2-digit ward, 3-digit PU. */
const OSUN_DELIMITER = /^29-(\d{2})-(\d{2})-(\d{3})$/;

/** One downloaded result sheet, for the per-LGA "downloaded PUs" modal. */
export interface OsunDownloadedPU {
  code: string;        // canonical 29-LL-WW-NNN
  ward: string;        // real ward name from the geography tree (or "Ward WW")
  downloadedAt: string | null; // ISO timestamp if the ledger row carries one
}

/** EkUploadStats plus the per-LGA list of downloaded polling units (keyed by LGA id). */
export type OsunUploadStats = EkUploadStats & {
  downloadedByLga: Record<string, OsunDownloadedPU[]>;
};

/**
 * Completed Osun download-ledger rows, deduped by canonical PU code
 * (last write wins). Shared by the upload aggregation and the pending-PU list
 * so both always agree on which polling units count as downloaded.
 */
export function completedOsunDownloads(records: EradDownloadRecord[]): Map<string, EradDownloadRecord> {
  const completedByCode = new Map<string, EradDownloadRecord>();
  for (const r of records) {
    const status = (r.download_status ?? '').toLowerCase();
    const isDownloaded = r.downloaded === '1' || status === 'completed';
    if (!isDownloaded) continue;

    const code = (r.pu_code ?? '').trim();
    if (!OSUN_DELIMITER.test(code)) continue; // Osun sheets only
    const lgaNum = Number(code.slice(3, 5));
    if (lgaNum < 1 || lgaNum > 30) continue;
    completedByCode.set(code, r);
  }
  return completedByCode;
}

/** Raw shape of src/data/pus/29.json — keys "<lga>-<ward>", rows [id, name, voters]. */
export type OsunPuRegistry = Record<string, [string, string, number][]>;

/**
 * Every polling unit in the real INEC registry WITHOUT a completed download in
 * the ledger — the "Pending Download" list. Registered voters use the same
 * ward-level apportionment against INEC's official 2,339,233 register as the
 * drill-down pages, so figures match the PU pages users click through to.
 */
export function computeOsunPendingPUs(
  registry: OsunPuRegistry,
  tree: OsunStateTree,
  downloadedCodes: Set<string>,
): EkPendingPU[] {
  const out: EkPendingPU[] = [];
  for (const l of tree.lgas) {
    const lgaNum = Number(l.id);
    for (const w of l.wards) {
      const wardNum = Number(w.id);
      const rows = registry[`${lgaNum}-${wardNum}`];
      if (!rows || rows.length === 0) continue;
      const voters = apportion(w.voters, rows.map(r => r[2]));
      rows.forEach(([id, name], idx) => {
        const code = `29-${String(lgaNum).padStart(2, '0')}-${String(wardNum).padStart(2, '0')}-${String(id).padStart(3, '0')}`;
        if (downloadedCodes.has(code)) return;
        out.push({
          code: String(id).padStart(3, '0'),
          name: titleCase(name),
          ward: w.name,
          lga: l.name,
          puId: code,          // canonical 29-LL-WW-NNN → drives ?pu= deep link
          wardId: `${lgaNum}-${wardNum}`,
          lgaId: String(lgaNum),
          registered: voters[idx],
        });
      });
    }
  }
  out.sort((a, b) => a.lga.localeCompare(b.lga) || a.ward.localeCompare(b.ward) || a.code.localeCompare(b.code, undefined, { numeric: true }));
  return out;
}

const emptyFlagged = (): Record<QualityFlagKey, EkFlaggedPU[]> => ({
  unreadable: [], incorrect: [], overVoting: [], reconciliation: [],
});

/**
 * Quality flags for a single Osun polling-unit record: the shared INEC checks
 * (computePuFlags) plus the EC8A ballot-accounting check for collated sheets —
 * which carry no ballot_issued figure, so the shared issued-based check never
 * fires. valid + rejected must equal total votes cast; only flags when ALL
 * THREE boxes were read from the sheet — an unreadable box must stay unknown,
 * never a flag. Shared by the upload-monitor quality aggregation and the
 * results drill-down PU badges so both always agree.
 */
export function osunPuFlags(r: EradRecord): QualityFlagKey[] {
  const opt = (v: string | undefined): number | null => {
    if (v == null) return null;
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
  };

  // Shared INEC checks minus reconciliation: computePuFlags zero-fills absent
  // ballot boxes, so its issued-based reconciliation check can false-flag a
  // record with an unreadable box. Recompute it presence-aware instead — a
  // check only fires when EVERY box it needs was actually read from the sheet;
  // an unknown box must stay unknown, never an error.
  const fl: QualityFlagKey[] = computePuFlags(r).filter(k => k !== 'reconciliation');

  const issued = opt(r.ballot_issued), unused = opt(r.unused_ballot),
    used = opt(r.used_ballot), spoilt = opt(r.spoilt_ballot);
  if (issued != null && unused != null && used != null && spoilt != null
    && unused + used + spoilt !== issued) {
    fl.push('reconciliation');
  }

  // EC8A ballot accounting for collated sheets (which carry no ballot_issued
  // figure, so the issued-based check above never fires for them):
  // valid + rejected must equal total votes cast.
  if (!fl.includes('reconciliation')) {
    const valid = opt(r.total_valid_votes), rejected = opt(r.rejected_ballot);
    if (valid != null && rejected != null && used != null && valid + rejected !== used) {
      fl.push('reconciliation');
    }
  }
  return fl;
}

export const OSUN_QUALITY_EMPTY: EkUploadQuality = {
  sampled: 0, unreadable: 0, incorrect: 0, overVoting: 0, reconciliation: 0,
  flagged: emptyFlagged(),
};

/**
 * Quality flags over ERAD's verified Osun records. Same INEC reconciliation
 * semantics as Ekiti (shared computePuFlags), but LGA names resolve through
 * the real Osun geography tree instead of Ekiti's static LGA table.
 */
export function aggregateOsunUploadQuality(verified: EradRecord[], tree: OsunStateTree): EkUploadQuality {
  const lgaByNum = new Map<number, { id: string; name: string }>();
  for (const l of tree.lgas) lgaByNum.set(Number(l.id), { id: String(l.id), name: l.name });

  // dedupe by canonical delimiter — last write wins (matches Ekiti behaviour)
  const seen = new Map<string, EradRecord>();
  for (const r of verified) {
    const d = r.pu_delimiter?.trim() ?? '';
    if (!OSUN_DELIMITER.test(d)) continue;
    seen.set(d, r);
  }

  const flagged = emptyFlagged();
  for (const [d, r] of seen) {
    const fl = osunPuFlags(r);
    if (fl.length === 0) continue;
    const [, lgaPart, wardPart, puPart] = d.split('-');
    const meta = lgaByNum.get(Number(lgaPart));
    const entry: EkFlaggedPU = {
      code: r.polling_unit_code || puPart,
      name: titleCase(r.polling_unit ?? `Polling Unit ${puPart}`),
      ward: titleCase(r.registration_area ?? `Ward ${wardPart}`),
      lga: meta?.name ?? titleCase(r.lga ?? 'Unknown LGA'),
      puId: d,
      wardId: meta ? `${meta.id}-${wardPart}` : '',
      lgaId: meta?.id ?? '',
    };
    for (const k of fl) flagged[k].push(entry);
  }
  for (const k of QUALITY_FLAG_ORDER) {
    flagged[k].sort((a, b) => a.lga.localeCompare(b.lga) || a.ward.localeCompare(b.ward) || a.code.localeCompare(b.code, undefined, { numeric: true }));
  }

  return {
    sampled: seen.size,
    unreadable: flagged.unreadable.length,
    incorrect: flagged.incorrect.length,
    overVoting: flagged.overVoting.length,
    reconciliation: flagged.reconciliation.length,
    flagged,
  };
}

/**
 * Aggregate ERAD's raw download ledger (already filtered to Osun by the
 * /api/osun-uploads proxy — but re-validated here) into the same EkUploadStats
 * shape the Ekiti Upload Monitoring tab consumes. Expected PU/ward counts come
 * from the real INEC Osun geography tree. Pure & deterministic.
 */
export function aggregateOsunUploads(
  records: EradDownloadRecord[],
  verified: EradRecord[] | undefined,
  tree: OsunStateTree,
  sheetCodes?: string[],
): OsunUploadStats {
  const downloadedByLgaNum: Record<number, number> = {};
  const downloadedByLga: Record<string, OsunDownloadedPU[]> = {};
  const hourBuckets = new Map<number, number>();

  // Dedupe completed rows by canonical PU code — a retry/duplicate ledger row
  // must never count the same polling unit twice (last write wins, matching
  // the verified-feed dedupe rule), so each PU contributes exactly one tally
  // and one hourly-bucket timestamp.
  const completedByCode = completedOsunDownloads(records);

  // The erad download ledger can lag the sheets we have actually read: any PU
  // present in the merged collated+verified record set has, by definition, a
  // downloaded result sheet. Union those codes in (no ledger timestamp → they
  // count toward totals but not the hourly-rate buckets).
  const collatedOnlyCodes = new Set<string>();
  if (verified) {
    for (const v of verified) {
      const code = (v.pu_delimiter ?? '').trim();
      if (!OSUN_DELIMITER.test(code) || completedByCode.has(code)) continue;
      const lgaNum = Number(code.slice(3, 5));
      if (lgaNum < 1 || lgaNum > 30) continue;
      collatedOnlyCodes.add(code);
    }
  }
  // Sheets downloaded from IReV but excluded from collation (blank/unfilled
  // forms) still count as downloaded — availability, not collatability.
  if (sheetCodes) {
    for (const raw of sheetCodes) {
      const code = raw.trim();
      if (!OSUN_DELIMITER.test(code) || completedByCode.has(code)) continue;
      const lgaNum = Number(code.slice(3, 5));
      if (lgaNum < 1 || lgaNum > 30) continue;
      collatedOnlyCodes.add(code);
    }
  }

  // ward-name lookup: "lgaNum-wardNum" → real ward name from the geography tree
  const wardNames = new Map<string, string>();
  for (const l of tree.lgas) {
    for (const w of l.wards) wardNames.set(`${Number(l.id)}-${Number(w.id)}`, w.name);
  }

  for (const [code, r] of completedByCode) {
    const lgaNum = Number(code.slice(3, 5));
    const wardNum = Number(code.slice(6, 8));
    downloadedByLgaNum[lgaNum] = (downloadedByLgaNum[lgaNum] ?? 0) + 1;

    let downloadedAt: string | null = null;
    const raw = r.created_at;
    if (raw) {
      const iso = raw.includes('T') ? raw : raw.replace(' ', 'T');
      const hasTz = iso.endsWith('Z') || /[+-]\d\d:?\d\d$/.test(iso);
      const dt = new Date(hasTz ? iso : iso + 'Z');
      if (!Number.isNaN(dt.getTime())) {
        downloadedAt = dt.toISOString();
        const hourEpoch = Math.floor(dt.getTime() / 3_600_000);
        hourBuckets.set(hourEpoch, (hourBuckets.get(hourEpoch) ?? 0) + 1);
      }
    }

    (downloadedByLga[String(lgaNum)] ??= []).push({
      code,
      ward: wardNames.get(`${lgaNum}-${wardNum}`) ?? `Ward ${String(wardNum).padStart(2, '0')}`,
      downloadedAt,
    });
  }
  for (const code of collatedOnlyCodes) {
    const lgaNum = Number(code.slice(3, 5));
    const wardNum = Number(code.slice(6, 8));
    downloadedByLgaNum[lgaNum] = (downloadedByLgaNum[lgaNum] ?? 0) + 1;
    (downloadedByLga[String(lgaNum)] ??= []).push({
      code,
      ward: wardNames.get(`${lgaNum}-${wardNum}`) ?? `Ward ${String(wardNum).padStart(2, '0')}`,
      downloadedAt: null,
    });
  }
  // stable order inside each LGA: by canonical code
  for (const list of Object.values(downloadedByLga)) {
    list.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
  }

  const byHour = [...hourBuckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([epoch, count]) => ({
      hour: `${String(new Date(epoch * 3_600_000).getUTCHours()).padStart(2, '0')}:00`,
      count,
    }));

  const lgas: EkUploadLga[] = [];
  let totalDownloaded = 0;
  let totalExpected = 0;
  for (const l of tree.lgas) {
    const expected = l.pus;
    const downloaded = Math.min(downloadedByLgaNum[Number(l.id)] ?? 0, expected);
    const pending = Math.max(0, expected - downloaded);
    const pct = expected > 0 ? Math.round((downloaded / expected) * 100) : 0;
    lgas.push({ id: String(l.id), name: l.name, wards: l.wards.length, expected, downloaded, pending, pct });
    totalDownloaded += downloaded;
    totalExpected += expected;
  }
  lgas.sort((a, b) => b.pct - a.pct || b.downloaded - a.downloaded || a.name.localeCompare(b.name));

  const peakRate = byHour.reduce((m, h) => Math.max(m, h.count), 0);
  // Rates are ledger-only (timestamped rows): collated-only sheets carry no
  // download timestamp, so they must not inflate the hourly average.
  const timestamped = byHour.reduce((s, h) => s + h.count, 0);
  const avgRate = byHour.length ? Math.round(timestamped / byHour.length) : 0;
  const pending = Math.max(0, totalExpected - totalDownloaded);
  const progressPct = totalExpected > 0 ? Math.round((totalDownloaded / totalExpected) * 1000) / 10 : 0;

  const quality = verified ? aggregateOsunUploadQuality(verified, tree) : OSUN_QUALITY_EMPTY;

  return {
    expected: totalExpected, downloaded: totalDownloaded, pending, progressPct,
    avgRate, peakRate, byHour, lgas, quality,
    // Individual pending-PU list needs the full 3,763-row registry; omitted
    // until Osun sheets start arriving (modal stays non-clickable).
    pendingPUs: [],
    downloadedByLga,
  };
}
