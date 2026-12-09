import { NextRequest, NextResponse } from 'next/server';
import { GeographyInputError } from '@/lib/server/irev-geography';
import { getDonationsMap, queryForPollingUnit } from '@/lib/server/donations-map';

export const runtime = 'nodejs';
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  try {
    const pu = params.get('pu');
    const query = pu ? await queryForPollingUnit(pu) : {
      state: params.get('state') || undefined, lga: params.get('lga') || undefined, ward: params.get('ward') || undefined,
    };
    const data = await getDonationsMap(query);
    if (pu && !data.geography.items.some(item => item.id === pu)) {
      return NextResponse.json({ error: 'Polling unit not found.' }, { status: 404 });
    }
    return NextResponse.json(data, { headers: { 'Cache-Control': 'public, max-age=60' } });
  } catch (error) {
    if (error instanceof GeographyInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('Donation coverage map could not load');
    return NextResponse.json({ error: 'Coverage map unavailable. Please retry.' }, { status: 503 });
  }
}
