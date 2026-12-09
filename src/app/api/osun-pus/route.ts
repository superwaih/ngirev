/**
 * GET /api/osun-pus?lga=<id>&ward=<id>
 * Returns the real polling-unit list for one Osun ward from src/data/pus/29.json
 * (INEC geography; keys are "<lga>-<ward>", values are [id, name, voters][]).
 * Loaded server-side with fs so the 152KB registry never ships to the client.
 */
import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { titleCase, type OsunStateTree } from '@/data/osunRace';
import { buildOsunTree } from '@/data/osunTreeServer';
import { apportion } from '@/data/osunRegister';

let cache: Record<string, [string, string, number][]> | null = null;
let treeCache: OsunStateTree | null = null;

async function registry() {
  if (!cache) {
    const p = path.join(process.cwd(), 'src', 'data', 'pus', '29.json');
    cache = JSON.parse(await fs.readFile(p, 'utf8'));
  }
  return cache!;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lga = searchParams.get('lga') ?? '';
  const ward = searchParams.get('ward') ?? '';
  if (!/^\d+$/.test(lga) || !/^\d+$/.test(ward)) {
    return NextResponse.json({ error: 'invalid lga/ward' }, { status: 400 });
  }
  const reg = await registry();
  const rows = reg[`${lga}-${ward}`];
  if (!rows) return NextResponse.json({ error: 'not found' }, { status: 404 });

  // Scale PU register figures so they sum EXACTLY to the ward's share of
  // INEC's official 2,339,233 Osun register (same apportionment as the tree).
  if (!treeCache) treeCache = await buildOsunTree();
  const wardNode = treeCache.lgas
    .find(l => Number(l.id) === Number(lga))?.wards
    .find(w => Number(w.id) === Number(ward));
  const puVoters = wardNode
    ? apportion(wardNode.voters, rows.map(r => r[2]))
    : rows.map(r => r[2]);

  return NextResponse.json({
    pus: rows.map(([i, name], idx) => ({
      id: i,
      code: `29-${lga.padStart(2, '0')}-${ward.padStart(2, '0')}-${String(i).padStart(3, '0')}`,
      name: titleCase(name),
      voters: puVoters[idx],
    })),
  });
}
