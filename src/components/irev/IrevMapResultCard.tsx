'use client';

import { useState, type CSSProperties } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import { buildCollation, compareRecord, type ComparisonRecord } from '@/lib/irev-comparison';
import { metricNames, statuses } from '@/lib/irev-map-metrics';
import styles from './IrevMapResultCard.module.css';

const count = (value: number | null | undefined) => value == null ? 'Unavailable' : value.toLocaleString('en-NG');
const levels: Record<GeographyResponse['level'], string> = { states: 'State', lgas: 'LGA', wards: 'Ward', pus: 'Polling unit' };
const fieldNames = {
  registered: 'Registered', accredited: 'Accredited', validVotes: 'Valid votes',
  rejected: 'Rejected', totalVotesCast: 'Total cast',
} as const;
const readable = (value: unknown): number | null =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;

export function safePublicSheetUrl(value: string | null) {
  if (!value) return null;
  if (/^\/api\/irev-comparison\/demo-sheets\/[A-Za-z0-9_-]+\/(?:irev|eyewitness)$/.test(value)) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export default function IrevMapResultCard({ item, records, level, demo, persistent, close, explore }: {
  item: GeographyItem; records: ComparisonRecord[]; level: GeographyResponse['level']; demo: boolean;
  persistent: boolean; close: () => void; explore?: () => void;
}) {
  const [visibleRecords, setVisibleRecords] = useState(10);
  const irev = buildCollation(records, 'irev');
  const eyewitness = buildCollation(records, 'eyewitness');
  const parties = [...new Set([...Object.keys(irev?.partyTotals ?? {}), ...Object.keys(eyewitness?.partyTotals ?? {}),
    ...records.flatMap(record => [...Object.keys(record.irev?.votes ?? {}), ...Object.keys(record.eyewitness?.votes ?? {})])])].sort();
  const counts = Object.fromEntries(statuses.map(status => [status, 0]));
  for (const record of records) counts[compareRecord(record).status]++;
  const linked = new Set(records.map(record => record.puCode)).size;
  const coverage = item.expected > 0 ? Math.min(100, linked / item.expected * 100) : null;
  const color = counts.discrepancy ? '#8e4036' : records.length ? '#426750' : '#53675e';
  return <article className={styles.card} style={{ '--comparison-color': color } as CSSProperties}
    id={level === 'pus' ? 'irev-pu-details' : 'irev-area-details'}
    aria-label={`${item.name} comparison evidence`}>
    <div className={styles.closeDock}><button type="button" className={styles.close} onClick={close} aria-label="Close location details"><X size={17} /></button></div>
    <header className={styles.header}>
      <span className={styles.badge}>{demo ? 'Demo / synthetic evidence' : 'Public comparison evidence'}</span>
      <h4>{item.name}</h4>
      <p>{levels[level]} · EC8A source comparison</p>
      <p className={styles.code}>{item.id} · {persistent ? 'Selected location' : 'Hover / keyboard preview'}</p>
      <div className={styles.total}><strong>{records.length ? count(linked) : 'Unavailable'}</strong> {demo ? 'synthetic sample records' : 'linked polling units'}</div>
    </header>
    <div className={styles.body}>
      <div className={styles.coverage}><strong>{demo
        ? `${count(linked)} synthetic records · ${count(item.expected)} imported PUs expected (separate register)`
        : `${count(linked)} linked / ${count(item.expected)} imported PUs expected`}</strong>
        {!demo && records.length > 0 && coverage !== null && <progress max={100} value={coverage} aria-label="Linked comparison coverage" />}</div>
      <p>{demo ? 'Synthetic sample size is not real evidence coverage. No coverage percentage is calculated against the imported register.'
        : 'Coverage is loaded evidence only, not a measure of turnout or complete election results. Imported expectations are geographic register counts.'}</p>
      {!records.length && <p><strong>{level === 'pus' ? 'No EC8A comparison linked for this real PU.' : 'No linked comparison data for this location.'}</strong> Missing evidence is not zero votes.</p>}
      {records.length > 0 && !parties.length && <p><strong>Party vote breakdown unavailable.</strong> No party fields are present in the linked sheets; no votes have been inferred.</p>}
      {demo && <p>Synthetic demonstration only. Demo evidence can be grouped by state and LGA; fictional wards and PU codes have no real geographic crosswalk.</p>}
      <div className={styles.statuses} aria-label="Comparison status counts">
        {statuses.map(status => <div key={status}><span>{metricNames[status]}</span><strong>{records.length ? count(counts[status]) : '—'}</strong></div>)}
      </div>
    </div>
    {parties.length > 0 && <table className={styles.table} aria-label="Source-specific party votes">
      <thead><tr><th scope="col">Party</th><th scope="col">INEC IReV</th><th scope="col">Eyewitness</th></tr></thead>
      <tbody>{parties.map(party => <tr key={party}>
        <td><span className={styles.party}><span className={styles.monogram} aria-hidden="true">{party.slice(0, 4)}</span>{party}</span></td>
        {[irev, eyewitness].map((source, index) => <td key={index}><strong>{count(source?.partyTotals[party])}</strong>
          <small>{source?.partyReadCounts[party] ?? 0} readable / {source?.sheetCount ?? 0} source sheets</small></td>)}
      </tr>)}</tbody>
    </table>}
    <footer className={styles.footer}>
      <p><strong>IReV: {count(irev?.sheetCount ?? 0)} sheets · Eyewitness: {count(eyewitness?.sheetCount ?? 0)} sheets</strong></p>
      <p>{count(records.filter(record => record.irev && record.eyewitness).length)} records have both source sheets. Source totals may cover different polling units and readable fields; do not subtract these totals to infer a discrepancy. Paired field differences are shown below.</p>
      <p>Party names only; candidate identity is not inferred. Counts are partial recorded evidence, not a declared winner. “Unavailable” means absent or unreadable; a displayed 0 is a readable zero.</p>
      {level === 'pus' && <dl className={styles.location}>
        <dt>Original PU ID</dt><dd>{item.id}</dd>
        <dt>Source coordinates</dt><dd>{item.coordinates ? `${item.coordinates.join(', ')} (longitude, latitude)` : 'Not available'}</dd>
        <dt>Location status</dt><dd>{item.locationStatus ?? 'Not available'}</dd>
        <dt>Registered voters</dt><dd>{item.registeredVoters == null ? 'Not available' : count(item.registeredVoters)} · register only, NOT election votes</dd>
      </dl>}
      {explore && <button type="button" className={styles.explore} onClick={explore}>Explore {item.name}<ArrowRight size={14} /></button>}
    </footer>
    {records.length > 0 && <details className={styles.evidence}>
      <summary>Paired fields, sheet links &amp; provenance ({count(records.length)} records)</summary>
      {records.slice(0, visibleRecords).map(record => {
        const comparison = compareRecord(record);
        const parties = [...new Set([...Object.keys(record.irev?.votes ?? {}), ...Object.keys(record.eyewitness?.votes ?? {})])].sort();
        const fields = [
          ...parties.map(party => ({ field: party, label: party, irev: readable(record.irev?.votes[party]), eyewitness: readable(record.eyewitness?.votes[party]) })),
          ...Object.entries(fieldNames).map(([field, label]) => ({
            field, label,
            irev: readable(record.irev?.[field as keyof typeof fieldNames]),
            eyewitness: readable(record.eyewitness?.[field as keyof typeof fieldNames]),
          })),
        ];
        return <section className={styles.record} key={record.id} aria-label={`${record.puCode} source details`}>
          <h5>{record.puName} · {record.puCode}</h5>
          <p>{record.state} / {record.lga} / {record.ward}</p>
          <p><strong>{metricNames[comparison.status]}</strong> · Checked: {record.checkedAt ?? 'Not yet checked'}</p>
          <table aria-label={`${record.puCode} source fields`}>
            <thead><tr><th scope="col">Field</th><th scope="col">IReV</th><th scope="col">Eyewitness</th><th scope="col">Eye − IReV</th></tr></thead>
            <tbody>{fields.map(row => <tr key={row.field}><th scope="row">{row.label}</th>
              <td>{count(row.irev)}</td><td>{count(row.eyewitness)}</td><td>{count(comparison.differences.find(difference => difference.field === row.field)?.difference)}</td></tr>)}</tbody>
          </table>
          {!comparison.differences.length && <p>No paired, checked field comparison available. Source values are shown independently.</p>}
          {(['irev', 'eyewitness'] as const).map(source => {
            const sheet = record[source];
            const url = safePublicSheetUrl(sheet?.publicSheetUrl ?? null);
            return <div key={source}><p><strong>{source === 'irev' ? 'INEC IReV' : 'Eyewitness'}</strong>: {sheet ? `${sheet.provenance} · Retrieved: ${sheet.retrievedAt || 'Unavailable'}` : 'Source sheet unavailable'}</p>
              {url ? <p><a href={url} target="_blank" rel="noopener noreferrer">Open {source === 'irev' ? 'IReV' : 'eyewitness'} public sheet</a></p> : <p>No public-safe sheet link available.</p>}
            </div>;
          })}
        </section>;
      })}
      {visibleRecords < records.length && <button className={styles.more} type="button" onClick={() => setVisibleRecords(value => value + 10)}>Show next records ({records.length - visibleRecords} remaining)</button>}
    </details>}
  </article>;
}
