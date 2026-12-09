import geo from '@/data/donationsGeo.json';
import { GET as readCoverage } from '@/app/api/donations-coverage/route';
import { GeographyInputError, getIrevGeography } from './irev-geography';
import type { GeographyQuery } from '../irev-geography-types';
import type { CoverageMapStats, DonationsMapResponse } from '../donations-map-types';
import { allocateFunding } from '../donations-funding';
export { allocateFunding } from '../donations-funding';

type Child = { id: string; reportersNeeded: number; reportersRegistered: number };
type Coverage = {
  scope: { reportersNeeded: number; reportersRegistered: number };
  children?: Child[];
  units?: { delimiter: string; reporters: number }[];
  constants?: { REPORTERS_PER_PU: number; STIPEND_PER_REPORTER: number };
  totals?: { stipendRaised: number };
};
const normal = (name: string) => /^(fct|fct \(abuja\)|federal capital territory|abuja)$/i.test(name.trim())
  ? 'fct' : name.trim().toLowerCase().replace(/\s+/g, ' ');
async function coverageAt(params: Record<string, string> = {}): Promise<Coverage> {
  const response = readCoverage(new Request(`http://coverage.internal/?${new URLSearchParams(params)}`));
  if (!response.ok) throw new GeographyInputError('Coverage is unavailable for this area.');
  return response.json();
}

const stats = (required: number, registered: number, fundedEstimate: number): CoverageMapStats => ({
  required, registered, fundedEstimate, openSlots: Math.max(0, required - registered),
  fundingGapEstimate: Math.max(0, required - fundedEstimate), coverage: required ? registered / required * 100 : 0,
});

export async function getDonationsMap(query: GeographyQuery): Promise<DonationsMapResponse> {
  const geography = await getIrevGeography(query);
  const national = await coverageAt();
  const reportersPerPu = national.constants!.REPORTERS_PER_PU;
  const stipend = national.constants!.STIPEND_PER_REPORTER;
  let current = national;
  let funded = Math.min(national.scope.reportersRegistered, Math.floor(national.totals!.stipendRaised / stipend));
  let allocations = allocateFunding(national.children!, funded);
  const params: Record<string, string> = {};
  if (query.state) {
    const matches = geo.states.filter(state => normal(state.n) === normal(geography.selection.state ?? ''));
    if (matches.length !== 1) throw new GeographyInputError('State coverage crosswalk is unavailable.');
    params.state = matches[0].i;
    funded = allocations.get(params.state) ?? 0;
    current = await coverageAt(params);
    allocations = allocateFunding(current.children!, funded);
    if (query.lga) {
      const [sid, lid] = query.lga.split('-').map(Number);
      if (sid !== Number(params.state)) throw new GeographyInputError('LGA does not belong to this state.');
      params.lga = String(lid);
      funded = allocations.get(params.lga) ?? 0;
      current = await coverageAt(params);
      allocations = allocateFunding(current.children!, funded);
      if (query.ward) {
        params.ward = String(Number(query.ward.split('-')[2]));
        funded = allocations.get(params.ward) ?? 0;
        current = await coverageAt(params);
        allocations = allocateFunding((current.units ?? []).map(unit => ({
          id: unit.delimiter, reportersNeeded: reportersPerPu, reportersRegistered: unit.reporters,
        })), funded);
      }
    }
  }
  const coverage: DonationsMapResponse['coverage'] = {};
  for (const item of geography.items) {
    if (geography.level === 'pus') {
      const unit = current.units?.find(unit => unit.delimiter === item.id);
      coverage[item.id] = unit ? stats(reportersPerPu, unit.reporters, allocations.get(item.id) ?? 0) : null;
    } else {
      let id: string | undefined;
      if (geography.level === 'states') {
        const matches = geo.states.filter(state => normal(state.n) === normal(item.name));
        if (matches.length === 1) id = matches[0].i;
      } else id = String(Number(item.id.split('-').at(-1)));
      const child = current.children?.find(child => child.id === id);
      // Registry sizes must agree before presenting modelled coverage on a real boundary.
      coverage[item.id] = child && child.reportersNeeded === item.expected * reportersPerPu
        ? stats(child.reportersNeeded, child.reportersRegistered, allocations.get(id!) ?? 0) : null;
    }
  }
  return { geography, coverage, scope: stats(current.scope.reportersNeeded, current.scope.reportersRegistered, funded),
    assumptions: { reportersPerPu, stipend }, modelled: true };
}

export async function queryForPollingUnit(code: string): Promise<GeographyQuery> {
  if (!/^\d{2}-\d{2}-\d{2}-\d{3}$/.test(code)) throw new GeographyInputError('Invalid polling-unit code.');
  const [sid] = code.split('-');
  const state = geo.states.find(state => Number(state.i) === Number(sid));
  if (!state) throw new GeographyInputError('Unknown state.');
  const national = await getIrevGeography({});
  const matches = national.items.filter(item => normal(item.name) === normal(state.n));
  if (matches.length !== 1) throw new GeographyInputError('State crosswalk is unavailable.');
  return { state: matches[0].id, lga: code.slice(0, 5), ward: code.slice(0, 8) };
}
