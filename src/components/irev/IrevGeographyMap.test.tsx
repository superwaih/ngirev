import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import { presidentialDemo } from '@/data/irevComparisonDemo';
import { metricNames, metricColors, statuses } from '@/lib/irev-map-metrics';
import IrevGeographyMap from './IrevGeographyMap';

// Tests must not depend on or send the workspace's real MapTiler credential.
vi.hoisted(() => { vi.stubEnv('NEXT_PUBLIC_MAPTILER_KEY', 'test-only-not-a-real-key'); });

const engine = vi.hoisted(() => ({
  handlers: {} as Record<string, (event?: unknown) => void>,
  sources: {} as Record<string, { setData: ReturnType<typeof vi.fn> }>,
  fit: vi.fn(), remove: vi.fn(), fly: vi.fn(), resize: vi.fn(),
  fail: false, features: [] as { properties: { navId: string } }[],
  constructorOptions: null as unknown,
  workerUrl: vi.fn(),
  labelElements: [] as HTMLElement[],
  container: null as HTMLElement | null,
  visibility: vi.fn(),
}));
vi.mock('maplibre-gl', () => ({
  getVersion: () => '6.13.0',
  setWorkerUrl: engine.workerUrl,
  Marker: class {
    constructor(public options: { element: HTMLElement }) { engine.labelElements.push(options.element); }
    setLngLat() { return this; }
    addTo() { engine.container?.append(this.options.element); return this; }
    getElement() { return this.options.element; }
    getLngLat() { return { lng: 8, lat: 9 }; }
    remove() { this.options.element.remove(); }
  },
  Map: class {
    constructor(options: unknown) {
      expect(engine.workerUrl).toHaveBeenCalledWith(new URL('/maplibre/6.13.0/maplibre-gl-worker.mjs', window.location.origin).href);
      if (engine.fail) throw Error('WebGL unavailable');
      engine.constructorOptions = options;
      engine.container = (options as { container: HTMLElement }).container;
      queueMicrotask(() => engine.handlers.load?.());
    }
    on(name: string, callback: (event?: unknown) => void) { engine.handlers[name] = callback; }
    addSource(name: string) { engine.sources[name] = { setData: vi.fn() }; }
    getSource(name: string) { return engine.sources[name]; }
    addLayer() {}
    getStyle() { return { layers: [{ id: 'streets', layout: {} }, { id: 'hidden-default', layout: { visibility: 'none' } }] }; }
    setLayoutProperty = engine.visibility;
    addControl() {}
    getCanvas() { return { style: { cursor: '' } }; }
    queryRenderedFeatures() { return engine.features; }
    project() { return { x: 0, y: 0 }; }
    fitBounds = engine.fit;
    flyTo = engine.fly;
    remove = engine.remove;
    resize = engine.resize;
  },
  NavigationControl: class {},
}));

const item = (id: string, name: string, extra: Partial<GeographyItem> = {}): GeographyItem =>
  ({ id, name, expected: 29, boundaryAvailable: true, ...extra });
const response = (level: GeographyResponse['level'], items: GeographyItem[]): GeographyResponse => ({
  level, items, boundaries: { type: 'FeatureCollection', features: [] }, bbox: [7, 8, 9, 10],
  selection: level === 'states' ? {} : { state: 'Lagos', ...(level !== 'lgas' ? { lga: 'Ikeja' } : {}), ...(level === 'pus' ? { ward: 'Ward real' } : {}) },
  breadcrumbs: level === 'states' ? [] : [
    { label: 'Lagos', query: { state: 's-lagos-id' } },
    ...(level !== 'lgas' ? [{ label: 'Ikeja', query: { state: 's-lagos-id', lga: '01-01' } }] : []),
    ...(level === 'pus' ? [{ label: 'Ward real', query: { state: 's-lagos-id', lga: '01-01', ward: '01-01-01' } }] : []),
  ], totalExpected: 842, source: 'Imported source fixture',
});
const initial = response('states', [item('s-lagos-id', 'Lagos'), item('s-capital-id', 'Federal Capital Territory')]);
const lgas = response('lgas', [item('01-01', 'Ikeja')]);
const wards = response('wards', [item('01-01-01', 'Ward real', { boundaryAvailable: false })]);
const pus = response('pus', [
  item('original-inside', 'Inside PU', { coordinates: [8, 9], locationStatus: 'inside', registeredVoters: 317 }),
  item('original-outside', 'Review PU', { coordinates: [9, 10], locationStatus: 'outside' }),
  item('original-missing', 'Missing PU', { coordinates: null, locationStatus: 'missing' }),
  ...Array.from({ length: 24 }, (_, index) => item(`original-${index}`, `Real unit ${index}`, { coordinates: null, locationStatus: 'missing' })),
]);
const ok = (data: GeographyResponse) => ({ ok: true, json: async () => data });
function mockApi() {
  const fetcher = vi.fn(async (url: string) => {
    const params = new URL(url, 'http://fixture.local').searchParams;
    return ok(params.has('ward') ? pus : params.has('lga') ? wards : params.has('state') ? lgas : initial);
  });
  vi.stubGlobal('fetch', fetcher);
  return fetcher;
}
function mount(extra: Partial<React.ComponentProps<typeof IrevGeographyMap>> = {}) {
  const onState = vi.fn();
  const view = render(<IrevGeographyMap records={presidentialDemo().records} demo selectedState="all" onState={onState} {...extra} />);
  return { ...view, onState };
}
const list = () => within(screen.getByRole('complementary', { name: 'Geographic location list' }));
async function exploreLocation(name: string) {
  fireEvent.click(await list().findByRole('button', { name: new RegExp(name) }));
  fireEvent.click(screen.getByRole('button', { name: `Explore ${name}` }));
}
async function drillToPus() {
  await exploreLocation('Lagos');
  await exploreLocation('Ikeja');
  await exploreLocation('Ward real');
  await list().findByRole('button', { name: /Inside PU/ });
}

beforeEach(() => {
  engine.handlers = {}; engine.sources = {}; engine.features = []; engine.fail = false;
  engine.labelElements = [];
  engine.fit.mockClear(); engine.remove.mockClear(); engine.fly.mockClear();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('real geographic MapLibre drilldown', () => {
  it('updates map colours, labels and location counts for every evidence metric', async () => {
    const labelled = { ...initial, boundaries: { type: 'FeatureCollection' as const, features: [{
      type: 'Feature' as const, geometry: { type: 'Polygon' as const, coordinates: [] },
      properties: { navId: 's-lagos-id', name: 'Lagos', labelLng: 3.4, labelLat: 6.5 },
    }] } };
    vi.stubGlobal('fetch', vi.fn(async () => ok(labelled)));
    mount();
    await list().findByRole('button', { name: /Lagos/ });
    await waitFor(() => expect(engine.sources.boundaries).toBeDefined());
    for (const status of statuses) {
      fireEvent.change(screen.getByLabelText('Map metric'), { target: { value: status } });
      const expected = status === 'matched' || status === 'discrepancy' ? 2 : 1;
      expect(list().getByRole('button', { name: /Lagos/ })).toHaveTextContent(`${expected} ${metricNames[status]}`);
      const geojson = engine.sources.boundaries.setData.mock.lastCall?.[0];
      expect(geojson.features[0].properties).toMatchObject({
        metricColor: metricColors[status], metricCount: expected,
      });
      expect(engine.labelElements.at(-1)?.textContent).toBe(`Lagos · ${expected}`);
      expect(screen.getByRole('button', { name: new RegExp(`^${metricNames[status]}:`) })).toHaveAttribute('aria-pressed', 'true');
    }
  });
  it('switches basemaps without replacing the map or losing drill-down overlays', async () => {
    mockApi();
    mount();
    await waitFor(() => expect(engine.visibility).toHaveBeenCalledWith('streets', 'visibility', 'visible'));
    await waitFor(() => expect(engine.fit).toHaveBeenCalled());
    const config = engine.constructorOptions;
    const boundaries = engine.sources.boundaries;
    const fits = engine.fit.mock.calls.length;
    const selector = screen.getByLabelText('Basemap');
    fireEvent.change(selector, { target: { value: 'none' } });
    expect(engine.visibility).toHaveBeenCalledWith('streets', 'visibility', 'none');
    expect(engine.visibility).toHaveBeenLastCalledWith('satellite', 'visibility', 'none');
    expect(screen.getByText(/No basemap · geographic overlays/)).toBeInTheDocument();
    fireEvent.change(selector, { target: { value: 'satellite' } });
    expect(engine.visibility).toHaveBeenLastCalledWith('satellite', 'visibility', 'visible');
    fireEvent.change(selector, { target: { value: 'map' } });
    expect(engine.visibility).toHaveBeenLastCalledWith('satellite', 'visibility', 'none');
    expect(engine.visibility).toHaveBeenCalledWith('hidden-default', 'visibility', 'none');
    expect(engine.constructorOptions).toBe(config);
    expect(engine.sources.boundaries).toBe(boundaries);
    expect(engine.fit).toHaveBeenCalledTimes(fits);
  });
  it('uses only API IDs through every level, breadcrumbs, reset and FCT normalization', async () => {
    const fetcher = mockApi();
    const { onState } = mount();
    await drillToPus();
    expect(fetcher.mock.calls.map(call => call[0])).toEqual([
      '/api/irev-geography', '/api/irev-geography?state=s-lagos-id',
      '/api/irev-geography?state=s-lagos-id&lga=01-01',
      '/api/irev-geography?state=s-lagos-id&lga=01-01&ward=01-01-01',
    ]);
    expect(onState).toHaveBeenCalledWith('Lagos');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Geographic map breadcrumbs' })).getByRole('button', { name: 'Ikeja' }));
    await list().findByRole('button', { name: /Ward real/ });
    fireEvent.click(screen.getByRole('button', { name: 'Reset Nigeria' }));
    await list().findByRole('button', { name: /Federal Capital Territory/ });
    expect(onState).toHaveBeenCalledWith('all');
    fireEvent.change(screen.getByRole('combobox', { name: 'Navigate to state' }), { target: { value: 's-capital-id' } });
    await list().findByRole('button', { name: /Ikeja/ });
    expect(onState).toHaveBeenCalledWith('FCT');
  });

  it('plots only inside pins by default, review pins opt-in, with honest original PU details', async () => {
    mockApi(); mount();
    await drillToPus();
    const pins = () => engine.container!.querySelectorAll('[data-pu-id]');
    await waitFor(() => expect(pins()).toHaveLength(1));
    expect(pins()[0]).toHaveAttribute('data-pu-id', 'original-inside');
    expect(pins()[0].querySelectorAll('path')).toHaveLength(3);
    expect(pins()[0]).toHaveTextContent('Inside PUoriginal-inside');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show coordinates needing location review' }));
    await waitFor(() => expect(pins()).toHaveLength(2));
    fireEvent.click(list().getByRole('button', { name: /Inside PU/ }));
    const detail = within(screen.getByRole('article', { name: 'Inside PU comparison evidence' }));
    expect(detail.getByText('original-inside')).toBeInTheDocument();
    expect(detail.getByText(/8, 9 \(longitude, latitude\)/)).toBeInTheDocument();
    expect(detail.getByText(/317 · register only, NOT election votes/)).toBeInTheDocument();
    expect(detail.getByText('No EC8A comparison linked for this real PU.')).toBeInTheDocument();
    fireEvent.click(list().getByRole('button', { name: /Missing PU/ }));
    expect(screen.getByRole('article', { name: 'Missing PU comparison evidence' })).toHaveTextContent('Source coordinatesNot available');
    expect(screen.queryByText(/DEMO \/ synthetic sample only/)).not.toBeInTheDocument();
  });

  it('includes all PUs via pagination and keyboard-accessible search, even missing coordinates', async () => {
    mockApi(); mount(); await drillToPus();
    expect(list().getAllByRole('button').filter(button => button.className.includes('row'))).toHaveLength(20);
    fireEvent.click(list().getByRole('button', { name: 'Next' }));
    expect(list().getByText('Page 2 / 2')).toBeInTheDocument();
    expect(list().getByRole('button', { name: /Real unit 23/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search all polling units' }), { target: { value: 'original-23' } });
    expect(list().getByText('Page 1 / 1')).toBeInTheDocument();
    const row = list().getByRole('button', { name: /Real unit 23/ });
    act(() => row.focus()); expect(row).toHaveFocus();
    fireEvent.click(row);
    expect(screen.getByRole('article', { name: 'Real unit 23 comparison evidence' })).toHaveTextContent('original-23');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'does not exist' } });
    expect(list().getByText(/No locations match/)).toBeInTheDocument();
  });

  it('handles map area clicks, fit, source attribution and tile errors without provider switching', async () => {
    mockApi(); mount();
    await list().findByRole('button', { name: /Lagos/ });
    await waitFor(() => expect(engine.handlers.click).toBeDefined());
    engine.features = [{ properties: { navId: 's-lagos-id' } }];
    act(() => engine.handlers.click({ point: {} }));
    expect(screen.getByRole('article', { name: 'Lagos comparison evidence' })).toHaveTextContent('Selected location');
    expect(list().queryByRole('button', { name: /Ikeja/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Explore Lagos' }));
    await list().findByRole('button', { name: /Ikeja/ });
    fireEvent.click(screen.getByRole('button', { name: 'Fit boundaries' }));
    expect(engine.fit).toHaveBeenCalledWith([[7, 8], [9, 10]], expect.objectContaining({ duration: 0 }));
    expect(screen.getByText('MapTiler basemap · OpenStreetMap contributors')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Boundary source & licence' })).toHaveAttribute('href', '/irev-geography/BOUNDARIES-LICENSE.md');
    const config = engine.constructorOptions;
    act(() => engine.handlers.error(new Error('a sensitive URL must not be rendered')));
    expect(screen.getByRole('alert')).toHaveTextContent('No provider was switched');
    expect(screen.getByRole('alert')).not.toHaveTextContent('sensitive URL');
    expect(engine.constructorOptions).toBe(config);
    expect(list().getByRole('button', { name: /Ikeja/ })).toBeEnabled();
  });

  it('keeps sample evidence denominators separate and never assigns synthetic ward records', async () => {
    mockApi(); mount();
    await exploreLocation('Lagos');
    await list().findByRole('button', { name: /Ikeja/ });
    fireEvent.change(screen.getByRole('combobox', { name: 'Map metric' }), { target: { value: 'discrepancy' } });
    expect(screen.getByText(/DEMO \/ synthetic sample only/).parentElement).toHaveTextContent('8 loaded evidence records');
    expect(screen.getByText(/DEMO \/ synthetic sample only/).parentElement).toHaveTextContent('842 imported PUs expected');
    await exploreLocation('Ikeja');
    await list().findByRole('button', { name: /Ward real/ });
    await exploreLocation('Ward real');
    await list().findByRole('button', { name: /Inside PU/ });
    expect(screen.queryByText(/DEMO \/ synthetic sample only/)).not.toBeInTheDocument();
  });

  it('retries API failures, preserves full navigation when WebGL fails and cleans up maps', async () => {
    const fetcher = mockApi();
    fetcher.mockRejectedValueOnce(new Error('request failed'));
    engine.fail = true;
    const { unmount } = mount();
    await screen.findByText(/Interactive map could not start/);
    expect(screen.getByText(/Geographic register could not load/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry geography' }));
    await exploreLocation('Lagos');
    await list().findByRole('button', { name: /Ikeja/ });
    engine.fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry map' }));
    await waitFor(() => expect(engine.sources.boundaries).toBeDefined());
    unmount(); expect(engine.remove).toHaveBeenCalledTimes(1);
  });

  it('ignores stale API responses after changing geographic selection', async () => {
    let resolveOld: ((value: ReturnType<typeof ok>) => void) | undefined;
    const fetcher = vi.fn().mockResolvedValueOnce(ok(initial))
      .mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }))
      .mockResolvedValue(ok(initial));
    vi.stubGlobal('fetch', fetcher);
    mount();
    await exploreLocation('Lagos');
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: 'Reset Nigeria' }));
    await list().findByRole('button', { name: /Federal Capital Territory/ });
    await act(async () => resolveOld?.(ok(lgas)));
    expect(list().getByRole('button', { name: /Lagos/ })).toBeInTheDocument();
    expect(list().queryByRole('button', { name: /Ikeja/ })).not.toBeInTheDocument();
  });

  it('follows external state filters by catalog ID, and resets independently of sample coverage', async () => {
    const fetcher = mockApi();
    const onState = vi.fn();
    const view = mount({ selectedState: 'FCT', onState });
    await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/irev-geography?state=s-capital-id', expect.any(Object)));
    view.rerender(<IrevGeographyMap records={[]} demo={false} selectedState="Lagos" onState={onState} />);
    await waitFor(() => expect(fetcher).toHaveBeenCalledWith('/api/irev-geography?state=s-lagos-id', expect.any(Object)));
    view.rerender(<IrevGeographyMap records={[]} demo={false} selectedState="all" onState={onState} />);
    await list().findByRole('button', { name: /Federal Capital Territory/ });
    expect(onState).not.toHaveBeenCalled();
  });

  it.each([initial, lgas, wards, pus])('supports hover/keyboard preview and persistent click details at $level, including boundary-less locations', async geography => {
    vi.stubGlobal('fetch', vi.fn(async () => ok(geography)));
    mount();
    const location = geography.items[0];
    const row = await list().findByRole('button', { name: new RegExp(location.name) });
    fireEvent.mouseEnter(row);
    expect(screen.getByRole('article', { name: `${location.name} comparison evidence` })).toHaveTextContent('Hover / keyboard preview');
    fireEvent.focus(row);
    expect(screen.getByRole('article', { name: `${location.name} comparison evidence` })).toHaveTextContent(location.id);
    fireEvent.click(row);
    expect(screen.getByRole('article', { name: `${location.name} comparison evidence` })).toHaveTextContent('Selected location');
    if (geography.level === 'wards' || geography.level === 'pus') {
      expect(screen.queryByRole('table', { name: 'Source-specific party votes' })).not.toBeInTheDocument();
    }
    fireEvent.keyDown(row, { key: 'Escape' });
    expect(screen.queryByRole('article', { name: `${location.name} comparison evidence` })).not.toBeInTheDocument();
  });

  it('keeps SVG ballot pins and reviewed source positions usable when WebGL fails', async () => {
    engine.fail = true;
    vi.stubGlobal('fetch', vi.fn(async () => ok(pus)));
    mount();
    const pin = await screen.findByRole('button', { name: 'Inside PU · original-inside · View polling unit details' });
    expect(pin.querySelectorAll('path')).toHaveLength(3);
    expect(pin).toHaveTextContent('original-inside');
    expect(screen.queryByRole('button', { name: 'Review PU · original-outside · View polling unit details' })).not.toBeInTheDocument();
    fireEvent.focus(pin);
    expect(screen.getByRole('article', { name: 'Inside PU comparison evidence' })).toHaveTextContent('Hover / keyboard preview');
    fireEvent.keyDown(pin, { key: 'Enter' });
    expect(screen.getByRole('article', { name: 'Inside PU comparison evidence' })).toHaveTextContent('Selected location');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Show coordinates needing location review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review PU · original-outside · View polling unit details' }));
    expect(screen.getByRole('article', { name: 'Review PU comparison evidence' })).toHaveTextContent('9, 10 (longitude, latitude)');
    expect(screen.getByRole('article', { name: 'Review PU comparison evidence' })).toHaveTextContent('outside');
  });

  it('renders only authoritative deduplicated linked records in a real PU card', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok(pus)));
    const base = presidentialDemo().records.find(record => record.irev && record.eyewitness)!;
    const older = { ...base, id: 'old', puCode: 'original-inside', state: 'Lagos', lga: 'Ikeja', ward: 'Ward real',
      checkedAt: '2023-02-26T08:00:00Z', irev: { ...base.irev!, votes: { APC: 113 } } };
    const newer = { ...older, id: 'new', checkedAt: '2023-02-26T09:00:00Z', irev: { ...older.irev, votes: { APC: 117 } } };
    mount({ demo: false, records: [older, newer, { ...newer, id: 'unlinked', puCode: 'not-in-register' }] });
    fireEvent.click(await list().findByRole('button', { name: /Inside PU/ }));
    const table = within(screen.getByRole('table', { name: 'Source-specific party votes' }));
    expect(within(table.getByRole('row', { name: /APC/ })).getAllByRole('cell')[1]).toHaveTextContent('117');
    expect(table.queryByText('230')).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Inside PU comparison evidence' })).toHaveTextContent('1 linked polling units');
  });
});
