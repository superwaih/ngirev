'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIrevGeography } from '@/hooks/use-irev-geography';
import { buildMapMetrics, metricAppearance, metricNames, metricColors, statuses, type MapMetric } from '@/lib/irev-map-metrics';
import type { GeographyItem, GeographyQuery } from '@/lib/irev-geography-types';
import type { ComparisonRecord } from '@/lib/irev-comparison';
import GeographicMapCanvas, { satelliteAvailable, usableCoordinates, type Basemap } from '@/components/donations/GeographicMapCanvas';
import IrevMapResultCard from './IrevMapResultCard';
import styles from './IrevGeographyMap.module.css';

export const normalizeGeographyState = (name: string) =>
  /^(fct|federal capital territory|abuja|federal capital territory \(fct\))$/i.test(name.trim()) ? 'FCT' : name.trim();
const format = (value: number) => value.toLocaleString('en-NG');
const PAGE_SIZE = 20;

export default function IrevGeographyMap({ records, demo, selectedState, onState }: {
  records: ComparisonRecord[]; demo: boolean; selectedState: string; onState: (state: string) => void;
}) {
  const [query, setQuery] = useState<GeographyQuery>({});
  const { data, phase, retry } = useIrevGeography(query);
  const [states, setStates] = useState<GeographyItem[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<GeographyItem | null>(null);
  const [previewItem, setPreviewItem] = useState<GeographyItem | null>(null);
  const [review, setReview] = useState(false);
  const [metric, setMetric] = useState<MapMetric>('expected');
  const [basemap, setBasemap] = useState<Basemap>('map');
  const [fitRevision, setFitRevision] = useState(0);
  const metrics = useMemo(() => buildMapMetrics(data, records, demo), [data, records, demo]);
  const pinAppearance = useCallback((id: string) => {
    const item = data?.items.find(row => row.id === id);
    const view = metricAppearance(metric, metrics.byItem[id], item?.expected ?? 0);
    return metric === 'expected'
      ? { color: item?.locationStatus === 'inside' ? '#16734e' : '#b98222', opacity: 1, text: item?.locationStatus === 'inside' ? 'Inside ward · location only' : 'Needs location review · not a verified position' }
      : view;
  }, [data, metric, metrics]);
  const displayData = useMemo(() => data && ({
    ...data, boundaries: { ...data.boundaries, features: data.boundaries.features.map(feature => {
      const p = feature.properties ?? {};
      const item = data.items.find(row => row.id === p.navId);
      const view = metricAppearance(metric, item ? metrics.byItem[item.id] : null, item?.expected ?? p.expected ?? 0);
      return { ...feature, properties: { ...p, metricColor: view.color, metricOpacity: view.opacity,
        metricText: metric === 'expected' ? '' : view.text, metricCount: view.value } };
    }) },
  }), [data, metric, metrics]);
  const onStateRef = useRef(onState);
  const syncedState = useRef<string | null>(selectedState === 'all' ? 'all' : null);
  onStateRef.current = onState;
  const clearLocation = () => { setSelected(null); setPreviewItem(null); setSearch(''); setPage(0); };
  const explore = (item: GeographyItem) => {
    if (!data) return;
    if (data.level === 'pus') { setSelected(item); return; }
    if (data.level === 'states') {
      setQuery({ state: item.id });
      onStateRef.current(normalizeGeographyState(item.name));
    } else if (data.level === 'lgas') setQuery({ state: query.state, lga: item.id });
    else setQuery({ state: query.state, lga: query.lga, ward: item.id });
    clearLocation();
  };
  useEffect(() => {
    if (data?.level === 'states') setStates(data.items);
  }, [data]);
  useEffect(() => {
    if (syncedState.current === selectedState) return;
    if (selectedState === 'all') {
      setQuery(current => current.state ? {} : current);
      syncedState.current = selectedState;
    } else {
      const item = states.find(state => normalizeGeographyState(state.name) === normalizeGeographyState(selectedState));
      if (!item) return;
      setQuery(current => current.state === item.id ? current : { state: item.id });
      syncedState.current = selectedState;
    }
    setSelected(null); setPreviewItem(null); setSearch(''); setPage(0);
  }, [selectedState, states]);
  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (data?.items ?? []).filter(item => `${item.name} ${item.id}`.toLocaleLowerCase().includes(needle));
  }, [data, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const navigate = (next: GeographyQuery) => {
    setQuery(next); clearLocation();
    if (!next.state) onStateRef.current('all');
  };

  return <section className={styles.panel} aria-label="Nigeria evidence map" aria-busy={phase === 'loading'}>
    <header className={styles.header}>
      <div><div className={styles.eyebrow}>Geographic register / real locations</div><h3>Nigeria evidence map</h3></div>
      <div className={styles.tools}>
        <button className={styles.button} type="button" onClick={() => navigate({})}>Reset Nigeria</button>
        <button className={styles.button} type="button" disabled={!data?.bbox} onClick={() => setFitRevision(value => value + 1)}>Fit boundaries</button>
      </div>
    </header>
    <p className={styles.note}>Explore state → LGA → ward → polling unit. Hover or focus a location for a preview; click or tap to keep details open, then choose Explore to drill down. Imported register counts are geographic expectations, not election results.</p>
    <nav className={styles.crumbs} aria-label="Geographic map breadcrumbs">
      <button type="button" onClick={() => navigate({})}>Nigeria</button>
      {data?.breadcrumbs.filter(crumb => crumb.query.state).map((crumb, index) =>
        <span key={`${crumb.label}-${index}`}> / <button type="button" onClick={() => navigate(crumb.query)}>{crumb.label}</button></span>)}
    </nav>
    <div className={styles.tools}>
      <label>Basemap<select value={basemap} onChange={event => setBasemap(event.target.value as Basemap)}>
        <option value="none">None</option><option value="map">Map</option><option value="satellite" disabled={!satelliteAvailable}>Satellite</option>
      </select></label>
      <label>Map metric<select value={metric} onChange={event => setMetric(event.target.value as MapMetric)}>
        {Object.entries(metricNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Navigate to {data?.level === 'states' ? 'state' : data?.level === 'lgas' ? 'LGA' : data?.level === 'wards' ? 'ward' : 'polling unit'}
        <select value="" disabled={phase !== 'ready'} onChange={event => { const item = data?.items.find(row => row.id === event.target.value); if (item) explore(item); }}>
          <option value="">Choose a location</option>
          {data?.items.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
        </select>
      </label>
      {data?.level === 'pus' && <label><input type="checkbox" checked={review} onChange={event => setReview(event.target.checked)} />Show coordinates needing location review</label>}
    </div>
    <div className={styles.tools} aria-label="Map comparison metrics">
      {statuses.map(status => <button key={status} type="button" className={styles.button}
        aria-pressed={metric === status} onClick={() => setMetric(status)}
        style={{ borderColor: metric === status ? metricColors[status] : undefined }}>
        {metricNames[status]}: {metrics.loaded ? format(metrics.totals[status]) : '—'}
      </button>)}
    </div>
    <p className={styles.note} aria-live="polite">
      {demo ? 'DEMO / synthetic evidence' : 'Public evidence'} · {format(metrics.loaded)} loaded comparison records in this scope.
      {' '}Counts cover loaded records only, not all expected polling units. Grey areas have no linked comparison data;
      zero means no results with this status among the loaded records.
      {demo && ' Demo evidence is grouped by state and LGA only; it is never assigned to real wards or polling units.'}
    </p>
    {phase === 'error' && <p role="alert" className={`${styles.notice} ${styles.error}`}>Geographic register could not load. No locations or counts have been inferred. <button type="button" className={styles.button} onClick={retry}>Retry geography</button></p>}
    <div className={styles.workspace}>
      <div className={styles.mapWrap}>
        <GeographicMapCanvas data={displayData} basemap={basemap} loading={phase === 'loading'} fitRevision={fitRevision}
          selected={selected} previewItem={previewItem} onSelect={setSelected} onClose={() => { setSelected(null); setPreviewItem(null); }} review={review} detailIdPrefix="irev"
          pinAppearance={pinAppearance} renderDetails={(item, persistent, close) =>
            <IrevMapResultCard key={item.id} item={item} records={metrics.recordsByItem[item.id] ?? []}
              level={data?.level ?? 'states'} demo={demo} persistent={persistent} close={close}
              explore={data?.level !== 'pus' ? () => explore(item) : undefined} />} />
      </div>
      <aside className={styles.sidebar} aria-label="Geographic location list">
        <label className={styles.search}>Search {data?.level === 'pus' ? 'all polling units' : 'locations'}<input type="search" placeholder="Name or original ID" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} /></label>
        {phase === 'loading' ? <div aria-label="Loading geographic register">{[1, 2, 3, 4].map(value => <div key={value} className={styles.skeleton} />)}</div> : data && <>
          <p className={styles.summary}>{format(data.totalExpected)} imported PUs expected · {format(data.items.length)} {data.level === 'pus' ? 'polling units' : 'locations'}<br />{filtered.length} search matches · list includes missing coordinates</p>
          <div className={styles.rows}>
            {filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map(item =>
              <button type="button" className={styles.row} key={item.id} aria-pressed={selected?.id === item.id}
                aria-controls={data.level === 'pus' ? 'irev-pu-details' : 'irev-area-details'} onClick={() => setSelected(item)}
                onMouseEnter={() => setPreviewItem(item)} onMouseLeave={() => setPreviewItem(null)}
                onFocus={() => setPreviewItem(item)} onBlur={() => setPreviewItem(null)}>
                <strong>{item.name}</strong><small>{item.id} · {data.level === 'pus' ? usableCoordinates(item) ? item.locationStatus === 'inside' ? 'Inside ward' : 'Needs location review' : 'Coordinates missing' : `${format(item.expected)} PUs expected${item.boundaryAvailable ? '' : ' · Boundary unavailable'}`}</small>
                {metric !== 'expected' && <small style={{ color: metricAppearance(metric, metrics.byItem[item.id], item.expected).color }}>{metricAppearance(metric, metrics.byItem[item.id], item.expected).text}</small>}
              </button>)}
            {!filtered.length && <p className={styles.note}>No locations match. Try an original ID or clear your search.</p>}
          </div>
          <div className={styles.pagination}>
            <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span aria-live="polite">Page {currentPage + 1} / {pages}</span>
            <button type="button" disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </>}
      </aside>
    </div>
    {metric === 'expected' ? <div className={styles.legend}><span><i className={styles.dot} />Inside ward · location only</span><span><i className={`${styles.dot} ${styles.amber}`} />Needs location review · opt-in only</span><span>Outlines: imported boundaries, not evidence status</span></div>
      : <p className={styles.note}><span style={{ color: metricColors[metric] }}>Colour: {metricNames[metric]}</span> · Strong colour: one or more · Pale colour: zero in loaded records · Grey: no linked data. Pins show the selected evidence metric; location-review status remains in each polling unit’s details.</p>}
    {metrics.scopedRecords.length > 0 && (data?.level === 'lgas' || data?.level === 'wards') && <div className={styles.sample}>
      <strong>{demo ? 'DEMO / synthetic sample only' : 'Available public evidence overview'}</strong>
      <p>{format(metrics.scopedRecords.length)} loaded evidence records in {data.selection.lga ?? data.selection.state}, not {format(data.totalExpected)} imported PUs expected. No synthetic records are assigned to real wards or polling units.</p>
    </div>}
    <p className={styles.licenses}>Geography source: {data?.source ?? 'Imported project register'}. <a href="/irev-geography/BOUNDARIES-LICENSE.md" target="_blank" rel="noopener noreferrer">Boundary source &amp; licence</a> ·
      {' '}<a href="https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt" target="_blank" rel="noopener noreferrer">MapLibre GL JS / BSD-3-Clause</a> ·
      {' '}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap / ODbL</a>
      {satelliteAvailable && <> · <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener noreferrer">MapTiler attribution</a></>}
    </p>
  </section>;
}
