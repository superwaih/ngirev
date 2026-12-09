import { PARTIES } from '@/data/electionData';
import type { ElectionMapArea, ElectionMapLayer, ElectionMapResponse } from '@/lib/election-map-types';

export const layerNames: Record<ElectionMapLayer, string> = {
  results: 'Results · leading party', demographics: 'Demographics · registered voters',
  irev: 'IReV · linked sheets', incidents: 'Incidents', turnout: 'Turnout · accreditation-based proxy',
};
export const count = (value: number | null | undefined) =>
  value == null ? 'Unknown' : value.toLocaleString('en-NG', { maximumFractionDigits: 1 });
export const safeSheetUrl = (url: string | null | undefined) => {
  try { return url && new URL(url).protocol === 'https:' ? url : null; } catch { return null; }
};
export function layerValue(area: ElectionMapArea | undefined, layer: ElectionMapLayer, sources: ElectionMapResponse['sources'] | undefined) {
  if (!area) return null;
  if (layer === 'demographics') return area.demographics.registered;
  if (layer === 'irev') return sources?.sheetsAvailable ? area.sheets : null;
  if (layer === 'incidents') return area.incidents.count;
  if (layer === 'turnout') return sources?.resultsAvailable && area.turnoutPus > 0 ? area.turnout : null;
  return sources?.resultsAvailable && area.reported > 0 ? area.validVotes : null;
}
export function metricText(area: ElectionMapArea | undefined, layer: ElectionMapLayer, sources: ElectionMapResponse['sources'] | undefined) {
  const value = layerValue(area, layer, sources);
  if (layer === 'results') {
    if (!sources?.resultsAvailable) return 'Results unavailable';
    if (!area || !area.reported || area.validVotes == null) return 'No readable results';
    if (area.tied) return 'Tied · no single leading party';
    return area.leader ? `${area.leader} leading · not a declared winner` : 'No leading party';
  }
  if (value == null) return 'Unknown / unavailable';
  return `${count(value)}${layer === 'turnout' ? '% · partial proxy' : layer === 'incidents' && area?.incidents.simulated ? ' · SIMULATED' : ''}`;
}
export function metricView(area: ElectionMapArea | undefined, layer: ElectionMapLayer, sources: ElectionMapResponse['sources'] | undefined, max: number) {
  const value = layerValue(area, layer, sources);
  const text = metricText(area, layer, sources);
  if (value == null || (layer === 'results' && !area?.leader && !area?.tied)) return { color: '#89948e', opacity: .35, text };
  if (layer === 'results') return { color: area?.tied ? '#aa7428' : PARTIES[area!.leader!]?.color ?? '#89948e', opacity: .65, text };
  const color = layer === 'incidents' ? '#aa7428' : layer === 'turnout' ? '#367e8b' : '#16734e';
  const ratio = layer === 'turnout' ? value / 100 : value / Math.max(1, max);
  return { color, opacity: value === 0 ? .12 : .25 + Math.min(1, Math.max(0, ratio)) * .55, text };
}
