import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { GeographyItem, GeographyQuery, GeographyResponse } from '@/lib/irev-geography-types';
import type { ElectionMapArea, ElectionMapResponse, MapElection } from '@/lib/election-map-types';
import ElectionMapSection from './ElectionMapSection';
import { useElectionMap } from './use-election-map';
import { metricText, metricView, safeSheetUrl } from './election-map-metrics';

vi.mock('../donations/GeographicMapCanvas', () => ({
  satelliteAvailable: false,
  usableCoordinates: (item: GeographyItem) => !!item.coordinates,
  default: ({ data, selected, renderDetails, onClose }: {
    data: GeographyResponse | null; selected: GeographyItem | null;
    renderDetails: (item: GeographyItem, persistent: boolean, close: () => void) => ReactNode; onClose: () => void;
  }) => <div data-testid="map" data-level={data?.level ?? 'loading'}>
    {selected && renderDetails(selected, true, onClose)}
  </div>,
}));

const area = (overrides: Partial<ElectionMapArea> = {}): ElectionMapArea => ({
  expected: 7, reported: 2, votes: { APC: 31, PDP: 24 }, validVotes: 55, leader: 'APC', tied: false,
  accredited: 63, accreditedPus: 2, turnout: 21, turnoutAccredited: 63, turnoutRegistered: 300,
  turnoutPus: 2, sheets: 3, sheetUrl: 'https://evidence.example/ec8a.jpg',
  demographics: { registered: 920, female: null, male: null, pwd: null, youth: null, middle: null, older: null, source: 'Published register snapshot' },
  incidents: { count: 4, categories: { 'BVAS issues': 2 }, simulated: true, note: 'Deterministic simulated categories' },
  ...overrides,
});
function fixture(election: MapElection = 'ekiti-2026', query: GeographyQuery = {}): ElectionMapResponse {
  const level = query.ward ? 'pus' : query.lga ? 'wards' : query.state ? 'lgas' : 'states';
  const item: GeographyItem = {
    id: level === 'states' ? 'ekiti-hash' : level === 'lgas' ? '13-01' : level === 'wards' ? '13-01-01' : '13-01-01-001',
    name: level === 'states' ? 'EKITI' : level === 'lgas' ? 'ADO EKITI' : level === 'wards' ? 'WARD ONE' : 'SCHOOL GATE',
    expected: 7, boundaryAvailable: false, coordinates: null,
  };
  const stats = election === 'osun-2026' ? area({ incidents: { count: null, categories: {}, simulated: false, note: 'No Osun incident source' } }) : area();
  return {
    election, label: election, query, scope: stats, areas: { [item.id]: stats },
    geography: { level, selection: query, items: [item], boundaries: { type: 'FeatureCollection', features: [] },
      bbox: null, totalExpected: 7, source: 'Imported geography register',
      breadcrumbs: [{ label: 'Nigeria', query: {} }, ...(query.state ? [{ label: 'EKITI', query: { state: query.state } }] : [])] },
    sources: { results: 'Readable ERAD snapshot', resultsAvailable: true, sheets: 'Linked sheet index', sheetsAvailable: true,
      demographics: 'Published demographics source', incidents: 'Simulation; not verified reports', turnout: 'Matched same-source readable pairs' },
    fetchedAt: '2026-07-18T10:31:42Z',
  };
}
const apiResponse = (data: ElectionMapResponse) => ({ ok: true, json: async () => data }) as Response;

beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('election map evidence', () => {
  it('never converts unavailable sources or null demographics into zero, and treats ties separately', () => {
    const data = fixture();
    data.sources.resultsAvailable = false;
    data.sources.sheetsAvailable = false;
    for (const layer of ['results', 'irev', 'turnout'] as const) expect(metricView(area(), layer, data.sources, 920).color).toBe('#89948e');
    expect(metricText(area({ tied: true, leader: null }), 'results', fixture().sources)).toContain('Tied');
    expect(metricText(area({ reported: 0 }), 'results', fixture().sources)).toBe('No readable results');
    expect(safeSheetUrl('javascript:alert(1)')).toBeNull();
    expect(safeSheetUrl('http://evidence.example/sheet')).toBeNull();
  });

  it('drills via list and dropdown without boundaries or coordinates; resets only this election', async () => {
    vi.mocked(fetch).mockImplementation(async input => {
      const params = new URL(String(input), 'https://local.example').searchParams;
      const query: GeographyQuery = {};
      for (const key of ['state', 'lga', 'ward'] as const) if (params.has(key)) query[key] = params.get(key)!;
      return apiResponse(fixture('ekiti-2026', query));
    });
    render(<ElectionMapSection election="ekiti-2026" />);
    await screen.findByRole('button', { name: 'Explore EKITI' });
    expect(screen.queryByRole('button', { name: 'Nigeria' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View details for EKITI' }));
    expect(screen.getByRole('heading', { name: 'Governorship: EKITI' })).toBeInTheDocument();
    // Details is separate from geographic navigation (touch accessible).
    expect(fetch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'Explore EKITI' })[0]);
    await screen.findByRole('button', { name: 'Explore ADO EKITI' });
    fireEvent.change(screen.getByLabelText('Navigate to a location'), { target: { value: '13-01' } });
    await screen.findByRole('button', { name: 'Explore WARD ONE' });
    fireEvent.click(screen.getByRole('button', { name: 'Explore WARD ONE' }));
    await screen.findByRole('button', { name: 'View details for SCHOOL GATE' });
    fireEvent.click(screen.getByRole('button', { name: 'View details for SCHOOL GATE' }));
    expect(screen.getByRole('link', { name: 'Open original HTTPS result sheet' })).toHaveAttribute('href', 'https://evidence.example/ec8a.jpg');
    expect(screen.getByText('Coordinates missing · list navigation only.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Ekiti 2026' }));
    await screen.findByRole('button', { name: 'Explore EKITI' });
    expect(String(vi.mocked(fetch).mock.calls.at(-1)?.[0])).toBe('/api/election-map?election=ekiti-2026');
  });

  it('searches original IDs and keeps simulation and partial-proxy warnings visible', async () => {
    vi.mocked(fetch).mockResolvedValue(apiResponse(fixture()));
    render(<ElectionMapSection election="ekiti-2026" />);
    await screen.findByRole('button', { name: 'Explore EKITI' });
    fireEvent.change(screen.getByLabelText('Evidence layer'), { target: { value: 'incidents' } });
    expect(screen.getByText('SIMULATED INCIDENTS — not verified eyewitness reports.')).toBeVisible();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ekiti-hash' } });
    expect(screen.getByRole('button', { name: 'Explore EKITI' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'missing' } });
    expect(screen.getByText('No matching locations')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    fireEvent.change(screen.getByLabelText('Evidence layer'), { target: { value: 'turnout' } });
    expect(screen.getByText(/Accreditation-based proxy · partial coverage/)).toBeVisible();
    expect(screen.getByText('Matched accredited / registered: 63 / 300')).toBeVisible();
    expect(screen.getByText('Matched readable PUs: 2 / 7')).toBeVisible();
    for (const source of Object.values(fixture().sources).filter(value => typeof value === 'string')) {
      expect(screen.getAllByText((text) => text.includes(String(source))).length).toBeGreaterThan(0);
    }
  });

  it('shows unavailable Osun incidents and source-disabled evidence with honest retry', async () => {
    const data = fixture('osun-2026');
    data.sources.resultsAvailable = false; data.sources.sheetsAvailable = false;
    vi.mocked(fetch).mockResolvedValueOnce(apiResponse(data)).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(apiResponse(data));
    render(<ElectionMapSection election="osun-2026" />);
    await screen.findByRole('button', { name: 'Explore EKITI' });
    fireEvent.change(screen.getByLabelText('Evidence layer'), { target: { value: 'incidents' } });
    expect(screen.getByText('Osun incident evidence unavailable.')).toBeVisible();
    expect(screen.getByText('Unavailable · not zero incidents')).toBeVisible();
    expect(screen.getByText('Sheet coverage unknown · source unavailable')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Refresh evidence' }));
    await screen.findByRole('alert');
    expect(screen.queryByRole('button', { name: 'Explore EKITI' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry evidence' }));
    await screen.findByRole('button', { name: 'Explore EKITI' });
  });
});

describe('election map request lifecycle', () => {
  it('aborts obsolete requests and ignores late responses even if the transport ignores abort', async () => {
    let resolveOld!: (response: Response) => void;
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }))
      .mockResolvedValueOnce(apiResponse(fixture('ekiti-2026', { state: 'ekiti-hash' })));
    const { result, rerender } = renderHook(({ query }) => useElectionMap('ekiti-2026', query), { initialProps: { query: {} as GeographyQuery } });
    const signal = vi.mocked(fetch).mock.calls[0][1]?.signal;
    rerender({ query: { state: 'ekiti-hash' } });
    expect(result.current.data).toBeNull();
    expect(signal?.aborted).toBe(true);
    await waitFor(() => expect(result.current.phase).toBe('ready'));
    await act(async () => resolveOld(apiResponse(fixture())));
    expect(result.current.data?.query.state).toBe('ekiti-hash');
  });

  it('polls at 60 seconds and cleans up on unmount', async () => {
    vi.useFakeTimers();
    vi.mocked(fetch).mockResolvedValue(apiResponse(fixture()));
    const { unmount } = renderHook(() => useElectionMap('ekiti-2026', {}));
    await act(async () => {});
    expect(fetch).toHaveBeenCalledTimes(1);
    await act(async () => { vi.advanceTimersByTime(60_000); });
    expect(fetch).toHaveBeenCalledTimes(2);
    unmount();
    await act(async () => { vi.advanceTimersByTime(60_000); });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
