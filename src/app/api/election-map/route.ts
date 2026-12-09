import { NextResponse } from 'next/server';
import { getElectionMap } from '@/lib/server/election-map';
import { GeographyInputError } from '@/lib/server/irev-geography';

export const runtime = 'nodejs';
export const maxDuration = 60;
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const election = params.get('election');
  if (election !== 'ekiti-2026' && election !== 'osun-2026') {
    return NextResponse.json({ error: 'Unsupported election.' }, { status: 400 });
  }
  try {
    const response = await getElectionMap(election, {
      state: params.get('state') || undefined,
      lga: params.get('lga') || undefined,
      ward: params.get('ward') || undefined,
    });
    return NextResponse.json(response, { headers: { 'Cache-Control': 'public, max-age=30' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof GeographyInputError ? error.message : 'Election map data could not be loaded.' },
      { status: error instanceof GeographyInputError ? 400 : 503 });
  }
}
