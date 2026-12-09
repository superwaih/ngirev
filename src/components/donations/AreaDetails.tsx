'use client';

import { ArrowRight, X } from 'lucide-react';
import type { GeographyItem, GeographyQuery, GeographyResponse } from '@/lib/irev-geography-types';
import type { DonationsMapResponse } from '@/lib/donations-map-types';
import { formatCount, metricNames, metricText, type CoverageMetric } from './use-donations-map';
import styles from './DonationsCoverageMap.module.css';

const types = { states: 'State', lgas: 'LGA', wards: 'Ward', pus: 'Polling unit' };
const metrics = Object.keys(metricNames) as CoverageMetric[];
const naira = (value: number) => `₦${formatCount(value)}`;

export default function AreaDetails({ item, geography, query, response, persistent, onClose, onExplore }: {
  item: GeographyItem; geography: GeographyResponse; query: GeographyQuery;
  response: DonationsMapResponse | null; persistent: boolean;
  onClose: () => void; onExplore: () => void;
}) {
  const type = types[geography.level];
  const stats = response?.coverage[item.id];
  const parents = geography.level === 'states' ? 'Nigeria' :
    [geography.selection.state, geography.level === 'wards' ? geography.selection.lga : undefined]
      .filter(Boolean).join(' / ') || 'Unknown';
  return <section id="donation-area-details" className={styles.detail}
    aria-label={`${persistent ? 'Selected' : 'Preview'} ${type.toLowerCase()} details`}
    aria-live={persistent ? 'polite' : 'off'}>
    <div className={styles.detailHeader}>
      <div><div className={styles.eyebrow}>{type} · {persistent ? 'Details' : 'Preview'}</div>
        <h4>{item.name}</h4><p className={styles.detailCode}>{item.id}</p></div>
      <button type="button" className={styles.button} aria-label="Close details" onClick={onClose}><X size={16} aria-hidden="true" /></button>
    </div>
    <dl>
      <dt>Area type</dt><dd>{type}</dd>
      <dt>Original area code</dt><dd>{item.id}</dd>
      <dt>Parent context</dt><dd>{parents}</dd>
      {geography.level !== 'states' && <>
        <dt>Parent area IDs</dt><dd>State: {query.state ?? 'Unknown'}{geography.level === 'wards' ? ` · LGA: ${query.lga ?? 'Unknown'}` : ''}</dd>
      </>}
      <dt>Imported polling units</dt><dd>{item.expected == null ? 'Unknown' : formatCount(item.expected)}</dd>
      <dt>Required reporter slots (model)</dt><dd>{stats ? formatCount(stats.required) : 'Unknown'}</dd>
      {metrics.map(metric => <div key={metric} style={{ display: 'contents' }}>
        <dt>{metricNames[metric]}</dt><dd>{metricText(stats, metric)}</dd>
      </div>)}
      <dt>Stipend funding gap estimate</dt><dd>{stats && response ?
        `${naira(stats.fundingGapEstimate * response.assumptions.stipend)} · ${formatCount(stats.fundingGapEstimate)} reporter slots × ${naira(response.assumptions.stipend)}` : 'Unknown'}</dd>
    </dl>
    <button type="button" className={styles.primary} onClick={onExplore}>Explore {type.toLowerCase()} <ArrowRight size={13} aria-hidden="true" /></button>
    <p className={styles.note}>Model assumptions: {response ?
      `${formatCount(response.assumptions.reportersPerPu)} reporters per PU · ${naira(response.assumptions.stipend)} stipend per reporter.` : 'Unknown.'}
      {' '}All allocations, coverage and funding are modelled estimates, not live staffing or payments.
      Open slots are indicative, not reserved places. Donations support the programme and are not earmarked for this area.</p>
  </section>;
}
