import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import GeographicMapCanvas from './GeographicMapCanvas';
import DonationVectorFallback from './DonationVectorFallback';

const mapMock = vi.hoisted(() => ({
  events: {} as Record<string, (event: unknown) => void>,
  container: null as HTMLElement | null,
  hit: true,
}));
vi.mock('maplibre-gl', () => ({
  getVersion: () => 'test', setWorkerUrl: vi.fn(), NavigationControl: class {},
  Map: class {
    constructor({ container }: { container: HTMLElement }) { mapMock.container = container; }
    on(name: string, callback: (event: unknown) => void) {
      mapMock.events[name] = callback;
      if (name === 'load') queueMicrotask(() => callback({}));
    }
    getStyle() { return { layers: [] }; }
    addControl() {} addSource() {} addLayer() {} resize() {} remove() {} fitBounds() {} setLayoutProperty() {}
    getSource() { return { setData: vi.fn() }; }
    getCanvas() { return mapMock.container!; }
    queryRenderedFeatures() { return mapMock.hit ? [{ properties: { navId: 'original-code' } }] : []; }
    project() { return { x: 0, y: 0 }; }
  },
  Marker: class {
    constructor(public options: { element: HTMLElement }) {}
    setLngLat() { return this; }
    addTo() { mapMock.container!.append(this.options.element); return this; }
    getElement() { return this.options.element; }
    remove() { this.options.element.remove(); }
  },
}));

const item: GeographyItem = { id: 'original-code', name: 'Imported area', expected: 17, boundaryAvailable: true };
function geography(level: 'states' | 'lgas' | 'wards'): GeographyResponse {
  return { level, items: [item], selection: {}, breadcrumbs: [], source: 'test', totalExpected: 17,
    bbox: [7, 8, 8, 9], boundaries: { type: 'FeatureCollection', features: [{
      type: 'Feature', id: 'boundary', properties: { navId: item.id, name: item.name, labelLng: 7.5, labelLat: 8.5 },
      geometry: { type: 'Polygon', coordinates: [[[7, 8], [8, 8], [8, 9], [7, 8]]] },
    }] } };
}
const appearance = () => ({ color: '#16734e', opacity: .5, text: 'Unknown' });
afterEach(() => { cleanup(); mapMock.events = {}; mapMock.hit = true; vi.useRealTimers(); });

describe('area previews', () => {
  it.each(['states', 'lgas', 'wards'] as const)('previews real SVG polygons and accessible labels, preserving %s drilldown', level => {
    const preview = vi.fn(), end = vi.fn(), select = vi.fn();
    const { container } = render(<DonationVectorFallback data={geography(level)} loading={false} selected={null}
      onSelect={select} onPreview={preview} onPreviewEnd={end} pinAppearance={appearance} />);
    const polygon = container.querySelector('path')!;
    const label = screen.getByRole('button', { name: /Preview details or select to explore/ });
    for (const node of [polygon, label]) {
      fireEvent.mouseEnter(node); expect(preview).toHaveBeenLastCalledWith(item);
      fireEvent.focus(node); expect(preview).toHaveBeenLastCalledWith(item);
      fireEvent.mouseLeave(node); expect(end).toHaveBeenCalled();
      expect(select).not.toHaveBeenCalled();
    }
    fireEvent.keyDown(label, { key: 'Enter' }); expect(select).toHaveBeenLastCalledWith(item);
    fireEvent.click(polygon); expect(select).toHaveBeenCalledTimes(2);
  });
  it.each(['states', 'lgas', 'wards'] as const)('previews WebGL %s polygons and labels; closes on Escape and data changes', async level => {
    const select = vi.fn();
    const props = { data: geography(level), basemap: 'none' as const, loading: false, fitRevision: 0,
      selected: null, onSelect: select, onClose: vi.fn(), pinAppearance: appearance,
      renderDetails: (area: GeographyItem, _persistent: boolean, close: () => void) =>
        <section aria-label="Area preview"><span>{area.id}</span><button onClick={close}>Close preview</button></section> };
    const { rerender } = render(<GeographicMapCanvas {...props} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Preview details or select to explore/ }).tagName).toBe('BUTTON'));
    const label = screen.getByRole('button', { name: /Preview details or select to explore/ });
    fireEvent.focus(label);
    expect(screen.getByRole('region', { name: 'Area preview' })).toHaveTextContent(item.id);
    expect(select).not.toHaveBeenCalled();
    fireEvent.keyDown(label, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Area preview' })).not.toBeInTheDocument();
    act(() => mapMock.events.mousemove({ point: { x: 12, y: 12 } }));
    expect(screen.getByRole('region', { name: 'Area preview' })).toBeInTheDocument();
    vi.useFakeTimers();
    act(() => mapMock.events.mouseout({}));
    act(() => screen.getByRole('button', { name: 'Close preview' }).focus());
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('region', { name: 'Area preview' })).toBeInTheDocument();
    vi.useRealTimers();
    act(() => mapMock.events.click({ point: { x: 12, y: 12 } }));
    expect(select).toHaveBeenCalledWith(item);
    fireEvent.click(label); expect(select).toHaveBeenCalledWith(item);
    fireEvent.mouseEnter(label);
    rerender(<GeographicMapCanvas {...props} data={null} loading />);
    expect(screen.queryByRole('region', { name: 'Area preview' })).not.toBeInTheDocument();
  });
});
