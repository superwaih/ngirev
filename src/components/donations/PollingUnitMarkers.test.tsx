import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import GeographicMapCanvas from './GeographicMapCanvas';
import DonationVectorFallback from './DonationVectorFallback';
import PollingUnitDetails from './PollingUnitDetails';
import { plottedPollingUnits, pollingUnitDrawing } from './polling-unit-markers';

const mocks = vi.hoisted(() => ({ positions: [] as number[][], containers: [] as HTMLElement[] }));
vi.mock('maplibre-gl', () => ({
  getVersion: () => 'test', setWorkerUrl: vi.fn(), NavigationControl: class {},
  Map: class {
    constructor(options: { container: HTMLElement }) { mocks.containers.push(options.container); }
    addControl() {}
    on(name: string, callback: () => void) { if (name === 'load') queueMicrotask(callback); }
    getStyle() { return { layers: [] }; }
    addSource() {} addLayer() {} setLayoutProperty() {} resize() {} remove() {} flyTo() {} fitBounds() {}
    getSource() { return { setData: vi.fn() }; }
    project() { return { x: 0, y: 0 }; }
  },
  Marker: class {
    element: HTMLElement;
    position: number[] = [];
    constructor({ element }: { element: HTMLElement }) { this.element = element; }
    setLngLat(position: number[]) { this.position = position; mocks.positions.push([...position]); return this; }
    getLngLat() { return this.position; }
    addTo() { mocks.containers.at(-1)!.append(this.element); return this; }
    getElement() { return this.element; }
    remove() { this.element.remove(); }
  },
}));

const item: GeographyItem = { id: '32-09-04-017', name: 'Community Hall Entrance',
  expected: 1, boundaryAvailable: false, coordinates: [7.431281, 9.087519], locationStatus: 'inside' };
const data: GeographyResponse = {
  level: 'pus', selection: { state: 'Register state', lga: 'Register LGA', ward: 'Register ward' },
  items: [item, { ...item, id: 'missing', name: 'Missing coordinates', coordinates: null },
    { ...item, id: 'review', name: 'Needs review', locationStatus: 'outside' },
    { ...item, id: 'invalid', name: 'Invalid coordinates', coordinates: [181, 9] }],
  boundaries: { type: 'FeatureCollection', features: [] }, bbox: [7.4, 9, 7.5, 9.1],
  breadcrumbs: [], totalExpected: 4, source: 'Imported test register',
};
const appearance = () => ({ color: '#16734e', opacity: .5, text: 'Unknown' });
function Harness() {
  const [selected, setSelected] = useState<GeographyItem | null>(null);
  return <GeographicMapCanvas data={data} basemap="none" loading={false} fitRevision={0}
    selected={selected} onSelect={setSelected} onClose={() => setSelected(null)} pinAppearance={appearance}
    renderDetails={(unit, persistent, close) => <PollingUnitDetails item={unit} geography={data}
      query={{ state: 's-real', lga: '32-09', ward: '32-09-04' }} response={null} persistent={persistent} onClose={close} />} />;
}
afterEach(() => { cleanup(); mocks.positions.length = 0; mocks.containers.length = 0; });

describe('donation polling-unit markers', () => {
  it('adds only usable original review coordinates when explicitly opted in, without changing defaults or input bounds', () => {
    const before = JSON.stringify(data);
    expect(plottedPollingUnits(data, true).map(unit => unit.id)).toEqual([item.id, 'review']);
    expect(plottedPollingUnits(data).map(unit => unit.id)).toEqual([item.id]);
    const outside = { ...data, items: [item, { ...item, id: 'distant', coordinates: [12, 14] as [number, number], locationStatus: 'outside' }] };
    const drawing = pollingUnitDrawing(outside, true)!;
    const [x, y] = drawing.project([12, 14]);
    expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(760);
    expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(420);
    expect(JSON.stringify(data)).toBe(before);
  });
  it('never plots missing, invalid or unverified coordinates and keeps exact positions', () => {
    expect(plottedPollingUnits(data)).toEqual([item]);
    const before = JSON.stringify(data);
    const drawing = pollingUnitDrawing(data)!;
    expect(drawing.project(item.coordinates!)).toHaveLength(2);
    expect(JSON.stringify(data)).toBe(before);
    expect(pollingUnitDrawing({ ...data, items: data.items.slice(1), bbox: null })).toBeNull();
  });
  it('renders fallback ballot icons and full visible labels with keyboard, focus and hover access', () => {
    const select = vi.fn(), preview = vi.fn(), end = vi.fn();
    const { container } = render(<DonationVectorFallback data={data} loading={false} selected={null}
      onSelect={select} onPreview={preview} onPreviewEnd={end} pinAppearance={appearance} />);
    const pin = screen.getByRole('button', { name: /Community Hall Entrance · 32-09-04-017/ });
    expect(container.querySelector('text')?.textContent).toContain('32-09-04-017');
    expect(container.querySelectorAll('[role="button"]')).toHaveLength(1);
    expect(pin.querySelectorAll('path')).toHaveLength(3);
    fireEvent.focus(pin); expect(preview).toHaveBeenCalledWith(item);
    fireEvent.mouseEnter(pin); expect(preview).toHaveBeenCalledWith(item);
    fireEvent.mouseLeave(pin); expect(end).toHaveBeenCalled();
    fireEvent.keyDown(pin, { key: ' ' }); expect(select).toHaveBeenCalledWith(item);
    fireEvent.keyDown(pin, { key: 'Enter' }); expect(select).toHaveBeenCalledTimes(2);
    fireEvent.click(pin); expect(select).toHaveBeenCalledTimes(3);
    const drawing = pollingUnitDrawing(data)!;
    expect(pin.getAttribute('transform')).toBe(`translate(${drawing.project(item.coordinates!).join(',')})`);
  });
  it('renders WebGL DOM ballot pins at original coordinates and retains full selected details until closed', async () => {
    render(<Harness />);
    await waitFor(() => expect(mocks.positions).toContainEqual(item.coordinates));
    const pin = screen.getByRole('button', { name: /Community Hall Entrance · 32-09-04-017/ });
    expect(pin.tagName).toBe('BUTTON');
    expect(pin).toHaveTextContent(item.name);
    expect(pin).toHaveTextContent(item.id);
    expect(mocks.positions).toEqual([item.coordinates]);
    fireEvent.focus(pin);
    const preview = screen.getByRole('region', { name: 'Polling unit preview details' });
    expect(preview).toHaveTextContent('7.431281, 9.087519');
    expect(preview).toHaveTextContent('State: s-real · LGA: 32-09 · Ward: 32-09-04');
    expect(preview).toHaveTextContent('Unknown');
    fireEvent.click(pin);
    fireEvent.mouseLeave(pin);
    expect(screen.getByRole('region', { name: 'Selected polling unit details' })).toBeInTheDocument();
    expect(pin).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('region', { name: 'Selected polling unit details' })).not.toBeInTheDocument();
    fireEvent.click(pin);
    fireEvent.keyDown(pin, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Selected polling unit details' })).not.toBeInTheDocument();
  });
  it('keeps a tapped fallback selection open through pointer leave and WebGL startup', async () => {
    render(<Harness />);
    const pin = screen.getByRole('button', { name: /Community Hall Entrance · 32-09-04-017/ });
    expect(pin.tagName.toLowerCase()).toBe('g');
    fireEvent.focus(pin);
    expect(screen.getByRole('region', { name: 'Polling unit preview details' })).toBeInTheDocument();
    fireEvent.click(pin);
    fireEvent.mouseLeave(pin);
    await waitFor(() => expect(mocks.positions).toHaveLength(1));
    expect(screen.getByRole('region', { name: 'Selected polling unit details' })).toHaveTextContent(item.id);
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('region', { name: 'Selected polling unit details' })).not.toBeInTheDocument();
  });
  it('labels every supplied model estimate without treating unknown as zero', () => {
    render(<PollingUnitDetails item={item} geography={data} query={{}} onClose={vi.fn()} persistent={false}
      response={{ geography: data, modelled: true, assumptions: { reportersPerPu: 5, stipend: 5000 },
        scope: { required: 5, registered: 2, fundedEstimate: 1, openSlots: 3, fundingGapEstimate: 4, coverage: 40 },
        coverage: { [item.id]: { required: 5, registered: 2, fundedEstimate: 1, openSlots: 3, fundingGapEstimate: 4, coverage: 40 } } }} />);
    const details = screen.getByRole('region', { name: 'Polling unit preview details' });
    for (const label of ['Required reporter slots (model)', 'Registered reporters', 'Funded reporters (estimate)',
      'Open slots (indicative)', 'Funding gap (estimated reporter slots)', 'Reporter coverage %']) {
      expect(details).toHaveTextContent(label);
    }
    expect(details).toHaveTextContent('40%');
    expect(details).toHaveTextContent('₦20,000 · 4 reporter slots × ₦5,000');
    expect(details).toHaveTextContent('not live staffing or payments');
  });
});
