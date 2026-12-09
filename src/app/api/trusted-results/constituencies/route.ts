import { NextRequest, NextResponse } from 'next/server';
import {
  getConstituencies,
  getConstituencyCounts,
  INEC_CONSTITUENCY_CATALOGUE_VERSION,
  INEC_CONSTITUENCY_SOURCE,
  type ConstituencyLevel,
} from '@/lib/trusted-results/constituencies';
import {
  getConstituencyMembership,
  getConstituencyMembershipReport,
  getBoundaryReviewReport,
} from '@/lib/trusted-results/constituencyMembership';

const LEVELS = new Set<ConstituencyLevel>(['senatorial', 'federal', 'state_assembly']);

export async function GET(req: NextRequest): Promise<NextResponse> {
  const params = new URL(req.url).searchParams;
  const rawLevel = params.get('level')?.trim();
  const level = rawLevel && LEVELS.has(rawLevel as ConstituencyLevel)
    ? rawLevel as ConstituencyLevel
    : undefined;
  if (rawLevel && !level) {
    return NextResponse.json({ error: 'Invalid constituency level' }, { status: 400 });
  }
  const state = params.get('state')?.trim() || undefined;
  const records = getConstituencies({ level, state }).map(record => {
    const membership = getConstituencyMembership(record.id);
    return {
      ...record,
      membershipStatus: membership.status,
      pollingUnitCount: membership.pollingUnitCount,
      registeredVoters: membership.registeredVoters,
      unresolvedReason: membership.reason,
      boundaryVersion: membership.boundaryVersion,
      boundaryLabel: membership.boundaryLabel,
      reviewSource: membership.reviewSource,
    };
  });
  const report = getConstituencyMembershipReport();
  return NextResponse.json({
    version: INEC_CONSTITUENCY_CATALOGUE_VERSION,
    source: INEC_CONSTITUENCY_SOURCE,
    counts: getConstituencyCounts(),
    membership: {
      resolved: report.resolved,
      unresolved: report.unresolved,
      byLevel: report.byLevel,
      byState: report.byState,
    },
    boundaryReview: getBoundaryReviewReport(),
    constituencies: records,
  }, {
    headers: { 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' },
  });
}