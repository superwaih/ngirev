'use client';

import { useMemo, type CSSProperties } from 'react';
import { Check, CircleAlert, Clock3, FileText, RefreshCw } from 'lucide-react';
import nigeriaMap from '@/data/nigeriaStateMap.json';
import { type ComparisonRecord, type ComparisonStatus } from '@/lib/irev-comparison';
import { comparisonStats } from '@/lib/irev-comparison-stats';
import IrevGeographyMap from './IrevGeographyMap';
import styles from './IrevComparisonStats.module.css';

const labels: Record<ComparisonStatus, string> = {
  matched: 'Matched', discrepancy: 'Discrepancies', 'irev-missing': 'Missing on IReV',
  'eyewitness-missing': 'Eyewitness missing', unreadable: 'Unreadable fields', 'not-checked': 'Not yet checked',
};
const statuses = Object.keys(labels) as ComparisonStatus[];
type Metric = 'expected' | ComparisonStatus;
const headlines = [
  { key: 'expected', label: 'Polling-unit results expected', icon: FileText },
  { key: 'matched', label: labels.matched, icon: Check },
  { key: 'discrepancy', label: labels.discrepancy, icon: CircleAlert },
  { key: 'irev-missing', label: labels['irev-missing'], icon: Clock3 },
  { key: 'not-checked', label: labels['not-checked'], icon: RefreshCw },
] as const;
const tone = (key: Metric) => ({ '--tone': key === 'expected' ? 'var(--ink)' : `var(--${key})` }) as CSSProperties;
const number = (value: number | null) => value === null ? 'Unavailable' : value.toLocaleString('en-NG');
const percent = (value: number | null) => value === null ? 'Percentage unavailable' : value > 0 && value < 0.1 ? '<0.1%' : `${Number(value.toFixed(value > 99.9 && value < 100 ? 2 : 1))}%`;

export interface IrevComparisonStatsProps {
  records: ComparisonRecord[];
  scopedRecords: ComparisonRecord[];
  expected: number | null;
  demo: boolean;
  available: boolean;
  loading: boolean;
  scope: string;
  selectedState: string;
  activeStatus: string;
  onStatus: (status: ComparisonStatus | 'all') => void;
  onState: (state: string) => void;
}

export default function IrevComparisonStats({
  records, scopedRecords, expected, demo, available, loading, scope, selectedState, activeStatus, onStatus, onState,
}: IrevComparisonStatsProps) {
  const stats = useMemo(() => comparisonStats(scopedRecords, expected), [scopedRecords, expected]);
  const scopeAvailable = available && scopedRecords.length > 0;
  const stateStats = useMemo(() => Object.fromEntries(nigeriaMap.states.map(region => {
    const rows = records.filter(record => record.state === region.name);
    return [region.name, { ...comparisonStats(rows, demo && rows.length ? rows.length : null), covered: available && rows.length > 0 }];
  })), [records, demo, available]);
  const coveredStates = nigeriaMap.states.filter(region => stateStats[region.name].covered).sort((a, b) =>
    stateStats[b.name].counts.discrepancy - stateStats[a.name].counts.discrepancy || a.name.localeCompare(b.name));
  const discrepancyMax = Math.max(1, ...coveredStates.map(region => stateStats[region.name].counts.discrepancy));
  let offset = 0;
  const denominator = expected !== null && expected > 0 ? expected : null;
  const chooseState = (name: string) => { onState(name); };

  return <section className={styles.section} aria-label="Comparison statistics" aria-busy={loading}>
    <header className={styles.heading}>
      <h2>Evidence at a glance</h2>
      <p><span className={styles.scope}>Scope: {scope}</span> · {demo ? 'DEMO / synthetic sample' : 'Live / public evidence'}</p>
    </header>
    <div className={styles.stats}>
      {headlines.map(({ key, label, icon: Icon }) => {
        const value = key === 'expected' ? stats.expected : scopeAvailable ? stats.counts[key] : null;
        const share = key === 'expected' ? denominator ? 100 : null : scopeAvailable ? stats.percentages[key] : null;
        return <button key={key} className={styles.stat} style={tone(key)} type="button"
          aria-label={`${label}: ${number(value)}`} aria-pressed={activeStatus === (key === 'expected' ? 'all' : key)}
          disabled={loading || !scopeAvailable || value === null} onClick={() => onStatus(key === 'expected' ? 'all' : key)}>
          <div className={styles.statTop}><span className={styles.icon}><Icon size={18} aria-hidden="true" /></span>
            <div>{loading ? <span className={styles.skeleton} aria-label="Loading statistic" /> :
              <strong className={`${styles.value} ${value === null ? styles.unavailable : ''}`}>{number(value)}</strong>}
              <span className={styles.statLabel}>{label}</span></div></div>
          <div className={styles.track} aria-hidden="true"><span style={{ width: `${Math.min(100, share ?? 0)}%` }} /></div>
          <span className={styles.share}>{percent(share)}</span>
        </button>;
      })}
    </div>
    <p className={styles.note}>{demo ? expected !== null && expected > scopedRecords.length
      ? `Nationwide demo expectation: ${number(expected)} polling-unit results across 36 states and FCT. Only ${scopedRecords.length} detailed fictional comparison records are available; the remaining ${number(expected - scopedRecords.length)} are counted as not yet checked, without comparison sheets. The imported geographic registry is browsable in the map below. These comparison statistics cover samples at state and smaller-area levels, not official area totals.`
      : 'This geographic view covers sample polling units only, not the full state or local register.' :
      'The expected live polling-unit registry is unknown. Loaded records are not a nationwide denominator.'} Search and status filters do not change these statistics.</p>
    <div className={styles.panels}>
      <section className={styles.panel} aria-label="Status distribution">
        <div className={styles.panelHead}><h3>Status distribution</h3><span className={styles.tag}>Selected scope</span></div>
        {available && scopedRecords.length ? <>
          <div className={styles.distribution}>
            <svg className={styles.donut} viewBox="0 0 140 140" role="img" aria-label={`Status distribution for ${scope}; ${number(expected)} expected polling units`}>
              <circle cx="70" cy="70" r="54" fill="none" stroke="var(--line)" strokeWidth="15" />
              {statuses.map(key => {
                const share = denominator ? stats.counts[key] / denominator * 100 : 0;
                const start = offset; offset += share;
                return <circle key={key} cx="70" cy="70" r="54" pathLength="100" fill="none" stroke={`var(--${key})`} strokeWidth="15"
                  strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={-start} transform="rotate(-90 70 70)">
                  <title>{`${labels[key]}: ${stats.counts[key]} · ${percent(stats.percentages[key])}`}</title>
                </circle>;
              })}
              <text x="70" y="68">{expected === null ? '—' : number(expected)}</text>
              <text className={styles.donutLabel} x="70" y="85">{demo ? 'PUs expected' : 'expected unknown'}</text>
            </svg>
            <div className={styles.legend}>{statuses.map(key => <button key={key} type="button" style={tone(key)}
              aria-label={`${labels[key]} distribution: ${stats.counts[key]}`} aria-pressed={activeStatus === key} onClick={() => onStatus(key)}>
              <span aria-hidden="true" />{labels[key]}<b>{stats.counts[key]}</b><small>{percent(stats.percentages[key])}</small>
            </button>)}</div>
          </div>
          <p className={styles.note}>All six categories are separate. Missing eyewitness evidence and unreadable fields are not unchecked records.</p>
        </> : <div className={styles.empty}><strong>{loading ? 'Checking availability…' : demo ? 'No demo coverage in this scope' : 'Distribution unavailable'}</strong>
          <p>No category counts or percentages have been inferred.</p></div>}
      </section>
      <section className={styles.panel} aria-label="Discrepancies by state">
        <div className={styles.panelHead}><h3>Discrepancies by state</h3><span className={styles.tag}>National scope</span></div>
        {coveredStates.length ? <><div className={styles.bars}>{coveredStates.map(region =>
          <button type="button" key={region.name} className={styles.bar} onClick={() => chooseState(region.name)}
            aria-label={`${region.name}: ${stateStats[region.name].counts.discrepancy} discrepancies`} aria-pressed={selectedState === region.name}>
            <span>{region.name}</span><span className={styles.barRail}><span style={{ width: `${stateStats[region.name].counts.discrepancy / discrepancyMax * 100}%` }} /></span>
            <b>{stateStats[region.name].counts.discrepancy}</b>
          </button>)}</div><p className={styles.note}>Count of polling units, not differing fields. Select a state to inspect its evidence.</p></> :
          <div className={styles.empty}><strong>State counts unavailable</strong><p>Approved public comparison records are required.</p></div>}
      </section>
      <IrevGeographyMap records={records} demo={demo} selectedState={selectedState} onState={onState} />
    </div>
  </section>;
}
