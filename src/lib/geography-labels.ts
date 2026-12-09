import type { FeatureCollection, Geometry } from 'geojson';

/** Use supplied cartographic label anchors, never polling-unit coordinates. */
export function geographyLabels(boundaries: FeatureCollection<Geometry>) {
  return boundaries.features.flatMap((feature, index) => {
    const p = feature.properties;
    if (!p || typeof p.name !== 'string' || !p.name.trim() ||
      typeof p.labelLng !== 'number' || typeof p.labelLat !== 'number' ||
      !Number.isFinite(p.labelLng) || !Number.isFinite(p.labelLat)) return [];
    return [{ id: String(feature.id ?? index), name: p.metricText ? `${p.name} · ${typeof p.metricCount === 'number' ? p.metricCount.toLocaleString('en-NG') : '—'}` : p.name,
      coordinates: [p.labelLng, p.labelLat] as [number, number] }];
  });
}
