import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import type { Geometry, Position } from 'geojson';

export const usableCoordinates = (item: GeographyItem) => !!item.coordinates &&
  item.coordinates.length === 2 && item.coordinates.every(Number.isFinite) &&
  Math.abs(item.coordinates[0]) <= 180 && Math.abs(item.coordinates[1]) <= 90;
export const plottedPollingUnits = (data: GeographyResponse | null, review = false) =>
  data?.level === 'pus' ? data.items.filter(item => usableCoordinates(item) && (item.locationStatus === 'inside' || review)) : [];

// The tip at (20,44) is the geographic anchor, never the label's centre.
export const ballotLocationPath = 'M20 44C16 36 3 24 3 16a17 17 0 0 1 34 0c0 8-13 20-17 28Z';
export const ballotBoxPath = 'M11 14h18v13H11Z M11 14l4-4h10l4 4 M16 17h8 M18 7l5-3 4 6-5 3';

export function ringsFor(geometry: Geometry | null): Position[][] {
  if (geometry?.type === 'Polygon') return geometry.coordinates;
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates.flat();
  if (geometry?.type === 'GeometryCollection') return geometry.geometries.flatMap(ringsFor);
  return [];
}

/** Same original-coordinate projection and extent rules as the shared IReV fallback. */
export function pollingUnitDrawing(data: GeographyResponse, review = false) {
  const rings = data.boundaries.features.flatMap(feature => ringsFor(feature.geometry));
  let bbox = data.bbox;
  if (!bbox || bbox.length !== 4 || !bbox.every(Number.isFinite) || bbox[2] < bbox[0] || bbox[3] < bbox[1]) {
    const positions = (rings.length ? rings.flat() : plottedPollingUnits(data, review).map(item => item.coordinates!))
      .filter(point => point.length >= 2 && point.slice(0, 2).every(Number.isFinite));
    if (!positions.length) return null;
    bbox = [Infinity, Infinity, -Infinity, -Infinity];
    for (const point of positions) {
      bbox[0] = Math.min(bbox[0], point[0]); bbox[1] = Math.min(bbox[1], point[1]);
      bbox[2] = Math.max(bbox[2], point[0]); bbox[3] = Math.max(bbox[3], point[1]);
    }
  }
  // Opt-in review pins may be outside the imported ward bounds. Keep their
  // original coordinates visible, without changing the default ward extent.
  if (review) {
    bbox = [...bbox];
    for (const item of plottedPollingUnits(data, true)) {
      const [lng, lat] = item.coordinates!;
      bbox[0] = Math.min(bbox[0], lng); bbox[1] = Math.min(bbox[1], lat);
      bbox[2] = Math.max(bbox[2], lng); bbox[3] = Math.max(bbox[3], lat);
    }
  }
  const dx = Math.max(bbox[2] - bbox[0], .00001);
  const dy = Math.max(bbox[3] - bbox[1], .00001);
  const scale = Math.min(712 / dx, 372 / dy);
  const left = (760 - dx * scale) / 2;
  const top = (420 - dy * scale) / 2;
  const project = (point: Position) => [left + (point[0] - bbox[0]) * scale, top + (bbox![3] - point[1]) * scale];
  const path = (geometry: Geometry | null) => ringsFor(geometry).map(ring => {
    if (ring.length < 3 || ring.some(point => point.length < 2 || !point.slice(0, 2).every(Number.isFinite))) return '';
    return ring.map((point, index) => `${index ? 'L' : 'M'}${project(point).join(',')}`).join(' ') + ' Z';
  }).join(' ');
  return { project, path };
}
