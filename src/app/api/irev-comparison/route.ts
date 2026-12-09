import { NextResponse } from 'next/server';
import { unconnectedComparison } from '@/lib/irev-comparison';

export const dynamic = 'force-dynamic';

/** Deliberately no upstream requests until approved public source contracts exist. */
export async function GET() {
  return NextResponse.json(unconnectedComparison(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
