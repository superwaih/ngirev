import { describe, expect, it } from 'vitest';
import { geographyLabels } from './geography-labels';
import type { FeatureCollection } from 'geojson';

describe('geographic name labels', () => {
  it.each(['Lagos', 'Ikeja', 'Ward One'])('uses the supplied label anchor for %s', name => {
    const data: FeatureCollection = { type: 'FeatureCollection', features: [{
      type: 'Feature', id: 'area-id', geometry: { type: 'Polygon', coordinates: [] },
      properties: { name, labelLng: 3.2, labelLat: 6.6 },
    }] };
    expect(geographyLabels(data)).toEqual([{ id: 'area-id', name, coordinates: [3.2, 6.6] }]);
  });
  it('does not invent label positions when anchors are missing', () => {
    expect(geographyLabels({ type: 'FeatureCollection', features: [{
      type: 'Feature', geometry: { type: 'Polygon', coordinates: [] }, properties: { name: 'No anchor' },
    }] })).toEqual([]);
  });
});
