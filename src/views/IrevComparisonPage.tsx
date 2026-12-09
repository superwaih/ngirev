'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Download, ExternalLink, FileText, GitCompareArrows,
  Info, LockKeyhole, RefreshCw, Search, ShieldCheck,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import IrevComparisonStats from '@/components/irev/IrevComparisonStats';
import { useIrevComparison } from '@/hooks/use-irev-comparison';
import { presidentialDemo, PRESIDENTIAL_DEMO_EXPECTED_PUS } from '@/data/irevComparisonDemo';
import {
  buildCollation, compareRecord,
  type ComparisonRecord, type ComparisonStatus, type Difference, type PublicSheet,
} from '@/lib/irev-comparison';
import styles from './IrevComparisonPage.module.css';

const STATUS_LABELS: Record<ComparisonStatus, string> = {
  matched: 'Matched',
  discrepancy: 'Discrepancy',
  'irev-missing': 'IReV missing',
  'eyewitness-missing': 'Eyewitness missing',
  unreadable: 'Unreadable fields',
  'not-checked': 'Not checked',
};
const FIELD_LABELS: Record<string, string> = {
  registered: 'Registered voters',
  accredited: 'Accredited voters',
  validVotes: 'Valid votes',
  rejected: 'Rejected votes',
  totalVotesCast: 'Total votes cast',
};
const EMPTY_RECORDS: ComparisonRecord[] = [];
const SHEET_FIELDS = ['registered', 'accredited', 'validVotes', 'rejected', 'totalVotesCast'] as const;
const format = (value: number | null | undefined) =>
  value == null ? 'Unavailable' : value.toLocaleString('en-NG');
const formatDate = (value: string | null) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleString('en-NG', { timeZone: 'Africa/Lagos' });
};

export function safePublicUrl(value: string | null | undefined, demo = false) {
  if (!value) return null;
  if (demo && /^\/api\/irev-comparison\/demo-sheets\/[a-zA-Z0-9_-]+\/(irev|eyewitness)$/.test(value)) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

/** Source transcriptions can be read before a check, but differences cannot. */
function publicValues(record: ComparisonRecord): Difference[] {
  const compared = new Map(compareRecord(record).differences.map(value => [value.field, value]));
  const parties = [...new Set([...Object.keys(record.irev?.votes ?? {}), ...Object.keys(record.eyewitness?.votes ?? {})])].sort();
  const readable = (value: number | null | undefined) =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
  return [
    ...parties.map(field => ({
      field, irev: readable(record.irev?.votes[field]), eyewitness: readable(record.eyewitness?.votes[field]),
      difference: compared.get(field)?.difference ?? null,
    })),
    ...SHEET_FIELDS.map(field => ({
      field, irev: readable(record.irev?.[field]), eyewitness: readable(record.eyewitness?.[field]),
      difference: compared.get(field)?.difference ?? null,
    })),
  ];
}

// Spreadsheet formula injection is blocked even for public labels and PU codes.
const csvCell = (value: unknown) => {
  const raw = value == null ? 'Unavailable' : String(value);
  const safe = typeof value !== 'number' && /^[\s]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
};

function downloadCsv(records: ComparisonRecord[], demo = false) {
  if (!records.length) return;
  const fields = [...new Set(records.flatMap(record =>
    publicValues(record).map(difference => difference.field)))];
   const header = ['Data mode', 'PU code', 'Polling unit', 'State', 'LGA', 'Ward', 'Comparison status', 'Checked at',
    'IReV public sheet', 'Eyewitness public sheet',
    ...fields.flatMap(field => [`${field}: IReV`, `${field}: eyewitness`, `${field}: eyewitness minus IReV`])];
  const rows = records.map(record => {
    const comparison = compareRecord(record);
    const differences = new Map(publicValues(record).map(d => [d.field, d]));
    return [demo ? 'DEMO / SYNTHETIC / NOT OFFICIAL' : 'LIVE / PUBLIC EVIDENCE', record.puCode, record.puName, record.state, record.lga, record.ward,
      STATUS_LABELS[comparison.status], demo ? 'Scenario sample — no source retrieval' : record.checkedAt,
      safePublicUrl(record.irev?.publicSheetUrl, demo), safePublicUrl(record.eyewitness?.publicSheetUrl, demo),
      ...fields.flatMap(field => {
        const difference = differences.get(field);
        return [difference?.irev, difference?.eyewitness, difference?.difference];
      })];
  });
  const csv = '\uFEFF' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = demo ? 'DEMO-synthetic-presidential-comparison.csv' : 'osun-2026-public-irev-comparison.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function CollationCard({ source, records, loading, demo }: {
  source: 'irev' | 'eyewitness'; records: ComparisonRecord[]; loading: boolean; demo: boolean;
}) {
  const collation = buildCollation(records, source);
  const parties = [...new Set(records.flatMap(record => Object.keys(record[source]?.votes ?? {})))].sort();
  return (
    <section className={styles.card} aria-label={`${source === 'irev' ? 'IReV' : 'Eyewitness'} re-collation`}>
      <div className={styles.cardHead}>
        <h2>{source === 'irev' ? '01 / IReV re-collation' : '02 / Eyewitness re-collation'}</h2>
        <span className={styles.badge}>{demo ? 'DEMO / synthetic totals' : loading ? 'Checking availability' : 'Source not connected'}</span>
      </div>
      {loading ? <div className={styles.skeleton} style={{ width: '62%', height: 30 }} /> :
        <div className={styles.total}>{collation ? `${format(collation.sheetCount)} ${demo ? 'sample' : 'public'} sheets` : 'Totals unavailable'}</div>}
      <p className={styles.sub}>
        {collation ? `${format(collation.pairedCount)} sheets with both sources present. Party totals below cover the filtered rows only; they are not an official result.` :
          'No approved public source sheets are available. Missing evidence is not a vote total of zero.'}
      </p>
      {!!parties.length && collation && (
        <div className={styles.partyList}>
          {parties.map(party => (
            <div className={styles.party} key={party}>
              {party}<b>{format(collation.partyTotals[party])}</b>
              <small>{collation.partyReadCounts[party] ?? 0} of {collation.sheetCount} sheets readable
                {(collation.partyReadCounts[party] ?? 0) < collation.sheetCount ? ' · partial total' : ''}</small>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PublicSheetPanel({ label, sheet, demo }: { label: string; sheet: PublicSheet | null; demo: boolean }) {
  const [preview, setPreview] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const url = safePublicUrl(sheet?.publicSheetUrl, demo);
  return (
    <section className={styles.sheet} aria-label={`${label} EC8A sheet`}>
      <h4>{label} · {demo ? 'Sample EC8A-style form' : 'EC8A'}</h4>
      {demo && <p className={styles.sampleTag}>Synthetic sample · not an official form</p>}
      {demo && url ? <>
        <div className={styles.samplePreview} data-zoom={zoom}>
          {!imageFailed ? <img src={url} alt={`${label} synthetic sample EC8A-style form`} onError={() => setImageFailed(true)} /> :
            <div className={styles.sheetPlaceholder}><FileText aria-hidden="true" /><span>Sample image could not load.</span><button className={styles.button} onClick={() => setImageFailed(false)}>Retry sample image</button></div>}
        </div>
        <button className={styles.button} type="button" aria-pressed={zoom} onClick={() => setZoom(value => !value)}>{zoom ? 'Fit sample sheet' : 'Zoom sample sheet'}</button>
      </> : <div className={styles.sheetPlaceholder}>
        <FileText size={27} strokeWidth={1.3} aria-hidden="true" />
        <span>{url ? 'Public source document available' : 'No public EC8A sheet available'}</span>
      </div>}
      {url ? <>
        <a className={styles.button} href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
          {demo ? 'Open sample sheet' : 'Open public sheet'} <ExternalLink size={12} aria-hidden="true" />
        </a>
        {!demo && <button className={styles.button} type="button" onClick={() => setPreview(value => !value)}>
          {preview ? 'Hide sheet preview' : 'Load sheet preview'}
        </button>}
        {preview && <iframe title={`${label} public EC8A document`} src={url} sandbox="" referrerPolicy="no-referrer" loading="lazy" />}
        <p className={styles.sub}>{demo ? 'Watermarked scenario illustration. No official seal or signature; no source retrieval.' : 'Opening or previewing this sheet contacts its public host. If embedding is blocked, use the public link.'}</p>
      </> : <button className={styles.button} type="button" disabled title="An approved public document URL is required">
        <LockKeyhole size={12} aria-hidden="true" /> Sheet unavailable
      </button>}
      {sheet && <p className={styles.sub}>
        Provenance: {sheet.provenance || 'Not provided'}<br />
        {demo ? 'Scenario sample — not retrieved from a live source.' : `Source retrieval: ${formatDate(sheet.retrievedAt)} (WAT)`}
      </p>}
    </section>
  );
}

function SelectedComparison({ record, demo }: { record: ComparisonRecord | null; demo: boolean }) {
  const comparison = record ? compareRecord(record) : null;
  const values = record ? publicValues(record) : [];
  return (
    <aside className={styles.detail} aria-label="Selected polling-unit comparison">
      <div className={styles.detailHeader}>
        <div className={styles.eyebrow}>{demo ? 'DEMO / synthetic polling-unit comparison' : 'Documentary comparison'}</div>
        <h3>{record?.puName ?? 'Two sources. One polling unit.'}</h3>
        <p>{record ? `${record.puCode} · ${record.ward} · ${record.lga}, ${record.state}` :
          'Select a public polling-unit record to inspect its figures and source documents side by side.'}</p>
      </div>
      {record && comparison ? <>
        <div className={styles.cardHead} style={{ marginTop: 18 }}>
          <span className={`${styles.badge} ${comparison.status === 'discrepancy' ? styles.discrepancyBadge : ''}`}>{STATUS_LABELS[comparison.status]}</span>
          <span className={styles.sub}>{demo ? 'Scenario sample / no live check' : `Checked: ${formatDate(record.checkedAt)}${record.checkedAt ? ' (WAT)' : ''}`}</span>
        </div>
        {record.irev || record.eyewitness ? <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="sr-only">Per-party and EC8A field differences, eyewitness minus IReV</caption>
            <thead><tr><th>Party / field</th><th>IReV</th><th>Eyewitness</th><th>Difference</th></tr></thead>
            <tbody>{values.map(d => (
              <tr key={d.field}>
                <td>{FIELD_LABELS[d.field] ?? d.field}</td>
                <td>{format(d.irev)}</td><td>{format(d.eyewitness)}</td>
                <td className={d.difference !== null && d.difference !== 0 ? styles.difference : undefined}>
                  {d.difference == null ? 'Unavailable' : `${d.difference > 0 ? '+' : ''}${format(d.difference)}`}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div> : <div className={styles.empty}>
          <Info size={24} aria-hidden="true" />
          <p>Figures cannot be compared until both source sheets are present and this polling unit has been checked.</p>
        </div>}
        {!comparison.differences.length && (record.irev || record.eyewitness) && <p className={styles.sub}>Source figures are shown as transcribed. No differences are calculated before both sheets are present and a completed check is recorded.</p>}
        <p className={styles.sub}>Difference = eyewitness − IReV. Missing or unreadable boxes never count as zero or prove a match. A discrepancy is a difference in evidence, not a finding of wrongdoing.</p>
        {demo && comparison.status === 'discrepancy' && <p className={styles.sub}><strong>Sample discrepancy explained:</strong> these fictional source transcriptions intentionally include differing figures to demonstrate comparison. Highlighted signed values show which party or field differs; they describe no actual election incident.</p>}
      </> : <div className={styles.empty}>
        <div className={styles.emptyIcon}><GitCompareArrows size={26} strokeWidth={1.4} aria-hidden="true" /></div>
        <h3>Evidence comes before comparison</h3>
        <p>There are no public records to select yet. No party differences or match rates can be calculated.</p>
      </div>}
      <div className={styles.sheets}>
        <PublicSheetPanel key={`${demo}-${record?.id ?? 'empty'}-irev-${record?.irev?.publicSheetUrl ?? ''}`} label="INEC IReV" sheet={record?.irev ?? null} demo={demo} />
        <PublicSheetPanel key={`${demo}-${record?.id ?? 'empty'}-eyewitness-${record?.eyewitness?.publicSheetUrl ?? ''}`} label="Eyewitness" sheet={record?.eyewitness ?? null} demo={demo} />
      </div>
    </aside>
  );
}

export default function IrevComparisonPage() {
  const [mode, setMode] = useState<'demo' | 'live'>('demo');
  const live = useIrevComparison({ enabled: mode === 'live' });
  const demoData = useMemo(() => presidentialDemo(), []);
  const demo = mode === 'demo';
  const data = demo ? demoData : live.data;
  const phase = demo ? 'ready' : live.phase;
  const refresh = live.refresh;
  const [search, setSearch] = useState('');
  const [state, setState] = useState('all');
  const [lga, setLga] = useState('all');
  const [ward, setWard] = useState('all');
  const [pu, setPu] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const records = data?.records ?? EMPTY_RECORDS;
  const loading = phase === 'loading';
  const available = records.length > 0 && phase === 'ready';
  const states = [...new Set(records.map(record => record.state))].sort();
  const lgas = [...new Set(records.filter(record => state === 'all' || record.state === state).map(record => record.lga))].sort();
  const wards = [...new Set(records.filter(record => (state === 'all' || record.state === state) && (lga === 'all' || record.lga === lga)).map(record => record.ward))].sort();
  const scopedPus = records.filter(record => (state === 'all' || record.state === state) && (lga === 'all' || record.lga === lga) && (ward === 'all' || record.ward === ward));
  const filtered = useMemo(() => records.filter(record => {
    const query = search.trim().toLocaleLowerCase();
    const searchable = [record.puCode, record.puName, record.ward, record.lga, record.state].join(' ').toLocaleLowerCase();
    return (!query || searchable.includes(query)) && (state === 'all' || record.state === state) && (lga === 'all' || record.lga === lga) && (ward === 'all' || record.ward === ward) && (pu === 'all' || record.id === pu) &&
      (status === 'all' || compareRecord(record).status === status);
  }), [records, search, state, lga, ward, pu, status]);
  const selected = filtered.find(record => record.id === selectedId) ?? filtered[0] ?? null;
  const electionDiscrepancies = records.filter(record => compareRecord(record).status === 'discrepancy').length;
  const areaDiscrepancies = scopedPus.filter(record => (pu === 'all' || record.id === pu) && compareRecord(record).status === 'discrepancy').length;
  const geographicRecords = useMemo(() => scopedPus.filter(record => pu === 'all' || record.id === pu), [scopedPus, pu]);
  const statsScope = [state !== 'all' ? state : null, lga !== 'all' ? lga : null, ward !== 'all' ? ward : null,
    pu !== 'all' ? records.find(record => record.id === pu)?.puName : null].filter(Boolean).join(' / ') || (demo ? 'Nationwide · 36 states + FCT' : 'All available public records');
  const clearFilters = () => { setSearch(''); setState('all'); setLga('all'); setWard('all'); setPu('all'); setStatus('all'); setSelectedId(null); };
  const changeState = (value: string) => { setState(value); setLga('all'); setWard('all'); setPu('all'); setSelectedId(null); };
  const changeLga = (value: string) => { setLga(value); setWard('all'); setPu('all'); setSelectedId(null); };
  const changeWard = (value: string) => { setWard(value); setPu('all'); setSelectedId(null); };

  return (
    <div className={styles.page}>
      <Navbar />
      <main className={styles.main}>
        <Link href="/results" className={styles.back}><ArrowLeft size={14} aria-hidden="true" /> Election results</Link>
        <header className={styles.hero}>
          <div>
            <div className={styles.eyebrow}>Public accountability / Evidence workspace</div>
            <h1>IReV &amp; eyewitness.<br />Compare the evidence.</h1>
            <p>Two independent re-collations, polling-unit differences and original EC8A sheets — with a clear distinction between what is known and what is not.</p>
          </div>
          <div className={styles.election}>
            <span>{demo ? 'DEMO / SYNTHETIC — NOT OFFICIAL RESULTS' : 'LIVE / SOURCE NOT CONNECTED'}</span>
            <strong>{data?.election.label ?? 'Osun 2026 Governorship'}</strong>
          </div>
        </header>

        <div className={styles.modeSwitch} role="group" aria-label="Comparison source mode">
          <button className={styles.button} aria-pressed={demo} onClick={() => { clearFilters(); setMode('demo'); }}>Presidential demo</button>
          <button className={styles.button} aria-pressed={!demo} onClick={() => { clearFilters(); setMode('live'); }}>Osun live (not connected)</button>
        </div>
        <div className={`${styles.notice} ${demo ? styles.demoNotice : ''}`} role="status" aria-live="polite">
          <Info size={20} aria-hidden="true" />
          <div>
            <strong>{demo ? 'DEMO: fictional presidential results and sample forms' : loading ? 'Checking public source availability' : phase === 'error' ? 'Public availability could not be retrieved' : 'Both source contracts are not connected'}</strong>
            <p>{demo ? 'Explore 48 fictional polling units across Lagos, Kano, Rivers, Osun, FCT and Enugu. Every figure and EC8A-style form is a synthetic scenario, not an official result or retrieved evidence. Switching to live removes all demo records.' : loading ? 'Requesting the public comparison endpoint. No figures are displayed while availability is being checked.' :
              phase === 'error' ? 'The public comparison endpoint could not be loaded. This is not evidence of missing votes or a match. Retry below; no other data sources will be queried.' :
              'Approved IReV and verified eyewitness production feeds are not available. This workspace does not substitute demonstration records, private evidence or invented totals.'}</p>
          </div>
        </div>

        <nav className={styles.breadcrumbs} aria-label="Polling-unit drilldown">
          <button onClick={clearFilters}>All {demo ? 'demo' : 'public'} records</button>
          {state !== 'all' && <><span>/</span><button onClick={() => changeState(state)}>{state}</button></>}
          {lga !== 'all' && <><span>/</span><button onClick={() => changeLga(lga)}>{lga}</button></>}
          {ward !== 'all' && <><span>/</span><button onClick={() => changeWard(ward)}>{ward}</button></>}
          {pu !== 'all' && <><span>/</span><span>{records.find(record => record.id === pu)?.puName}</span></>}
        </nav>
        <IrevComparisonStats records={records} scopedRecords={geographicRecords}
          expected={demo ? state === 'all' && lga === 'all' && ward === 'all' && pu === 'all'
            ? PRESIDENTIAL_DEMO_EXPECTED_PUS : geographicRecords.length || null : null}
          demo={demo} available={available} loading={loading} scope={statsScope}
          selectedState={state} activeStatus={status}
          onStatus={value => {
            setSearch(''); setStatus(value); setSelectedId(null);
            document.getElementById('workspace-title')?.scrollIntoView?.({ block: 'start' });
          }}
          onState={value => { changeState(value); setSearch(''); setStatus('all'); }}
        />
        <section className={styles.discrepancySummary} aria-label="Discrepancy overview">
          <div>
            <span className={styles.eyebrow}>{demo ? 'DEMO / synthetic discrepancies' : 'Election discrepancies'}</span>
            <h2>Polling units with discrepancies</h2>
            <p className={styles.discrepancyCount} aria-label="Election discrepancy count">{available ? format(electionDiscrepancies) : 'Unavailable'}</p>
            <p>{available ? `Across all ${format(records.length)} ${demo ? 'sample' : 'available public'} polling-unit records in this election. Each polling unit counts once, even if multiple figures differ.` : 'A discrepancy count requires available comparison records. Unavailable does not mean zero.'}</p>
            <p aria-label="Selected area discrepancy count">{available ? `${format(areaDiscrepancies)} in the selected area · excludes search and status filters` : 'Selected area count unavailable'}</p>
          </div>
          <div className={styles.actions}>
            <button className={styles.button} type="button" disabled={!available}
              onClick={() => {
                clearFilters();
                setStatus('discrepancy');
                document.getElementById('workspace-title')?.scrollIntoView?.({ block: 'start' });
              }}>
              View all discrepancies{available ? ` (${format(electionDiscrepancies)})` : ''}
            </button>
            {status === 'discrepancy' && <button className={styles.button} type="button" onClick={() => setStatus('all')}>Show all statuses</button>}
          </div>
        </section>

        <div className={styles.collations}>
          <CollationCard source="irev" records={filtered} loading={loading} demo={demo} />
          <CollationCard source="eyewitness" records={filtered} loading={loading} demo={demo} />
        </div>

        <section aria-labelledby="workspace-title">
          <div className={styles.sectionHead}>
            <div>
              <h2 id="workspace-title">Polling-unit workspace</h2>
              <p>{available ? `${filtered.length.toLocaleString('en-NG')} filtered ${demo ? 'DEMO / synthetic' : 'public'} records · Re-collations follow these filters` : 'No public comparison records available'}</p>
            </div>
            <div className={styles.actions}>
              <button className={styles.button} type="button" onClick={() => void refresh()} disabled={loading || demo}>
                <RefreshCw size={14} aria-hidden="true" /> {loading ? 'Checking…' : 'Refresh'}
              </button>
              <button className={styles.button} type="button" onClick={() => downloadCsv(filtered, demo)}
                disabled={!filtered.length || loading}
                title={!filtered.length ? 'CSV export requires public records in the current filter' : 'Export the filtered public comparison rows'}
                aria-describedby={!filtered.length ? 'filter-availability' : undefined}>
                <Download size={14} aria-hidden="true" /> Export CSV
              </button>
            </div>
          </div>
          <div className={styles.workspace} aria-busy={loading}>
            <div className={styles.list}>
              <div className={styles.filters}>
                <label className={styles.search}>
                  Search polling units
                  <Search size={14} aria-hidden="true" />
                  <input type="search" placeholder="PU code, name, ward or LGA" value={search}
                    onChange={event => setSearch(event.target.value)} disabled={!available} aria-describedby="filter-availability" />
                </label>
                <label>State
                  <select value={state} onChange={event => changeState(event.target.value)} disabled={!available}>
                    <option value="all">All states</option>
                    {state !== 'all' && !states.includes(state) && <option value={state}>{state}</option>}
                    {states.map(name => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
                <label>LGA
                  <select value={lga} onChange={event => changeLga(event.target.value)} disabled={!available} aria-describedby="filter-availability">
                    <option value="all">All LGAs</option>
                    {lgas.map(name => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
                <label>Ward
                  <select value={ward} onChange={event => changeWard(event.target.value)} disabled={!available}>
                    <option value="all">All wards</option>
                    {wards.map(name => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
                <label>Polling unit
                  <select value={pu} onChange={event => { setPu(event.target.value); setSelectedId(event.target.value === 'all' ? null : event.target.value); }} disabled={!available}>
                    <option value="all">All polling units</option>
                    {scopedPus.map(record => <option key={record.id} value={record.id}>{record.puName}</option>)}
                  </select>
                </label>
                <label>Comparison status
                  <select value={status} onChange={event => setStatus(event.target.value)} disabled={!available} aria-describedby="filter-availability">
                    <option value="all">All statuses</option>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <p className={styles.filterNote} id="filter-availability">
                  {available ? demo ? 'DEMO only: synthetic records and sample sheets. Clear filters to return to all 48 PUs.' : 'Only public records are searched and exported.' : 'Search, filters and export require approved public records.'}
                  {available && <button className={styles.button} onClick={clearFilters}>Clear navigation</button>}
                </p>
              </div>
              <div className={styles.listHeader}><span>Polling unit / location</span><span>Comparison</span></div>
              {loading ? <div style={{ padding: 22 }} aria-label="Loading public comparison records">
                {[85, 65, 90, 70].map((width, index) => <div key={index} className={styles.skeleton} style={{ width: `${width}%`, height: 22, marginBottom: 25 }} />)}
              </div> : phase === 'error' ? <div className={styles.empty} role="alert">
                <div className={styles.emptyIcon}><Info size={26} aria-hidden="true" /></div>
                <h3>Unable to load the workspace</h3>
                <p>No figures have been inferred. Retry the public endpoint to check its availability.</p>
                <button className={styles.button} type="button" onClick={() => void refresh()}>Retry public request</button>
              </div> : !records.length ? <div className={styles.empty}>
                <div className={styles.emptyIcon}><FileText size={28} strokeWidth={1.3} aria-hidden="true" /></div>
                <h3>Waiting for public evidence</h3>
                <p>Once approved source contracts are connected, public polling-unit records can appear here. Until then, there is nothing to compare or export.</p>
              </div> : !filtered.length ? <div className={styles.empty}>
                <div className={styles.emptyIcon}><Search size={26} aria-hidden="true" /></div>
                <h3>No records match these filters</h3>
                <p>Try another polling-unit name, LGA or comparison status.</p>
                <button className={styles.button} type="button" onClick={clearFilters}>Clear filters</button>
              </div> : <div className={styles.rows}>
                {filtered.map(record => <button key={record.id} type="button"
                  className={styles.rowButton} aria-pressed={selected?.id === record.id}
                  onClick={() => setSelectedId(record.id)}>
                  <span><strong>{record.puName}</strong>{demo && <span className={styles.sampleTag}>Demo / synthetic</span>}<small>{record.puCode}<br />{record.ward} · {record.lga} · {record.state}</small></span>
                  <span className={`${styles.badge} ${compareRecord(record).status === 'discrepancy' ? styles.discrepancyBadge : ''}`}>{STATUS_LABELS[compareRecord(record).status]}</span>
                </button>)}
              </div>}
            </div>
            <SelectedComparison record={selected} demo={demo} />
          </div>
          <p className={styles.sub} style={{ marginTop: 12 }}>{demo ? 'Demo runs locally with synthetic records. No live results endpoint is requested. Sample forms are served by this workspace.' : 'Refresh checks only our public comparison endpoint. It does not sync INEC or access private eyewitness evidence. There is no automatic polling.'}</p>
        </section>

        <section className={styles.method} aria-labelledby="method-title">
          <div>
            <div className={styles.eyebrow}>Read the evidence, not the headline</div>
            <h2 id="method-title">How this comparison works</h2>
            <p>Re-collation is a sum of readable source figures, not a declaration of an election result. Each source stands on its own; neither fills in gaps in the other.</p>
          </div>
          <div>
            <details open>
              <summary>Source readiness &amp; access</summary>
              <p><strong>{demo ? 'IReV-labelled demo source — synthetic.' : 'INEC IReV — not connected.'}</strong> {data?.sources.irev.detail ?? 'An approved IReV feed contract is required before public comparisons can begin.'}</p>
              <p><strong>{demo ? 'Eyewitness-labelled demo source — synthetic.' : 'Eyewitness — not connected.'}</strong> {data?.sources.eyewitness.detail ?? 'A verified production feed with public-safe result records and evidence permissions is required.'}</p>
              <p>No last-sync time is shown because no source retrieval has occurred. {demo ? 'The presidential scenario is fictional; Osun live is a separate, unconnected workspace.' : 'Only Osun 2026 is supported in live mode here.'}</p>
            </details>
            <details>
              <summary>Separate totals &amp; per-party differences</summary>
              <p>Each re-collation uses only its own sheets in the current filter. Party totals include readable numbers only, with a readable-sheet count to reveal partial coverage. Sheets with both sources present are not necessarily checked or matched.</p>
              <p>Polling-unit differences are calculated as eyewitness minus IReV, only after a checked record has both sheets. Positive values mean the eyewitness figure is higher. A missing or unreadable number remains unavailable — never zero.</p>
            </details>
            <details>
              <summary>What a comparison status means</summary>
              <p><strong>Matched:</strong> all compared party and EC8A fields are readable and equal. <strong>Discrepancy:</strong> at least one readable pair differs; other fields may still be unavailable.</p>
              <p><strong>Unreadable fields:</strong> there is not enough readable evidence to establish a complete match. <strong>Missing source:</strong> one checked source sheet is absent. <strong>Not checked:</strong> no completed check is recorded; it is not a match.</p>
            </details>
            <details>
              <summary>EC8A documents &amp; public exports</summary>
              <p>Only explicitly provided public sheet URLs can be opened or previewed. Documents may be hosted externally. Export includes only the filtered public rows, source values and calculated differences, with unavailable values labelled explicitly.</p>
            </details>
          </div>
        </section>
        <div className={styles.privacy}>
          <ShieldCheck size={16} aria-hidden="true" />
          <p>No private evidence endpoints, reporter identities or contact details are requested; comparison records are not stored in your browser. {demo ? 'Visible forms are same-origin synthetic samples, not official evidence.' : 'Public sheet previews load only when you choose to open them.'}</p>
        </div>
      </main>
    </div>
  );
}
