'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { GeoJSONSource, Map as LibreMap, StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import { geographyLabels } from '@/lib/geography-labels';
import DonationVectorFallback from './DonationVectorFallback';
import { ballotBoxPath, ballotLocationPath, plottedPollingUnits, usableCoordinates } from './polling-unit-markers';
import styles from './DonationsCoverageMap.module.css';

export type Basemap = 'map' | 'none' | 'satellite';
export const satelliteAvailable = !!process.env.NEXT_PUBLIC_MAPTILER_KEY;
const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
export { usableCoordinates } from './polling-unit-markers';

export default function GeographicMapCanvas({ data, basemap, loading, fitRevision, selected, onSelect, pinAppearance, renderDetails, onClose, review = false, detailIdPrefix = 'donation', previewItem }: {
  data: GeographyResponse | null; basemap: Basemap; loading: boolean; fitRevision: number;
  selected: GeographyItem | null; onSelect: (item: GeographyItem) => void;
  pinAppearance: (id: string) => { color: string; opacity: number; text: string };
  renderDetails: (item: GeographyItem, persistent: boolean, close: () => void) => ReactNode;
  onClose: () => void;
  review?: boolean; detailIdPrefix?: string;
  previewItem?: GeographyItem | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LibreMap | null>(null);
  const baseLayers = useRef<{ id: string; visibility: NonNullable<StyleSpecification['layers'][number]['layout']>['visibility'] }[]>([]);
  const markers = useRef<import('maplibre-gl').Marker[]>([]);
  const updateLabelSides = () => {
    const instance = map.current;
    if (!instance || !container.current) return;
    for (const marker of markers.current) {
      const element = marker.getElement();
      if (!element.dataset.puId) continue;
      const label = element.querySelector(`.${styles.puLabel}`);
      label?.classList.toggle(styles.puLabelLeft, instance.project(marker.getLngLat()).x > container.current.clientWidth / 2);
    }
  };
  const Marker = useRef<typeof import('maplibre-gl').Marker | null>(null);
  const dataRef = useRef(data); dataRef.current = data;
  const chooseRef = useRef(onSelect); chooseRef.current = onSelect;
  const [previewState, setPreview] = useState<{ item: GeographyItem; data: GeographyResponse | null } | null>(null);
  const preview = previewState && previewState.data === data ? previewState.item : null;
  const detailsContainer = useRef<HTMLDivElement>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedRef = useRef(selected); selectedRef.current = selected;
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const cancelPreviewEnd = () => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = null;
  };
  const showPreview = (item: GeographyItem) => { cancelPreviewEnd(); setPreview({ item, data: dataRef.current }); };
  const endPreview = () => {
    cancelPreviewEnd();
    previewTimer.current = setTimeout(() => {
      if (!detailsContainer.current?.contains(document.activeElement) && !detailsContainer.current?.matches(':hover')) setPreview(null);
    }, 600);
  };
  const closeDetails = () => { cancelPreviewEnd(); setPreview(null); closeRef.current(); };
  useEffect(() => {
    cancelPreviewEnd();
    setPreview(null);
  }, [selected]);
  useEffect(() => {
    cancelPreviewEnd();
    setPreview(null);
    return () => { if (previewTimer.current) clearTimeout(previewTimer.current); };
  }, [data]);
  useEffect(() => {
    if (previewItem === undefined) return;
    if (previewItem) showPreview(previewItem); else endPreview();
  }, [previewItem]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDetails();
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, []);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let instance: LibreMap | null = null;
    let observer: ResizeObserver | null = null;
    setReady(false); setError('');
    import('maplibre-gl').then(lib => {
      if (!active || !container.current) return;
      Marker.current = lib.Marker;
      lib.setWorkerUrl(new URL(`/maplibre/${lib.getVersion()}/maplibre-gl-worker.mjs`, window.location.origin).href);
      const style: StyleSpecification = {
        version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' } },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      };
      instance = new lib.Map({ container: container.current, style: key
        ? `https://api.maptiler.com/maps/streets-v4/style.json?key=${encodeURIComponent(key)}` : style,
      center: [8.4, 9.1], zoom: 5, attributionControl: { compact: false } });
      map.current = instance;
      instance.on('move', updateLabelSides);
      instance.addControl(new lib.NavigationControl(), 'top-right');
      instance.on('error', () => {
        if (active) setError('Map tiles or style unavailable. No provider was switched. Use the geographic list or boundary fallback.');
      });
      instance.on('load', () => {
        if (!active || !instance) return;
        baseLayers.current = instance.getStyle().layers.map(layer => ({ id: layer.id, visibility: layer.layout?.visibility ?? 'visible' }));
        if (key) {
          instance.addSource('satellite', { type: 'raster', url: `https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=${encodeURIComponent(key)}` });
          instance.addLayer({ id: 'satellite', source: 'satellite', type: 'raster', layout: { visibility: 'none' } });
        }
        for (const id of ['boundaries']) instance.addSource(id, {
          type: 'geojson', data: { type: 'FeatureCollection', features: [] },
        });
        instance.addLayer({ id: 'areas', source: 'boundaries', type: 'fill',
          paint: { 'fill-color': ['coalesce', ['get', 'metricColor'], '#89948e'],
            'fill-opacity': ['coalesce', ['get', 'metricOpacity'], .35] } });
        instance.addLayer({ id: 'area-lines', source: 'boundaries', type: 'line', paint: { 'line-color': '#16734e', 'line-width': 1.2 } });
        instance.on('click', event => {
          if (!instance) return;
          const id = instance.queryRenderedFeatures(event.point, { layers: ['areas'] })
            .find(feature => typeof feature.properties?.navId === 'string')?.properties?.navId;
          const item = dataRef.current?.items.find(row => row.id === id);
          if (item) chooseRef.current(item);
        });
        instance.on('mousemove', event => {
          if (!instance) return;
          const features = instance.queryRenderedFeatures(event.point, { layers: ['areas'] });
          const item = dataRef.current?.level !== 'pus' ? dataRef.current?.items.find(row =>
            features.some(feature => feature.properties?.navId === row.id)) : undefined;
          instance.getCanvas().style.cursor = item ? 'pointer' : '';
          if (item) showPreview(item); else if (dataRef.current?.level !== 'pus') endPreview();
        });
        instance.on('mouseout', endPreview);
        setReady(true);
      });
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => instance?.resize()); observer.observe(container.current);
      }
    }).catch(() => {
      if (active) setError('Interactive map could not start. Boundary navigation and the complete location list remain available.');
    });
    return () => {
      active = false; observer?.disconnect(); markers.current.forEach(marker => marker.remove());
      markers.current = []; instance?.remove(); map.current = null;
    };
  }, [attempt]);
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    baseLayers.current.forEach(layer => instance.setLayoutProperty(layer.id, 'visibility', basemap === 'map' ? layer.visibility : 'none'));
    if (key) instance.setLayoutProperty('satellite', 'visibility', basemap === 'satellite' ? 'visible' : 'none');
  }, [basemap, ready]);
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    (instance.getSource('boundaries') as GeoJSONSource).setData(data?.boundaries ?? { type: 'FeatureCollection', features: [] });
    markers.current.forEach(marker => marker.remove()); markers.current = [];
    const LabelMarker = Marker.current;
    if (data && LabelMarker) markers.current = geographyLabels(data.boundaries).map(label => {
      const feature = data.boundaries.features.find((feature, index) => String(feature.id ?? index) === label.id);
      const item = data.level !== 'pus' ? data.items.find(row => row.id === feature?.properties?.navId) : undefined;
      const element = document.createElement(item ? 'button' : 'span');
      element.className = `${styles.areaLabel} ${item ? styles.areaLabelButton : ''}`;
      element.textContent = label.name;
      if (item) {
        (element as HTMLButtonElement).type = 'button';
        element.setAttribute('aria-label', `${item.name} · ${item.id} · Preview details or select to explore`);
        element.setAttribute('aria-controls', `${detailIdPrefix}-area-details`);
        element.addEventListener('mouseenter', () => showPreview(item));
        element.addEventListener('mouseleave', endPreview);
        element.addEventListener('focus', () => showPreview(item));
        element.addEventListener('blur', endPreview);
        element.addEventListener('click', event => { event.stopPropagation(); closeDetails(); chooseRef.current(item); });
      } else element.setAttribute('aria-hidden', 'true');
      return new LabelMarker({ element, anchor: 'center' }).setLngLat(label.coordinates).addTo(instance);
    });
    if (LabelMarker) for (const item of plottedPollingUnits(data, review)) {
      const view = pinAppearance(item.id);
      const element = document.createElement('button');
      element.type = 'button'; element.className = styles.puMarker;
      element.dataset.puId = item.id;
      element.setAttribute('aria-label', `${item.name} · ${item.id} · View polling unit details`);
      element.setAttribute('aria-controls', `${detailIdPrefix}-pu-details`);
      element.setAttribute('aria-pressed', String(selectedRef.current?.id === item.id));
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 40 44'); svg.setAttribute('aria-hidden', 'true');
      const path = (d: string, fill: string, stroke?: string) => {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        node.setAttribute('d', d); node.setAttribute('fill', fill);
        if (stroke) { node.setAttribute('stroke', stroke); node.setAttribute('stroke-width', '1.6'); }
        svg.append(node); return node;
      };
      path(ballotLocationPath, '#f5f2e9', '#143929');
      path(ballotLocationPath, view.color).setAttribute('fill-opacity', String(view.opacity));
      path(ballotBoxPath, 'none', '#143929');
      const label = document.createElement('span'); label.className = styles.puLabel;
      label.setAttribute('aria-hidden', 'true');
      const name = document.createElement('strong'); name.textContent = item.name;
      const code = document.createElement('small'); code.textContent = item.id;
      label.append(name, code); element.append(svg, label);
      element.addEventListener('click', event => { event.stopPropagation(); cancelPreviewEnd(); setPreview(null); chooseRef.current(item); });
      element.addEventListener('mouseenter', () => showPreview(item));
      element.addEventListener('mouseleave', endPreview);
      element.addEventListener('focus', () => showPreview(item));
      element.addEventListener('blur', endPreview);
      markers.current.push(new LabelMarker({ element, anchor: 'bottom' }).setLngLat(item.coordinates!).addTo(instance));
    }
    updateLabelSides();
  }, [data, pinAppearance, ready, review, detailIdPrefix]);
  const bboxKey = data?.bbox?.join(',');
  useEffect(() => {
    const bbox = bboxKey?.split(',').map(Number);
    if (ready && bbox?.length === 4 && bbox.every(Number.isFinite)) map.current?.fitBounds(
      [[bbox[0], bbox[1]], [bbox[2], bbox[3]]], { padding: 35, maxZoom: 14, duration: 0 });
  }, [bboxKey, ready, fitRevision]);
  useEffect(() => {
    for (const marker of markers.current) {
      const element = marker.getElement();
      if (element.dataset.puId) element.setAttribute('aria-pressed', String(element.dataset.puId === selected?.id));
    }
    if (ready && selected && data?.level === 'pus' && usableCoordinates(selected) && (selected.locationStatus === 'inside' || review)) {
      map.current?.flyTo({ center: selected.coordinates!, zoom: 15, duration: 0 });
    }
  }, [selected, ready, review, data?.level]);
  return <div>
    {error && <p role="alert" className={styles.notice}>{error}{' '}
      <button type="button" className={styles.button} onClick={() => setAttempt(value => value + 1)}>Retry map</button></p>}
    <div className={styles.mapWrap}>
      <div ref={container} className={styles.canvas} aria-label="Coverage boundaries and original polling-unit locations" />
      {!ready && <DonationVectorFallback data={data} onSelect={onSelect} loading={loading}
        selected={selected} onPreview={showPreview} onPreviewEnd={endPreview} pinAppearance={pinAppearance}
        review={review} detailIdPrefix={detailIdPrefix} />}
      {(selected || preview) && <div ref={detailsContainer} className={styles.mapDetails} onMouseEnter={cancelPreviewEnd}
        onMouseLeave={endPreview} onFocusCapture={cancelPreviewEnd} onBlurCapture={endPreview}>
        {renderDetails((preview ?? selected)!, !!selected && (!preview || preview.id === selected.id), closeDetails)}
      </div>}
    </div>
    <p className={styles.caption}>{!ready ? `Boundary fallback: colours show the selected metric; ${review ? 'original location-review coordinates included (unverified).' : 'only original inside-ward coordinates are plotted.'}` :
      basemap === 'none' ? 'No basemap · geographic overlays remain visible.' :
        basemap === 'satellite' ? 'MapTiler satellite · geographic overlays remain visible.' :
          key ? 'MapTiler basemap · OpenStreetMap contributors' : 'OpenStreetMap basemap · Satellite requires a configured MapTiler key.'}</p>
  </div>;
}
