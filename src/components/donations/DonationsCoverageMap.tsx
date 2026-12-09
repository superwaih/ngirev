'use client';

import { useCallback, useMemo, useState } from 'react';
import { ArrowRight, Globe2, LocateFixed, RotateCcw } from 'lucide-react';
import type { GeographyItem, GeographyQuery } from '@/lib/irev-geography-types';
import GeographicMapCanvas, { satelliteAvailable, usableCoordinates, type Basemap } from './GeographicMapCanvas';
import {
  useDonationsMap, formatCount, metricNames, metricText, metricView, type CoverageMetric,
} from './use-donations-map';
import styles from './DonationsCoverageMap.module.css';
import PollingUnitDetails from './PollingUnitDetails';
import AreaDetails from './AreaDetails';

const PAGE_SIZE = 20;
const metrics = Object.keys(metricNames) as CoverageMetric[];
const areaLabels = { states: 'states', lgas: 'LGAs', wards: 'wards', pus: 'polling units' };
const naira = (value: number) => `₦${formatCount(value)}`;

export default function DonationsCoverageMap() {
  const [query, setQuery] = useState<GeographyQuery>({});
  const { data: response, phase, retry } = useDonationsMap(query);
  const geography = response?.geography ?? null;
  const [selected, setSelected] = useState<GeographyItem | null>(null);
  const [metric, setMetric] = useState<CoverageMetric>('coverage');
  const [basemap, setBasemap] = useState<Basemap>('map');
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [fitRevision, setFitRevision] = useState(0);
  const navigate = (next: GeographyQuery) => {
    setQuery(next); setSelected(null); setSearch(''); setPage(0);
  };
  const choose = (item: GeographyItem) => {
    if (!geography || phase !== 'ready') return;
    if (geography.level === 'pus') { setSelected(item); return; }
    if (geography.level === 'states') navigate({ state: item.id });
    else if (geography.level === 'lgas') navigate({ state: query.state, lga: item.id });
    else navigate({ state: query.state, lga: query.lga, ward: item.id });
  };
  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (geography?.items ?? []).filter(item =>
      `${item.name} ${item.id}`.toLocaleLowerCase().includes(needle) &&
      (!availableOnly || (response?.coverage[item.id]?.openSlots ?? 0) > 0));
  }, [geography, response, search, availableOnly]);
  const max = useMemo(() => Math.max(1, ...(geography?.items ?? [])
    .map(item => response?.coverage[item.id]?.[metric] ?? 0)), [geography, response, metric]);
  const appearance = useCallback((id: string) => metricView(response?.coverage[id], metric, max), [response, metric, max]);
  const displayData = useMemo(() => {
    if (!geography) return null;
    const ids = new Set(filtered.map(item => item.id));
    const originalIds = new Set(geography.items.map(item => item.id));
    return { ...geography, items: filtered, boundaries: {
      ...geography.boundaries,
      features: geography.boundaries.features.filter(feature => {
        const id = feature.properties?.navId;
        // Parent outlines at PU level are context, not synthetic PU locations.
        return !originalIds.has(id) || ids.has(id);
      }).map(feature => {
        const properties = feature.properties ?? {};
        const stats = response?.coverage[String(properties.navId)];
        const view = metricView(stats, metric, max);
        return { ...feature, properties: { ...properties, metricColor: view.color,
          metricOpacity: view.opacity, metricText: `${metricNames[metric]}: ${view.text}`,
          metricCount: view.value } };
      }),
    } };
  }, [geography, response, filtered, metric, max]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const scopeName = geography?.breadcrumbs.at(-1)?.label ?? 'Nigeria';

  return <section id="coverage-map" className={styles.panel} aria-label="Donation coverage map" aria-busy={phase === 'loading'}>
    <header className={styles.header}>
      <div>
        <div className={styles.eyebrow}>Geographic register / modelled allocation</div>
        <h3>Find where more eyewitnesses are needed</h3>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => {
          navigate({}); setAvailableOnly(false); setFitRevision(value => value + 1);
        }}><RotateCcw size={13} aria-hidden="true" />Reset Nigeria</button>
        <button type="button" className={styles.button} disabled={!geography?.bbox}
          onClick={() => setFitRevision(value => value + 1)}><LocateFixed size={13} aria-hidden="true" />Fit area</button>
        <a href="/donate" className={styles.primary}>Support the watch <ArrowRight size={13} aria-hidden="true" /></a>
      </div>
    </header>
    <p className={styles.note}>Explore state → LGA → ward → polling unit. Reporter allocation and funding are modelled estimates, not live staffing or funding inventory. Donations support the programme; this map does not earmark a donation for a location.</p>
    <nav className={styles.crumbs} aria-label="Coverage map breadcrumbs">
      <Globe2 size={14} aria-hidden="true" />
      <button type="button" onClick={() => navigate({})}>Nigeria</button>
      {geography?.breadcrumbs.filter(crumb => crumb.query.state).map((crumb, index) =>
        <span key={`${index}-${crumb.label}`}> / <button type="button"
          onClick={() => navigate(crumb.query)}>{crumb.label}</button></span>)}
    </nav>
    <p className={styles.caption} aria-live="polite">
      {phase === 'loading' ? 'Loading selected area…' : phase === 'error' ? 'Selected area unavailable.' :
        `${scopeName} · ${formatCount(geography?.totalExpected ?? 0)} imported polling units · ${formatCount(geography?.items.length ?? 0)} ${geography ? areaLabels[geography.level] : 'locations'} in this selection · ${response ? formatCount(response.scope.required) : '—'} reporter slots required by the model`}
    </p>
    <dl className={styles.stats} aria-label="Current area modelled coverage">
      {metrics.map(value => <div key={value} className={styles.stat}>
        <dt>{metricNames[value]}</dt>
        <dd>{response ? metricText(response.scope, value) : '—'}</dd>
      </div>)}
    </dl>
    <div className={styles.toolbar}>
      <div className={styles.actions}>
        <label>Basemap
          <select value={basemap} onChange={event => setBasemap(event.target.value as Basemap)}>
            <option value="map">Map</option><option value="none">None</option>
            <option value="satellite" disabled={!satelliteAvailable}>Satellite{!satelliteAvailable ? ' (unavailable)' : ''}</option>
          </select>
        </label>
        <label>Colour by
          <select value={metric} onChange={event => setMetric(event.target.value as CoverageMetric)}>
            {metrics.map(value => <option key={value} value={value}>{metricNames[value]}</option>)}
          </select>
        </label>
      </div>
      <label>Navigate to a location
        <select value="" disabled={phase !== 'ready'} onChange={event => {
          const item = filtered.find(row => row.id === event.target.value); if (item) choose(item);
        }}>
          <option value="">Choose {geography ? areaLabels[geography.level] : 'a location'}</option>
          {filtered.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id} · {metricText(response?.coverage[item.id], metric)}</option>)}
        </select>
      </label>
    </div>
    {phase === 'error' && <div role="alert" className={`${styles.notice} ${styles.error}`}>
      Coverage and geography could not load. No previous-area data or inferred counts are shown.{' '}
      <button type="button" className={styles.button} onClick={retry}>Retry coverage</button>
    </div>}
    <div className={styles.workspace}>
      <GeographicMapCanvas data={displayData} basemap={basemap} loading={phase === 'loading'}
        fitRevision={fitRevision} selected={phase === 'ready' && filtered.some(item => item.id === selected?.id) ? selected : null} onSelect={choose} pinAppearance={appearance}
        onClose={() => setSelected(null)}
        renderDetails={(item, persistent, close) => geography && (geography.level === 'pus' ?
          <PollingUnitDetails item={item} geography={geography} query={query} response={response} persistent={persistent} onClose={close} /> :
          <AreaDetails item={item} geography={geography} query={query} response={response} persistent={persistent}
            onClose={close} onExplore={() => choose(item)} />)} />
      <aside className={styles.sidebar} aria-label="Complete geographic location list">
        <label className={styles.search}>Search {geography ? areaLabels[geography.level] : 'locations'}
          <input type="search" value={search} placeholder="Name or full original ID"
            onChange={event => { setSelected(null); setSearch(event.target.value); setPage(0); }} />
        </label>
        <label className={styles.filter}>
          <input type="checkbox" checked={availableOnly} onChange={event => {
            setSelected(null); setAvailableOnly(event.target.checked); setPage(0);
          }} />Available only · open slots &gt; 0
        </label>
        <p className={styles.caption} aria-live="polite">{phase === 'ready' ? `${formatCount(filtered.length)} of ${formatCount(geography?.items.length ?? 0)} locations shown` : 'Counts unavailable while loading.'}<br />List includes missing coordinates and boundaries.</p>
        <div className={styles.rows}>
          {phase === 'loading' ? <div role="status" aria-label="Loading locations">
            {[1, 2, 3, 4].map(index => <div key={index} className={styles.skeleton} />)}
          </div> : filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map(item =>
            <div key={item.id} className={geography?.level === 'pus' ? undefined : styles.areaRow}>
            <button type="button" className={styles.row} key={item.id}
              aria-pressed={selected?.id === item.id} aria-controls={geography?.level === 'pus' ? 'donation-pu-details' : undefined}
              onClick={() => choose(item)}>
              <strong>{item.name}</strong>
              <small>{item.id} · {formatCount(item.expected)} imported PUs</small>
              <b>{metricNames[metric]}: {metricText(response?.coverage[item.id], metric)}</b>
              <small>{geography?.level === 'pus' ?
                !usableCoordinates(item) ? 'Coordinates missing · list navigation only' :
                  item.locationStatus === 'inside' ? 'Inside ward · original coordinates' : 'Location needs review · pin not shown' :
                item.boundaryAvailable ? 'Select to explore this area' : 'Boundary unavailable · select to explore'}</small>
            </button>
            {geography?.level !== 'pus' && <div className={styles.actions}>
              <button type="button" className={styles.button} aria-label={`View details for ${item.name}`}
                aria-controls="donation-area-details" aria-pressed={selected?.id === item.id}
                onClick={() => setSelected(item)}>View details</button>
              <button type="button" className={styles.button} aria-label={`Explore ${item.name}`}
                onClick={() => choose(item)}>Explore <ArrowRight size={12} aria-hidden="true" /></button>
            </div>}
            </div>)}
          {phase === 'ready' && !filtered.length && <div className={styles.notice}>
            <strong>No matching locations</strong>
            <p>Try a name or original ID, or clear the filters. Unknown coverage is not treated as an opening.</p>
            <button type="button" className={styles.button} onClick={() => {
              setSearch(''); setAvailableOnly(false); setPage(0);
            }}>Clear filters</button>
          </div>}
        </div>
        <div className={styles.pagination}>
          <button type="button" disabled={currentPage === 0 || phase !== 'ready'} onClick={() => setPage(currentPage - 1)}>Previous</button>
          <span aria-live="polite">{currentPage + 1} / {pages}</span>
          <button type="button" disabled={currentPage + 1 >= pages || phase !== 'ready'} onClick={() => setPage(currentPage + 1)}>Next</button>
        </div>
      </aside>
    </div>
    <div className={styles.legend} aria-label="Map legend">
      <span><i className={styles.swatch} style={{ background: metric === 'openSlots' || metric === 'fundingGapEstimate' ? '#aa7428' : '#16734e' }} />Stronger colour: higher {metricNames[metric].toLowerCase()}</span>
      <span><i className={styles.swatch} style={{ background: '#d9e8dc' }} />Pale: zero</span>
      <span><i className={styles.swatch} style={{ background: '#89948e' }} />Grey: unknown, not zero</span>
    </div>
    <p className={styles.caption}>Coverage colour uses a 0–100% scale; count metrics use the maximum in the current area. Only original coordinates marked inside the ward appear as pins. Locations needing review are never moved; missing geometry remains navigable in the list.</p>
    <p className={styles.notice}>Model assumptions: {response ? `${formatCount(response.assumptions.reportersPerPu)} reporters per PU · ${naira(response.assumptions.stipend)} stipend per reporter.` : 'Awaiting selected-area data.'}
      {' '}Funding-gap counts are reporter slots, not naira. Estimated stipend amounts multiply those slots by the model stipend. All displayed coverage and funded allocations are estimates from the donations baseline.</p>
    <p className={styles.licenses}>Geography: {geography?.source ?? 'Imported project register'}.{' '}
      <a href="/irev-geography/BOUNDARIES-LICENSE.md" target="_blank" rel="noopener noreferrer">Boundary source &amp; licence</a> ·{' '}
      <a href="https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt" target="_blank" rel="noopener noreferrer">MapLibre / BSD-3-Clause</a> ·{' '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap / ODbL</a>
      {satelliteAvailable && <> · <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener noreferrer">MapTiler attribution</a></>}
    </p>
  </section>;
}
