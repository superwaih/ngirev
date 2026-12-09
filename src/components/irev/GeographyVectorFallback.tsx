'use client';

import { useMemo, type KeyboardEvent } from 'react';
import type { Geometry, Position } from 'geojson';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import styles from './GeographyVectorFallback.module.css';
import { geographyLabels } from '@/lib/geography-labels';
import { metricAppearance, type MapMetric, type MetricCounts } from '@/lib/irev-map-metrics';

const WIDTH = 760;
const HEIGHT = 420;
const PADDING = 24;
const usable = (coordinates: GeographyItem['coordinates']): coordinates is [number, number] =>
  !!coordinates && coordinates.length === 2 && coordinates.every(Number.isFinite) &&
  Math.abs(coordinates[0]) <= 180 && Math.abs(coordinates[1]) <= 90;

function ringsFor(geometry: Geometry | null): Position[][] {
  if (geometry?.type === 'Polygon') return geometry.coordinates;
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates.flat();
  if (geometry?.type === 'GeometryCollection') return geometry.geometries.flatMap(ringsFor);
  return [];
}

/** Geographic coordinates are projected as provided; no centroid or synthetic PU positions. */
export default function GeographyVectorFallback({ data, review, onSelect, loading, metric = 'expected', metrics = {}, pinAppearance, onPreview, onPreviewEnd, detailIdPrefix = 'donation' }: {
  data: GeographyResponse | null;
  review: boolean;
  onSelect: (item: GeographyItem) => void;
  loading: boolean;
  metric?: MapMetric;
  metrics?: Record<string, MetricCounts | null>;
  pinAppearance?: (id: string) => { color: string; opacity: number; text: string };
  onPreview?: (item: GeographyItem) => void;
  onPreviewEnd?: () => void;
  detailIdPrefix?: string;
}) {
  const drawing = useMemo(() => {
    if (!data) return null;
    const rings = data.boundaries.features.flatMap(feature => ringsFor(feature.geometry));
    let bbox = data.bbox;
    // Boundary extents are a genuine fallback when the API has no precomputed bbox.
    if (!bbox || bbox.length !== 4 || !bbox.every(Number.isFinite) || bbox[2] < bbox[0] || bbox[3] < bbox[1]) {
      const positions: Position[] = rings.length ? rings.flat() : data.items
        .filter(item => item.locationStatus === 'inside' && usable(item.coordinates))
        .map(item => item.coordinates!);
      const validPositions = positions.filter(point => point.length >= 2 && point.slice(0, 2).every(Number.isFinite));
      if (!validPositions.length) return null;
      bbox = [Infinity, Infinity, -Infinity, -Infinity];
      for (const point of validPositions) {
        bbox[0] = Math.min(bbox[0], point[0]); bbox[1] = Math.min(bbox[1], point[1]);
        bbox[2] = Math.max(bbox[2], point[0]); bbox[3] = Math.max(bbox[3], point[1]);
      }
    }
    // Equirectangular lon/lat projection; one scale on both axes preserves aspect.
    const dx = Math.max(bbox[2] - bbox[0], .00001);
    const dy = Math.max(bbox[3] - bbox[1], .00001);
    const scale = Math.min((WIDTH - PADDING * 2) / dx, (HEIGHT - PADDING * 2) / dy);
    const left = (WIDTH - dx * scale) / 2;
    const top = (HEIGHT - dy * scale) / 2;
    const project = (point: Position) => [left + (point[0] - bbox[0]) * scale, top + (bbox[3] - point[1]) * scale];
    const path = (geometry: Geometry | null) => ringsFor(geometry).map(ring => {
      if (ring.length < 3 || ring.some(point => point.length < 2 || !point.slice(0, 2).every(Number.isFinite))) return '';
      return ring.map((point, index) => `${index ? 'L' : 'M'}${project(point).join(',')}`).join(' ') + ' Z';
    }).join(' ');
    return { project, areas: data.boundaries.features.map((feature, index) => ({
      key: String(feature.id ?? index), path: path(feature.geometry),
      item: data.items.find(item => item.id === feature.properties?.navId),
      name: String(feature.properties?.name ?? 'Imported boundary'),
      color: feature.properties?.metricColor as string | undefined,
      opacity: feature.properties?.metricOpacity as number | undefined,
      metricText: feature.properties?.metricText as string | undefined,
    })).filter(area => area.path) };
  }, [data]);

  const activate = (event: KeyboardEvent<SVGElement>, item: GeographyItem) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(item); }
  };
  const pins = data?.level === 'pus' ? data.items.filter(item =>
    usable(item.coordinates) && (item.locationStatus === 'inside' || review)) : [];

  return <div className={styles.fallback} aria-label="Geographic vector fallback">
    <p className={styles.caption}><strong>Boundary-only geographic map · no basemap</strong><br />
      {loading ? 'Loading imported geography…' : 'MapLibre is loading or unavailable. Select an outlined area or a polling-unit pin; the complete list remains available.'}</p>
    {drawing && (drawing.areas.length > 0 || pins.length > 0) ? <svg className={styles.svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid meet" role="group" aria-label="Imported geographic boundaries and original polling-unit coordinates">
      {drawing.areas.map(area => <path key={area.key} d={area.path} fillRule="evenodd"
        className={`${styles.area} ${area.item ? styles.interactive : ''}`}
        style={{ fill: area.color, fillOpacity: area.opacity }}
        role={area.item ? 'button' : undefined} tabIndex={area.item ? 0 : undefined}
        aria-label={area.item ? `${area.item.name} · ${area.item.id} · ${area.item.expected.toLocaleString('en-NG')} PUs expected${area.metricText ? ` · ${area.metricText}` : ''}` : undefined}
        onClick={area.item ? () => onSelect(area.item!) : undefined}
        onMouseEnter={area.item && onPreview ? () => onPreview(area.item!) : undefined}
        onMouseLeave={area.item ? onPreviewEnd : undefined}
        onFocus={area.item && onPreview ? () => onPreview(area.item!) : undefined}
        onBlur={area.item ? onPreviewEnd : undefined}
        onKeyDown={area.item ? event => activate(event, area.item!) : undefined}>
        <title>{area.item ? `${area.item.name} · ${area.item.id} · ${area.item.expected.toLocaleString('en-NG')} PUs expected` : area.name}{area.metricText ? ` · ${area.metricText}` : ''}</title>
      </path>)}
      {data && geographyLabels(data.boundaries).map(label => {
        const feature = data.boundaries.features.find((feature, index) => String(feature.id ?? index) === label.id);
        const item = onPreview ? data.items.find(item => item.id === feature?.properties?.navId) : undefined;
        const [x, y] = drawing.project(label.coordinates);
        const words = label.name.split(' ');
        const lines: string[] = [];
        for (const word of words) {
          if (lines.length && `${lines[lines.length - 1]} ${word}`.length <= 13) lines[lines.length - 1] += ` ${word}`;
          else lines.push(word);
        }
        return <text key={label.id} x={x} y={y} className={styles.areaLabel} aria-hidden={item ? undefined : true}
          style={item ? { pointerEvents: 'auto', cursor: 'pointer' } : undefined}
          role={item ? 'button' : undefined} tabIndex={item ? 0 : undefined}
          aria-label={item ? `${item.name} · ${item.id} · Preview details or select to explore` : undefined}
          aria-controls={item ? `${detailIdPrefix}-area-details` : undefined}
          onMouseEnter={item ? () => onPreview?.(item) : undefined} onMouseLeave={item ? onPreviewEnd : undefined}
          onFocus={item ? () => onPreview?.(item) : undefined} onBlur={item ? onPreviewEnd : undefined}
          onClick={item ? () => onSelect(item) : undefined} onKeyDown={item ? event => activate(event, item) : undefined}>
          {lines.map((line, index) => <tspan key={index} x={x} dy={index === 0 ? -(lines.length - 1) * 4 : 8}>{line}</tspan>)}
        </text>;
      })}
      {pins.map(item => {
        const [cx, cy] = drawing.project(item.coordinates!);
        const view = pinAppearance?.(item.id) ?? metricAppearance(metric, metrics[item.id], item.expected);
        const showMetric = !!pinAppearance || metric !== 'expected';
        const description = `${item.name} · ${item.id} · ${item.locationStatus === 'inside' ? 'Inside ward' : 'Needs location review'}${showMetric ? ` · ${view.text}` : ''}`;
        return <circle key={item.id} cx={cx} cy={cy} r="5" className={`${styles.pin} ${item.locationStatus !== 'inside' ? styles.review : ''}`}
          style={{ fill: showMetric ? view.color : undefined, fillOpacity: showMetric ? view.opacity : undefined }}
          role="button" tabIndex={0} aria-label={description} onClick={() => onSelect(item)} onKeyDown={event => activate(event, item)}>
          <title>{description}</title>
        </circle>;
      })}
    </svg> : <div className={styles.empty}><strong>{loading ? 'Loading geographic boundaries' : 'No drawable boundary available'}</strong>
      <p>Use the location list to continue. Missing boundaries or coordinates are never replaced with invented locations.</p></div>}
  </div>;
}
