import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { DonationsMapResponse, CoverageMapStats } from '@/lib/donations-map-types';
import DonationsCoverageMap from './DonationsCoverageMap';
import PreferredPollingUnit from './PreferredPollingUnit';
import type { GeographyItem } from '@/lib/irev-geography-types';
import type { ReactNode } from 'react';

vi.mock('./GeographicMapCanvas', () => ({
  satelliteAvailable: true, usableCoordinates: (item: { coordinates?: number[] }) => !!item.coordinates,
  default: ({ data, onSelect, selected, renderDetails, onClose }: {
    data: DonationsMapResponse['geography'] | null; onSelect: (item: unknown) => void;
    selected: GeographyItem | null; renderDetails: (item: GeographyItem, persistent: boolean, close: () => void) => ReactNode;
    onClose: () => void;
  }) =>
    <div aria-label="Test geographic canvas">{data?.items.map(item =>
      <button key={item.id} onClick={() => onSelect(item)}>Map {item.name}</button>)}
      {selected && renderDetails(selected, true, onClose)}</div>,
}));
const counts: CoverageMapStats = { required: 5, registered: 1, fundedEstimate: 1, openSlots: 4, fundingGapEstimate: 4, coverage: 20 };
const ids = ['s-abcdefabcdef', '01-01', '01-01-01', '01-01-01-001'];
const names = ['Abia', 'Aba North', 'Eziama', 'School PU'];
function fixture(index: number): DonationsMapResponse {
  return { modelled: true, assumptions: { reportersPerPu: 5, stipend: 5000 }, scope: counts,
    coverage: { [ids[index]]: counts },
    geography: { level: (['states', 'lgas', 'wards', 'pus'] as const)[index],
      selection: { state: 'Abia', lga: 'Aba North', ward: 'Eziama' },
      items: [{ id: ids[index], name: names[index], expected: 1, boundaryAvailable: true }],
      boundaries: { type: 'FeatureCollection', features: [] }, bbox: null, totalExpected: 1, source: 'test',
      breadcrumbs: [] },
  };
}
afterEach(() => { cleanup(); vi.unstubAllGlobals(); sessionStorage.clear(); });
const ok = (data: unknown) => ({ ok: true, json: async () => data });
describe('donation coverage map', () => {
  it.each([0, 1, 2])('opens area details separately from drilldown at level %s and clears on filters/navigation', async index => {
    const fetcher = vi.fn(async (url: string) => {
      const params = new URL(url, 'http://test').searchParams;
      return ok(fixture(params.size ? Math.min(index + 1, 3) : index));
    });
    vi.stubGlobal('fetch', fetcher);
    render(<DonationsCoverageMap />);
    const detailsName = `Selected ${['state', 'lga', 'ward'][index]} details`;
    fireEvent.click(await screen.findByRole('button', { name: `View details for ${names[index]}` }));
    const details = screen.getByRole('region', { name: detailsName });
    expect(details).toHaveTextContent(ids[index]);
    expect(details).toHaveTextContent('Imported polling units');
    expect(details).toHaveTextContent('₦20,000 · 4 reporter slots × ₦5,000');
    expect(details).toHaveTextContent('5 reporters per PU');
    expect(fetcher).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'other' } });
    expect(screen.queryByRole('region', { name: detailsName })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: `View details for ${names[index]}` }));
    fireEvent.click(within(screen.getByRole('region', { name: detailsName })).getByRole('button', { name: /Explore/ }));
    expect(screen.queryByRole('region', { name: detailsName })).not.toBeInTheDocument();
    await screen.findByRole('button', { name: `Map ${names[index + 1]}` });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('keeps unknown area allocations unknown rather than using scope totals', async () => {
    const data = fixture(0);
    data.coverage[ids[0]] = null;
    vi.stubGlobal('fetch', vi.fn(async () => ok(data)));
    render(<DonationsCoverageMap />);
    fireEvent.click(await screen.findByRole('button', { name: 'View details for Abia' }));
    const details = screen.getByRole('region', { name: 'Selected state details' });
    expect(within(details).getAllByText('Unknown')).toHaveLength(7);
    expect(details).not.toHaveTextContent('₦20,000');
    expect(details).toHaveTextContent('Nigeria');
    fireEvent.click(within(details).getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('region', { name: 'Selected state details' })).not.toBeInTheDocument();
  });
  it('drills by exact IDs and carries a real PU choice into signup without claiming registration', async () => {
    const fetcher = vi.fn(async (url: string) => {
      const params = new URL(url, 'http://test').searchParams;
      return ok(fixture(params.has('ward') ? 3 : params.has('lga') ? 2 : params.has('state') ? 1 : 0));
    });
    vi.stubGlobal('fetch', fetcher);
    render(<DonationsCoverageMap />);
    for (const name of names) fireEvent.click(await screen.findByRole('button', { name: `Map ${name}` }));
    expect(fetcher).toHaveBeenCalledWith(`/api/donations-map?state=${ids[0]}&lga=01-01&ward=01-01-01`, expect.anything());
    expect(screen.getByRole('link', { name: /Choose for registration/ })).toHaveAttribute('href', '/signup?role=eyewitness&pu=01-01-01-001');
    expect(screen.getByText(/registration is not yet available/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Support the watch/ })).toHaveAttribute('href', '/donate');
    fireEvent.click(screen.getByRole('button', { name: /Reset Nigeria/ }));
    expect(await screen.findByRole('button', { name: 'Map Abia' })).toBeInTheDocument();
  });
  it('filters only known open slots and retains unknown/missing-coordinate units otherwise', async () => {
    const data = fixture(3);
    data.geography.items.push({ id: 'closed', name: 'Covered PU', expected: 1, boundaryAvailable: false },
      { id: 'unknown', name: 'Unknown PU', expected: 1, boundaryAvailable: false });
    data.coverage.closed = { ...counts, registered: 5, openSlots: 0, coverage: 100 };
    data.coverage.unknown = null;
    vi.stubGlobal('fetch', vi.fn(async () => ok(data)));
    render(<DonationsCoverageMap />);
    await screen.findByRole('button', { name: 'Map Unknown PU' });
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.queryByRole('button', { name: 'Map Unknown PU' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Map Covered PU' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Map School PU' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Colour by'), { target: { value: 'fundingGapEstimate' } });
    expect(screen.getByLabelText('Colour by')).toHaveValue('fundingGapEstimate');
  });
  it('shows retry rather than invented coverage after a failed request', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(ok(fixture(0)));
    vi.stubGlobal('fetch', fetcher);
    render(<DonationsCoverageMap />);
    fireEvent.click(await screen.findByRole('button', { name: 'Retry coverage' }));
    expect(await screen.findByRole('button', { name: 'Map Abia' })).toBeInTheDocument();
  });
  it('keeps missing-coordinate details accessible from the list with unknown allocations and a close control', async () => {
    const data = fixture(3);
    data.coverage[ids[3]] = null;
    vi.stubGlobal('fetch', vi.fn(async () => ok(data)));
    render(<DonationsCoverageMap />);
    const list = screen.getByRole('complementary', { name: 'Complete geographic location list' });
    fireEvent.click(await within(list).findByRole('button', { name: /School PU/ }));
    const details = screen.getByRole('region', { name: 'Selected polling unit details' });
    expect(details).toHaveTextContent('Not available');
    expect(details).toHaveTextContent('pin not displayed');
    expect(details).toHaveTextContent('Unknown');
    expect(within(details).getByRole('button', { name: /Choose for registration/ })).toBeDisabled();
    expect(details).toHaveTextContent('01-01-01-001');
    fireEvent.click(within(details).getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('region', { name: 'Selected polling unit details' })).not.toBeInTheDocument();
  });
  it('validates and displays the selected PU on signup as a preference only', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok(fixture(3))));
    render(<PreferredPollingUnit code={ids[3]} />);
    const section = screen.getByRole('region', { name: 'Preferred polling unit' });
    await waitFor(() => expect(section).toHaveTextContent('School PU'));
    expect(within(section).getByText(/no application has been submitted/)).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem('ng-eyewitness-preferred-pu')!).code).toBe(ids[3]);
  });
});
