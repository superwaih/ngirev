/**
 * Server-only: build the Osun LGA/ward tree from the real INEC geography
 * (donationsGeo.json). Shared by the /results/osun-2026 page and the
 * /api/osun-uploads route so both work over the identical geography.
 */
import { promises as fs } from 'fs';
import path from 'path';
import { titleCase, type OsunStateTree } from './osunRace';
import { OSUN_OFFICIAL_REGISTER, apportion } from './osunRegister';

interface GeoWard { i: string; n: string; p: number; v: number }
interface GeoLga { i: string; n: string; p: number; v: number; w: number; wards: GeoWard[] }
interface GeoState { i: string; n: string; p: number; v: number; w: number; l: number; lgas: GeoLga[] }

export async function buildOsunTree(): Promise<OsunStateTree> {
  const p = path.join(process.cwd(), 'src', 'data', 'donationsGeo.json');
  const geo = JSON.parse(await fs.readFile(p, 'utf8')) as { states: GeoState[] };
  const osun = geo.states.find(s => s.n === 'OSUN');
  if (!osun) throw new Error('Osun geography missing from donationsGeo.json');

  // Scale the register to INEC's official 2,339,233 total for the 2026 race:
  // official state total → LGAs → wards, proportional to the geography's last
  // published register, with exact rollups at every level (largest remainder).
  const lgaVoters = apportion(OSUN_OFFICIAL_REGISTER, osun.lgas.map(l => l.v));

  return {
    name: 'Osun',
    pus: osun.p,
    voters: OSUN_OFFICIAL_REGISTER,
    wards: osun.w,
    lgas: osun.lgas.map((l, li) => {
      const wardVoters = apportion(lgaVoters[li], l.wards.map(w => w.v));
      return {
        id: l.i,
        name: titleCase(l.n),
        pus: l.p,
        voters: lgaVoters[li],
        wards: l.wards.map((w, wi) => ({ id: w.i, name: titleCase(w.n), pus: w.p, voters: wardVoters[wi] })),
      };
    }),
  };
}
