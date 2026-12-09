/**
 * Server-side helper: the merged Osun 2026 polling-unit record set —
 * AI-collated EC8A overlay first, then ERAD's verified feed, so a verified
 * record always wins the last-write per-PU dedupe downstream.
 * Shared by /api/osun-results and /api/osun-lga-projections.
 */
import { ERAD_VERIFIED_URL, type EradRecord } from './ekitiLive';
import { fetchJsonArray } from './osunLedgerServer';
import collated from './osunCollated2026.json';

interface CollatedPu {
  votes: Record<string, number>;
  accredited: number | null;
  registered: number | null;
  validVotes?: number | null;
  totalVotesCast?: number | null;
  rejected?: number | null;
  presidingOfficer: string | null;
  docUrl?: string;
}

/**
 * Synthesize EradRecord-shaped rows from the AI-collated EC8A dataset
 * (scripts/osun26 — every figure read from the actual Form EC8A sheet image;
 * nothing is guessed). These are UNOFFICIAL and are listed BEFORE the real
 * verified-feed records so that, once erad verifies a PU, its record wins the
 * last-write dedupe in aggregateOsunLive.
 */
export function collatedOsunRecords(): EradRecord[] {
  return Object.entries((collated as { pus: Record<string, CollatedPu> }).pus).map(([code, p]) => {
    const rec: EradRecord = {
      pu_delimiter: code,
      status: 'Collated from EC8A · unofficial',
    };
    // Unknown scalars are OMITTED, never zero-filled — a blank/unreadable box
    // on the sheet must stay unknown downstream.
    if (p.accredited != null) rec.accredited_voters = String(p.accredited);
    if (p.registered != null) rec.voters_on_register = String(p.registered);
    // Ballot-accounting boxes from the EC8A sheet — used_ballot is "total
    // votes cast" (ballots found in the box), so the shared over-voting check
    // (used > accredited) and the EC8A reconciliation check both work.
    if (p.validVotes != null) rec.total_valid_votes = String(p.validVotes);
    if (p.totalVotesCast != null) rec.used_ballot = String(p.totalVotesCast);
    if (p.rejected != null) rec.rejected_ballot = String(p.rejected);
    if (p.presidingOfficer) rec.presiding_officer = p.presidingOfficer;
    if (p.docUrl) rec.result_sheet_url = p.docUrl;
    for (const [party, v] of Object.entries(p.votes)) rec[party.toLowerCase()] = String(v);
    return rec;
  });
}

/**
 * Every PU code whose result sheet was downloaded from IReV — including sheets
 * excluded from collation (blank/unfilled forms). "Result Downloaded" is about
 * sheet availability, not collatability, so this is the authoritative set for
 * the upload monitor's downloaded/pending split.
 */
export function osunSheetPuCodes(): string[] {
  const c = collated as { sheetPus?: string[]; pus: Record<string, CollatedPu> };
  return c.sheetPus ?? Object.keys(c.pus);
}

/** Collated overlay + verified feed (verified last so it wins dedupe). */
export async function fetchOsunRecords(): Promise<EradRecord[]> {
  let verified: EradRecord[] = [];
  // Shared cached node:https transport (osunLedgerServer): erad's TLS
  // handshake is ~27s under election-day load, which kills undici's 10s
  // connect timeout — and a 60s last-known-good cache keeps this route fast.
  const data = await fetchJsonArray(ERAD_VERIFIED_URL);
  if (Array.isArray(data)) {
    // Require BOTH the state label and an Osun (29-) delimiter so a
    // mislabelled record from another state can never leak into Osun.
    verified = (data as EradRecord[]).filter(
      r => (r as { state?: string }).state?.toUpperCase() === 'OSUN' && !!r.pu_delimiter?.startsWith('29-'),
    );
  }
  return [...collatedOsunRecords(), ...verified];
}
