'use client';

import { useCallback, useMemo, useState } from 'react';
import { ArrowRight, LocateFixed, MapPin, RefreshCw, RotateCcw } from 'lucide-react';
import { PARTIES } from '@/data/electionData';
import type { GeographyItem, GeographyQuery } from '@/lib/irev-geography-types';
import type { ElectionMapLayer, MapElection } from '@/lib/election-map-types';
import GeographicMapCanvas, { satelliteAvailable, usableCoordinates, type Basemap } from '../donations/GeographicMapCanvas';
import { useElectionMap } from './use-election-map';
import { count, layerNames, layerValue, metricText, metricView } from './election-map-metrics';
import ElectionMapDetails from './ElectionMapDetails';
import ElectionMapResultCard from './ElectionMapResultCard';
import styles from './ElectionMapSection.module.css';
import shared from '../donations/DonationsCoverageMap.module.css';

const layers = Object.keys(layerNames) as ElectionMapLayer[];
const locationNames = { states: 'state', lgas: 'LGAs', wards: 'wards', pus: 'polling units' };
const PAGE_SIZE = 20;

export default function ElectionMapSection({ election }: { election: MapElection }) {
  // A new election must never inherit another election's drill-down state.
  return <ElectionMapExplorer key={election} election={election} />;
}

function ElectionMapExplorer({ election }: { election: MapElection }) {
  const [query, setQuery] = useState<GeographyQuery>({});
  const { data: response, phase, refresh } = useElectionMap(election, query);
  const geography = response?.geography ?? null;
  const [layer, setLayer] = useState<ElectionMapLayer>('results');
  const [basemap, setBasemap] = useState<Basemap>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [fitRevision, setFitRevision] = useState(0);
  const electionLabel = election === 'ekiti-2026' ? 'Ekiti 2026' : 'Osun 2026';
  const navigate = (next: GeographyQuery) => {
    setQuery(next); setSelectedId(null); setSearch(''); setPage(0);
    setFitRevision(value => value + 1);
  };
  const choose = (item: GeographyItem) => {
    if (!response || phase !== 'ready') return;
    const current = response.query;
    if (geography?.level === 'pus') setSelectedId(item.id);
    else if (geography?.level === 'states') navigate({ state: item.id });
    else if (geography?.level === 'lgas') navigate({ state: current.state, lga: item.id });
    else navigate({ state: current.state, lga: current.lga, ward: item.id });
  };
  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (geography?.items ?? []).filter(item => `${item.name} ${item.id}`.toLocaleLowerCase().includes(needle));
  }, [geography, search]);
  const max = useMemo(() => Math.max(1, ...(geography?.items ?? []).map(item =>
    layerValue(response?.areas[item.id], layer, response?.sources) ?? 0)), [geography, response, layer]);
  const appearance = useCallback((id: string) =>
    metricView(response?.areas[id], layer, response?.sources, max), [response, layer, max]);
  const displayData = useMemo(() => {
    if (!geography) return null;
    const ids = new Set(filtered.map(item => item.id));
    const originalIds = new Set(geography.items.map(item => item.id));
    return { ...geography, items: filtered, boundaries: {
      ...geography.boundaries,
      features: geography.boundaries.features.filter(feature => {
        const id = String(feature.properties?.navId);
        return !originalIds.has(id) || ids.has(id);
      }).map(feature => {
        const properties = feature.properties ?? {};
        const view = metricView(response?.areas[String(properties.navId)], layer, response?.sources, max);
        return { ...feature, properties: { ...properties, metricColor: view.color,
          metricOpacity: view.opacity, metricText: `${layerNames[layer]}: ${view.text}` } };
      }),
    } };
  }, [geography, response, filtered, layer, max]);
  const selected = filtered.find(item => item.id === selectedId) ?? null;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const scopeName = geography?.breadcrumbs.filter(crumb => crumb.query.state).at(-1)?.label ?? electionLabel;
  const parties = response ? [...new Set(Object.values(response.areas).map(area => area.leader).filter((value): value is string => !!value))] : [];
  const renderDetails = (item: GeographyItem, persistent: boolean, close: () => void) =>
    response && geography && <ElectionMapResultCard item={item} area={response.areas[item.id]} response={response}
      level={geography.level} persistent={persistent} close={close}
      explore={geography.level !== 'pus' ? () => choose(item) : undefined}
      coordinates={!usableCoordinates(item) ? 'Coordinates missing · list navigation only.' :
        item.locationStatus === 'inside' ? `Original coordinates: ${item.coordinates!.join(', ')} · inside ward.` :
          'Location needs review · original coordinates retained; pin not plotted.'} />;

  return <section className={shared.panel} aria-label={`${electionLabel} election map`} aria-busy={phase === 'loading'}>
    <header className={shared.header}>
      <div><p className={shared.eyebrow}>Election evidence / geographic context</p><h3>{electionLabel} · Election Map</h3></div>
      <div className={shared.actions}>
        <button type="button" className={shared.button} onClick={() => navigate({})}><RotateCcw size={13} />Reset {electionLabel}</button>
        <button type="button" className={shared.button} disabled={!geography?.bbox} onClick={() => setFitRevision(value => value + 1)}><LocateFixed size={13} />Fit area</button>
        <button type="button" className={shared.button} onClick={refresh} disabled={phase === 'loading'}><RefreshCw size={13} />Refresh evidence</button>
      </div>
    </header>
    <p className={shared.note}>Explore state → LGA → ward → polling unit. Map colours describe the selected evidence layer, not official declarations. Unknown evidence is never shown as zero.</p>
    <nav className={shared.crumbs} aria-label="Election map breadcrumbs">
      <MapPin size={14} /><button type="button" onClick={() => navigate({})}>{electionLabel} · reset</button>
      {geography?.breadcrumbs.filter(crumb => crumb.query.state &&
        (!response?.query.state || crumb.query.state === response.query.state)).map((crumb, index) =>
        <span key={`${index}-${crumb.label}`}> / <button type="button" onClick={() => navigate(crumb.query)}>{crumb.label}</button></span>)}
    </nav>
    <p className={shared.caption} aria-live="polite">{phase === 'loading' ? 'Loading selected area · previous evidence hidden…' : phase === 'error' ? 'Selected area evidence unavailable.' :
      `${scopeName} · ${count(response?.scope.expected)} expected PUs · refreshed ${response?.fetchedAt} · polls every 60 seconds`}</p>
    <dl className={shared.stats} aria-label="Scope overview for all five topics">
      {layers.map(value => <div key={value} className={shared.stat}><dt>{layerNames[value]}</dt>
        <dd style={{ fontSize: value === 'results' ? 13 : 16 }}>{response ? metricText(response.scope, value, response.sources) : 'Unknown'}</dd></div>)}
    </dl>
    <div className={shared.toolbar}>
      <div className={shared.actions}>
        <label>Basemap<select value={basemap} onChange={event => setBasemap(event.target.value as Basemap)}>
          <option value="map">Map</option><option value="none">None</option>
          <option value="satellite" disabled={!satelliteAvailable}>Satellite{!satelliteAvailable ? ' (unavailable)' : ''}</option>
        </select></label>
        <label>Evidence layer<select value={layer} onChange={event => setLayer(event.target.value as ElectionMapLayer)}>
          {layers.map(value => <option key={value} value={value}>{layerNames[value]}</option>)}
        </select></label>
      </div>
      <label>Navigate to a location<select value="" disabled={phase !== 'ready'} onChange={event => {
        const item = filtered.find(row => row.id === event.target.value); if (item) choose(item);
      }}><option value="">Choose {geography ? locationNames[geography.level] : 'a location'}</option>
        {filtered.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
      </select></label>
    </div>
    <p className={`${shared.note} ${styles.layerLabel}`}>Selected layer: {layerNames[layer]}</p>
    {layer === 'incidents' && <div className={styles.warning} role="note">
      {election === 'ekiti-2026' ? <><strong>SIMULATED INCIDENTS — not verified eyewitness reports.</strong> These counts and categories are a deterministic simulation. No incident photographs are fabricated or shown here.</> :
        <><strong>Osun incident evidence unavailable.</strong> Grey means unknown, not zero incidents.</>}
    </div>}
    {layer === 'turnout' && <div className={styles.warning}>Accreditation-based proxy · partial coverage. Only matched same-source readable PU pairs contribute; this is not electionwide official participation.</div>}
    {phase === 'error' && <div role="alert" className={`${shared.notice} ${shared.error}`}>Election evidence could not load. No previous-area data or inferred counts are shown. <button type="button" className={shared.button} onClick={refresh}>Retry evidence</button></div>}
    <div className={shared.workspace}>
      <GeographicMapCanvas data={displayData} basemap={basemap} loading={phase === 'loading'}
        fitRevision={fitRevision} selected={selected} onSelect={choose} pinAppearance={appearance}
        onClose={() => setSelectedId(null)} renderDetails={renderDetails} />
      <aside className={shared.sidebar} aria-label="Complete election geographic location list">
        <label className={shared.search}>Search {geography ? locationNames[geography.level] : 'locations'}
          <input type="search" value={search} placeholder="Name or full original ID" onChange={event => {
            setSearch(event.target.value); setPage(0); setSelectedId(null);
          }} /></label>
        <p className={shared.caption}>{phase === 'ready' ? `${count(filtered.length)} locations shown` : 'Location counts unavailable.'} · List includes missing boundaries and coordinates.</p>
        <div className={shared.rows}>
          {phase === 'loading' && <div role="status" aria-label="Loading election locations">{[1, 2, 3, 4].map(index => <div className={shared.skeleton} key={index} />)}</div>}
          {filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE).map(item => <div key={item.id} className={shared.areaRow}>
            <button type="button" className={shared.row} onClick={() => choose(item)} aria-pressed={selectedId === item.id}>
              <strong>{item.name}</strong><small>{item.id} · {count(item.expected)} expected PUs</small>
              <b>{layerNames[layer]}: {metricText(response?.areas[item.id], layer, response?.sources)}</b>
              <small>{geography?.level === 'pus' ? !usableCoordinates(item) ? 'Missing coordinates · details available' :
                item.locationStatus === 'inside' ? 'Original inside-ward coordinates' : 'Coordinates need review · pin hidden' :
                item.boundaryAvailable ? 'Select to explore' : 'Boundary missing · list exploration available'}</small>
            </button>
            <div className={shared.actions}><button type="button" className={shared.button}
              aria-label={`View details for ${item.name}`} aria-pressed={selectedId === item.id}
              onClick={() => setSelectedId(item.id)}>View details</button>
              {geography?.level !== 'pus' && <button type="button" className={shared.button} aria-label={`Explore ${item.name}`} onClick={() => choose(item)}>Explore<ArrowRight size={12} /></button>}
            </div>
          </div>)}
          {phase === 'ready' && !filtered.length && <div className={shared.notice}><strong>No matching locations</strong>
            <p>Try a name or original ID. Missing evidence does not remove a location from the list.</p>
            <button type="button" className={shared.button} onClick={() => { setSearch(''); setPage(0); }}>Clear search</button></div>}
        </div>
        <div className={shared.pagination}>
          <button type="button" disabled={currentPage === 0 || phase !== 'ready'} onClick={() => setPage(currentPage - 1)}>Previous</button>
          <span>{currentPage + 1} / {pages}</span><button type="button" disabled={currentPage + 1 >= pages || phase !== 'ready'} onClick={() => setPage(currentPage + 1)}>Next</button>
        </div>
      </aside>
    </div>
    <div className={shared.legend} aria-label={`${layerNames[layer]} legend`}>
      {layer === 'results' ? <>{parties.map(party => <span key={party}><i className={shared.swatch} style={{ background: PARTIES[party]?.color ?? '#89948e' }} />{party} leading, not declared</span>)}
        <span><i className={shared.swatch} style={{ background: '#aa7428' }} />Tie · no single leader</span></> :
        <><span><i className={shared.swatch} style={{ background: layer === 'incidents' ? '#aa7428' : layer === 'turnout' ? '#367e8b' : '#16734e' }} />Stronger colour: higher {layerNames[layer]}{layer === 'turnout' ? ' · 0–100% scale' : ` · current-area maximum ${count(max)}`}</span>
          <span><i className={shared.swatch} style={{ background: '#d9e8dc' }} />Pale: known zero</span></>}
      <span><i className={shared.swatch} style={{ background: '#89948e' }} />Grey: unknown / unavailable, not zero</span>
    </div>
    <p className={shared.caption}>Only original coordinates marked inside the ward are plotted. Locations needing review are never moved. Missing geometry remains navigable in the list.</p>
    {response && <section className={shared.detail} aria-label="Current scope evidence details"><h4>{scopeName} · scope evidence</h4><ElectionMapDetails area={response.scope} response={response} /></section>}
    <footer className={styles.sources} aria-label="Election map sources and provenance">
      <strong>Sources &amp; provenance · {electionLabel}</strong>
      {response ? <>
        <p>Results: {response.sources.results}</p><p>Demographics: {response.sources.demographics}</p>
        <p>IReV: {response.sources.sheets}</p><p>Incidents: {response.sources.incidents}</p>
        <p>Turnout: {response.sources.turnout}</p><p>Geography: {response.geography.source}</p>
      </> : <p>Source statements unavailable until the selected area loads. No fallback election evidence is substituted.</p>}
      <p><a href="/irev-geography/BOUNDARIES-LICENSE.md" target="_blank" rel="noopener noreferrer">Boundary source &amp; licence</a> · <a href="https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt" target="_blank" rel="noopener noreferrer">MapLibre / BSD-3-Clause</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap / ODbL</a>
        {satelliteAvailable && <> · <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener noreferrer">MapTiler attribution</a></>}</p>
    </footer>
  </section>;
}
