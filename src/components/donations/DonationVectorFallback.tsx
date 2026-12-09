'use client';

import { useMemo } from 'react';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import { geographyLabels } from '@/lib/geography-labels';
import GeographyVectorFallback from '@/components/irev/GeographyVectorFallback';
import { ballotBoxPath, ballotLocationPath, plottedPollingUnits, pollingUnitDrawing } from './polling-unit-markers';
import styles from './DonationsCoverageMap.module.css';

/** Original-coordinate ballot markers; review coordinates are always opt-in. */
export default function DonationVectorFallback({ data, loading, onSelect, onPreview, onPreviewEnd, selected, pinAppearance, review = false, detailIdPrefix = 'donation' }: {
  data: GeographyResponse | null; loading: boolean; selected: GeographyItem | null;
  onSelect: (item: GeographyItem) => void;
  onPreview: (item: GeographyItem) => void; onPreviewEnd: () => void;
  pinAppearance: (id: string) => { color: string; opacity: number; text: string };
  review?: boolean; detailIdPrefix?: string;
}) {
  const drawing = useMemo(() => data ? pollingUnitDrawing(data, review) : null, [data, review]);
  if (data?.level !== 'pus') return <GeographyVectorFallback data={data} loading={loading}
    review={review} detailIdPrefix={detailIdPrefix} onSelect={onSelect} onPreview={onPreview} onPreviewEnd={onPreviewEnd} pinAppearance={pinAppearance} />;
  const pins = plottedPollingUnits(data, review);
  return <div className={styles.vectorFallback} aria-label="Geographic vector fallback">
    <p className={styles.vectorCaption}><strong>Boundary-only geographic map · no basemap</strong><br />
      {loading ? 'Loading imported geography…' : `Hover or focus a ballot pin for details. Select to keep details open. ${review ? 'Location-review coordinates included; positions are unverified.' : 'Original inside-ward coordinates only.'}`}</p>
    {drawing && (data.boundaries.features.length > 0 || pins.length > 0) ?
      <svg className={styles.vectorSvg} viewBox="0 0 760 420" preserveAspectRatio="xMidYMid meet"
        role="group" aria-label="Imported geographic boundaries and original polling-unit coordinates">
        {data.boundaries.features.map((feature, index) => <path key={String(feature.id ?? index)}
          d={drawing.path(feature.geometry)} fillRule="evenodd" className={styles.vectorArea}
          style={{ fill: feature.properties?.metricColor, fillOpacity: feature.properties?.metricOpacity }}>
          <title>{String(feature.properties?.name ?? 'Imported boundary')}</title>
        </path>)}
        {geographyLabels(data.boundaries).map(label => {
          const [x, y] = drawing.project(label.coordinates);
          return <text key={label.id} x={x} y={y} className={styles.vectorLabel} aria-hidden="true">{label.name}</text>;
        })}
        {pins.map(item => {
          const [x, y] = drawing.project(item.coordinates!);
          const view = pinAppearance(item.id);
          const labelX = x > 380 ? -26 : 26;
          const lines = item.name.match(/.{1,26}(?:\s|$)|\S{1,26}/g)?.map(line => line.trim()) ?? [item.name];
          return <g key={item.id} transform={`translate(${x},${y})`} className={styles.vectorPin}
            role="button" tabIndex={0} aria-label={`${item.name} · ${item.id} · View polling unit details`}
            aria-pressed={selected?.id === item.id} aria-controls={`${detailIdPrefix}-pu-details`}
            onMouseEnter={() => onPreview(item)} onMouseLeave={onPreviewEnd}
            onFocus={() => onPreview(item)} onBlur={onPreviewEnd} onClick={() => onSelect(item)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(item); }
            }}>
            <title>{item.name} · {item.id} · {view.text}</title>
            <rect x="-22" y="-46" width="44" height="48" fill="transparent"
              stroke="transparent" strokeWidth="24" vectorEffect="non-scaling-stroke" pointerEvents="all" />
            <g transform="translate(-20,-44)" aria-hidden="true">
              <path d={ballotLocationPath} fill="#f5f2e9" stroke="#143929" strokeWidth="1.5" className={styles.vectorIcon} />
              <path d={ballotLocationPath} fill={view.color} fillOpacity={view.opacity} />
              <path d={ballotBoxPath} fill="none" stroke="#143929" strokeWidth="1.6" strokeLinejoin="round" />
            </g>
            <text x={labelX} y="-28" textAnchor={x > 380 ? 'end' : 'start'} className={styles.vectorPinLabel} aria-hidden="true">
              {lines.map((line, index) => <tspan key={index} x={labelX} dy={index ? 14 : 0}>{line}</tspan>)}
              <tspan x={labelX} dy="15" className={styles.vectorPinCode}>{item.id}</tspan>
            </text>
          </g>;
        })}
      </svg> : <div className={styles.notice}><strong>{loading ? 'Loading geographic boundaries' : 'No drawable boundary available'}</strong>
        <p>Use the location list to continue. Missing boundaries or coordinates are never replaced with invented locations.</p></div>}
  </div>;
}
