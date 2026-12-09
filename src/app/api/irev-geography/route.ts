import { NextRequest, NextResponse } from 'next/server';
import { GeographyInputError, getIrevGeography } from '@/lib/server/irev-geography';

export const runtime = 'nodejs';
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  try {
    const data = await getIrevGeography({
      state: params.get('state') || undefined,
      lga: params.get('lga') || undefined,
      ward: params.get('ward') || undefined,
    });
    return NextResponse.json(data, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  } catch (error) {
    if (error instanceof GeographyInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('IReV geography could not load');
    return NextResponse.json({ error: 'Geographic files are unavailable. Please retry.' }, { status: 503 });
  }
}
