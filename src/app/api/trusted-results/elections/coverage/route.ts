import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { getElectionCoverageCatalog } from '@/lib/trusted-results/electionCoverage';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  return NextResponse.json(getElectionCoverageCatalog());
}