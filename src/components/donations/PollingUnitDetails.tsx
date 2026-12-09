'use client';

import { ArrowRight, X } from 'lucide-react';
import type { GeographyItem, GeographyQuery, GeographyResponse } from '@/lib/irev-geography-types';
import type { DonationsMapResponse } from '@/lib/donations-map-types';
import { formatCount, metricNames, metricText, type CoverageMetric } from './use-donations-map';
import { usableCoordinates } from './polling-unit-markers';
import styles from './DonationsCoverageMap.module.css';

const metrics = Object.keys(metricNames) as CoverageMetric[];
const naira = (value: number) => `₦${formatCount(value)}`;

export default function PollingUnitDetails({ item, geography, query, response, onClose, persistent }: {
  item: GeographyItem; geography: GeographyResponse; query: GeographyQuery;
  response: DonationsMapResponse | null; onClose: () => void; persistent: boolean;
}) {
  const stats = response?.coverage[item.id];
  const canRegister = !!stats && stats.openSlots > 0;
  const plotted = usableCoordinates(item) && item.locationStatus === 'inside';
  return <section id="donation-pu-details" className={styles.detail}
    aria-label={persistent ? 'Selected polling unit details' : 'Polling unit preview details'}
    aria-live={persistent ? 'polite' : 'off'}>
    <div className={styles.detailHeader}>
      <div><div className={styles.eyebrow}>{persistent ? 'Selected polling unit' : 'Polling unit preview'}</div>
        <h4>{item.name}</h4><p className={styles.detailCode}>{item.id}</p></div>
      <button type="button" className={styles.button} onClick={onClose} aria-label="Close details"><X size={16} aria-hidden="true" /></button>
    </div>
    <dl>
      <dt>Full original PU code</dt><dd>{item.id}</dd>
      <dt>Area</dt><dd>{[geography.selection.state, geography.selection.lga, geography.selection.ward].filter(Boolean).join(' / ') || 'Unknown'}</dd>
      <dt>Exact area IDs</dt><dd>State: {query.state ?? 'Unknown'} · LGA: {query.lga ?? 'Unknown'} · Ward: {query.ward ?? 'Unknown'}</dd>
      <dt>Original coordinates (lng, lat)</dt><dd>{item.coordinates?.join(', ') ?? 'Not available'}</dd>
      <dt>Location status</dt><dd>{item.locationStatus ?? 'Unknown'}{!plotted ? ' · pin not displayed' : ' · original coordinates'}</dd>
      <dt>Registered voters</dt><dd>{item.registeredVoters == null ? 'Not available' : formatCount(item.registeredVoters)}</dd>
      <dt>Required reporter slots (model)</dt><dd>{stats ? formatCount(stats.required) : 'Unknown'}</dd>
      {metrics.map(value => <div key={value} style={{ display: 'contents' }}>
        <dt>{metricNames[value]}</dt><dd>{metricText(stats, value)}</dd>
      </div>)}
      <dt>Stipend funding gap estimate</dt><dd>{stats && response ?
        `${naira(stats.fundingGapEstimate * response.assumptions.stipend)} · ${formatCount(stats.fundingGapEstimate)} reporter slots × ${naira(response.assumptions.stipend)}` : 'Unknown'}</dd>
    </dl>
    {persistent && <div className={styles.actions}>
      {canRegister ? <a className={styles.primary} href={`/signup?role=eyewitness&pu=${encodeURIComponent(item.id)}`}>Choose for registration <ArrowRight size={13} aria-hidden="true" /></a> :
        <button type="button" className={styles.primary} disabled>Choose for registration</button>}
    </div>}
    <p className={styles.note}>{!canRegister && (stats ? 'No indicative open slots in this polling unit. ' : 'Open-slot information is unknown. ')}
      All allocations, coverage and funding are modelled estimates, not live staffing or payments.
      {persistent ? ' Eyewitness registration is not yet available. Choosing a polling unit does not reserve a place, submit an application, or guarantee a funded assignment.' :
        ' Select this polling unit to keep these details open.'}</p>
  </section>;
}
