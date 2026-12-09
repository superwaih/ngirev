import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import IrevComparisonPage, { safePublicUrl } from './IrevComparisonPage';
import { presidentialDemo } from '@/data/irevComparisonDemo';
import { unconnectedComparison, type ComparisonRecord, type PublicSheet } from '@/lib/irev-comparison';

vi.mock('@/components/Navbar', () => ({ default: () => <nav aria-label="Public navigation" /> }));
vi.mock('@/components/irev/IrevGeographyMap', () => ({ default: () => <section aria-label="Nigeria evidence map">Geographic drilldown tested separately</section> }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.PropsWithChildren<{ href: string }>) =>
    <a href={href} {...props}>{children}</a>,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Separate synthetic live-response fixtures exercise the public contract.
function fixtureSheet(votes: PublicSheet['votes'], publicSheetUrl: string | null): PublicSheet {
  return {
    votes, registered: 71, accredited: 38, validVotes: 29, rejected: 2,
    totalVotesCast: 31, publicSheetUrl,
    retrievedAt: '2026-01-02T12:00:00Z', provenance: 'TEST FIXTURE ONLY',
  };
}

function populatedResponse() {
  const records: ComparisonRecord[] = [
    {
      id: 'test-north', puCode: 'TEST/01', puName: '=Fixture North',
      state: 'Test State', lga: 'Fixture North LGA', ward: 'Fixture Ward A',
      checkedAt: '2026-01-02T13:00:00Z',
      irev: fixtureSheet({ TST: 21, AUX: null }, 'https://example.org/test-north-irev.pdf'),
      eyewitness: fixtureSheet({ TST: 26, AUX: 3 }, 'https://example.org/test-north-eyewitness.pdf'),
    },
    {
      id: 'test-south', puCode: 'TEST/02', puName: 'Fixture South',
      state: 'Test State', lga: 'Fixture South LGA', ward: 'Fixture Ward B',
      checkedAt: '2026-01-02T13:00:00Z',
      irev: fixtureSheet({ TST: 9, AUX: 3 }, 'https://example.org/test-south-irev.pdf'),
      eyewitness: fixtureSheet({ TST: 9, AUX: 3 }, 'https://example.org/test-south-eyewitness.pdf'),
    },
    {
      id: 'test-unchecked', puCode: 'TEST/03', puName: 'Fixture Unchecked',
      state: 'Test State', lga: 'Fixture North LGA', ward: 'Fixture Ward C',
      checkedAt: null,
      irev: fixtureSheet({ TST: 12 }, null),
      eyewitness: fixtureSheet({ TST: 8 }, null),
    },
    {
      id: 'test-missing', puCode: 'TEST/04', puName: 'Fixture Missing',
      state: 'Test State', lga: 'Fixture South LGA', ward: 'Fixture Ward D',
      checkedAt: '2026-01-02T13:00:00Z',
      irev: fixtureSheet({ TST: 7 }, null), eyewitness: null,
    },
  ];
  return { ...unconnectedComparison(), records };
}

async function renderPopulated() {
  const response = populatedResponse();
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => response });
  vi.stubGlobal('fetch', request);
  render(<IrevComparisonPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
  await screen.findByRole('button', { name: /Fixture North.*Discrepancy/ });
  return { response, request };
}

const detailPanel = () => within(screen.getByRole('complementary', { name: 'Selected polling-unit comparison' }));
const pollingUnits = () => screen.queryAllByRole('button', { pressed: false })
  .concat(screen.queryAllByRole('button', { pressed: true })).filter(button => button.getAttribute('class')?.includes('rowButton'));

describe('populated public comparison interactions (test fixtures only)', () => {
  it('searches by code, polling-unit name, ward and LGA, with an actionable no-match state', async () => {
    await renderPopulated();
    const search = screen.getByRole('searchbox');
    expect(search).toBeEnabled();
    fireEvent.change(search, { target: { value: 'test/02' } });
    expect(pollingUnits()).toHaveLength(1);
    expect(detailPanel().getByRole('heading', { name: 'Fixture South' })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'fixture unchecked' } });
    expect(pollingUnits()).toHaveLength(1);
    expect(detailPanel().getByRole('heading', { name: 'Fixture Unchecked' })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'Fixture Ward B' } });
    expect(screen.getByRole('button', { name: /Fixture South.*Matched/ })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'fixture north lga' } });
    expect(pollingUnits()).toHaveLength(2);
    fireEvent.change(search, { target: { value: 'no fixture has this text' } });
    expect(screen.getByText('No records match these filters')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(search).toHaveValue('');
    expect(pollingUnits()).toHaveLength(4);
  });

  it('combines LGA/status filters and updates independent re-collations to the filtered scope', async () => {
    await renderPopulated();
    const lga = screen.getByRole('combobox', { name: 'LGA' });
    const status = screen.getByRole('combobox', { name: 'Comparison status' });
    fireEvent.change(lga, { target: { value: 'Fixture North LGA' } });
    expect(pollingUnits()).toHaveLength(2);
    fireEvent.change(status, { target: { value: 'discrepancy' } });
    expect(pollingUnits()).toHaveLength(1);
    const irev = within(screen.getByRole('region', { name: 'IReV re-collation' }));
    const eyewitness = within(screen.getByRole('region', { name: 'Eyewitness re-collation' }));
    expect(irev.getByText('21')).toBeInTheDocument();
    expect(eyewitness.getByText('26')).toBeInTheDocument();
    expect(irev.getByText('Unavailable')).toBeInTheDocument();
    expect(irev.getByText(/0 of 1 sheets readable.*partial total/)).toBeInTheDocument();
    fireEvent.change(status, { target: { value: 'matched' } });
    expect(screen.getByText('No records match these filters')).toBeInTheDocument();
    fireEvent.change(lga, { target: { value: 'Fixture South LGA' } });
    expect(pollingUnits()).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Fixture South.*Matched/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('selects a PU, displays signed differences and never turns unavailable or unchecked fields into zero', async () => {
    await renderPopulated();
    const tst = within(detailPanel().getByRole('row', { name: 'TST 21 26 +5' }));
    expect(tst.getByText('+5')).toBeInTheDocument();
    expect(detailPanel().getByRole('row', { name: 'AUX Unavailable 3 Unavailable' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Fixture South.*Matched/ }));
    expect(detailPanel().getByRole('row', { name: 'TST 9 9 0' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Fixture South.*Matched/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Fixture Unchecked.*Not checked/ }));
    expect(detailPanel().getByRole('row', { name: 'TST 12 8 Unavailable' })).toBeInTheDocument();
    expect(detailPanel().queryByText('-4')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Fixture Missing.*Eyewitness missing/ }));
    expect(detailPanel().getByRole('row', { name: 'TST 7 Unavailable Unavailable' })).toBeInTheDocument();
    expect(detailPanel().getByRole('heading', { name: 'Fixture Missing' })).toBeInTheDocument();
  });

  it('exports only filtered public rows with real source values, unavailable markers and formula protection', async () => {
    await renderPopulated();
    const createObjectURL = vi.fn().mockReturnValue('blob:test-export');
    const revokeObjectURL = vi.fn();
    const NativeURL = URL;
    vi.stubGlobal('URL', class extends NativeURL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.change(screen.getByRole('combobox', { name: 'LGA' }), { target: { value: 'Fixture North LGA' } });
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeEnabled();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    const anchor = click.mock.instances[0] as HTMLAnchorElement;
    expect(anchor.download).toBe('osun-2026-public-irev-comparison.csv');
    expect(anchor.href).toBe('blob:test-export');
    await vi.runOnlyPendingTimersAsync();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-export');
    vi.useRealTimers();
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blob);
    });
    expect(text).toContain('"\'=Fixture North"');
    expect(text).toContain('"TEST/03"');
    expect(text).not.toContain('"TEST/02"');
    expect(text).not.toContain('"TEST/04"');
    expect(text).toContain('"TST: eyewitness minus IReV"');
    expect(text).toContain('"Unavailable"');
    const uncheckedRow = text.split('\r\n').find(row => row.includes('"TEST/03"'));
    expect(uncheckedRow).toContain('"12","8","Unavailable"');
    expect(text).not.toContain('reporter');
  });

  it('loads sheets only after opt-in and resets preview when another PU is selected', async () => {
    const { request } = await renderPopulated();
    expect(screen.queryByTitle('INEC IReV public EC8A document')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Eyewitness public EC8A document')).not.toBeInTheDocument();
    const irev = within(screen.getByRole('region', { name: 'INEC IReV EC8A sheet' }));
    expect(irev.getByRole('link', { name: 'Open public sheet' })).toHaveAttribute('href', 'https://example.org/test-north-irev.pdf');
    fireEvent.click(irev.getByRole('button', { name: 'Load sheet preview' }));
    const frame = screen.getByTitle('INEC IReV public EC8A document');
    expect(frame).toHaveAttribute('src', 'https://example.org/test-north-irev.pdf');
    expect(frame).toHaveAttribute('sandbox', '');
    expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.queryByTitle('Eyewitness public EC8A document')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Fixture South.*Matched/ }));
    expect(screen.queryByTitle('INEC IReV public EC8A document')).not.toBeInTheDocument();
    const southIrev = within(screen.getByRole('region', { name: 'INEC IReV EC8A sheet' }));
    expect(southIrev.getByRole('link', { name: 'Open public sheet' })).toHaveAttribute('href', 'https://example.org/test-south-irev.pdf');
    fireEvent.click(southIrev.getByRole('button', { name: 'Load sheet preview' }));
    expect(screen.getByTitle('INEC IReV public EC8A document')).toHaveAttribute('src', 'https://example.org/test-south-irev.pdf');
    fireEvent.click(southIrev.getByRole('button', { name: 'Hide sheet preview' }));
    expect(screen.queryByTitle('INEC IReV public EC8A document')).not.toBeInTheDocument();
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(southIrev.getByRole('button', { name: 'Load sheet preview' }));
    const updated = populatedResponse();
    updated.records[1].irev!.publicSheetUrl = 'https://example.org/test-south-irev-revised.pdf';
    request.mockResolvedValueOnce({ ok: true, json: async () => updated });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(within(screen.getByRole('region', { name: 'INEC IReV EC8A sheet' }))
      .getByRole('link', { name: 'Open public sheet' }).getAttribute('href'))
      .toBe('https://example.org/test-south-irev-revised.pdf'));
    expect(screen.queryByTitle('INEC IReV public EC8A document')).not.toBeInTheDocument();
    const refreshedIrev = within(screen.getByRole('region', { name: 'INEC IReV EC8A sheet' }));
    fireEvent.click(refreshedIrev.getByRole('button', { name: 'Load sheet preview' }));
    expect(screen.getByTitle('INEC IReV public EC8A document')).toHaveAttribute('src', 'https://example.org/test-south-irev-revised.pdf');
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe('public comparison availability', () => {
  it('shows loading placeholders without numbers or export support', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<IrevComparisonPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
    expect(screen.getByText('Checking public source availability')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading public comparison records')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
    expect(screen.getByRole('searchbox')).toBeDisabled();
  });

  it('discloses unconnected sources, disables unsupported controls, and refreshes only the public endpoint', async () => {
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => unconnectedComparison() });
    vi.stubGlobal('fetch', request);
    render(<IrevComparisonPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
    await screen.findByText('Waiting for public evidence');
    expect(screen.getAllByText('Totals unavailable')).toHaveLength(2);
    expect(screen.getByText('Both source contracts are not connected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'LGA' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Comparison status' })).toBeDisabled();
    expect(screen.getAllByRole('button', { name: 'Sheet unavailable' })).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Election results' })).toHaveAttribute('href', '/results');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    for (const [url, options] of request.mock.calls) {
      expect(url).toBe('/api/irev-comparison');
      expect(options).toMatchObject({ credentials: 'include', cache: 'no-store' });
    }
  });

  it('offers retry on failure without treating the failure as a zero result', async () => {
    const request = vi.fn().mockRejectedValueOnce(new Error('network failure'))
      .mockResolvedValue({ ok: true, json: async () => unconnectedComparison() });
    vi.stubGlobal('fetch', request);
    render(<IrevComparisonPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
    await screen.findByRole('alert');
    expect(screen.getByText('Unable to load the workspace')).toBeInTheDocument();
    expect(screen.getAllByText('Totals unavailable')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Retry public request' }));
    await screen.findByText('Waiting for public evidence');
    expect(request).toHaveBeenCalledTimes(2);
  });
});

describe('presidential demo workspace', () => {
  it('counts discrepant PUs once and reveals all election discrepancies across area filters', () => {
    vi.stubGlobal('fetch', vi.fn());
    render(<IrevComparisonPage />);
    expect(screen.getByLabelText('Election discrepancy count')).toHaveTextContent('12');
    fireEvent.change(screen.getByRole('combobox', { name: 'State' }), { target: { value: 'Lagos' } });
    expect(screen.getByLabelText('Election discrepancy count')).toHaveTextContent('12');
    expect(screen.getByLabelText('Selected area discrepancy count')).toHaveTextContent('2 in the selected area');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'no match' } });
    fireEvent.click(screen.getByRole('button', { name: 'View all discrepancies (12)' }));
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveValue('all');
    expect(screen.getByRole('combobox', { name: 'LGA' })).toHaveValue('all');
    expect(screen.getByRole('combobox', { name: 'Ward' })).toHaveValue('all');
    expect(screen.getByRole('combobox', { name: 'Polling unit' })).toHaveValue('all');
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Comparison status' })).toHaveValue('discrepancy');
    expect(screen.getByText('12 filtered DEMO / synthetic records · Re-collations follow these filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all statuses' }));
    expect(screen.getByRole('combobox', { name: 'Comparison status' })).toHaveValue('all');
    expect(screen.getByText('48 filtered DEMO / synthetic records · Re-collations follow these filters')).toBeInTheDocument();
  });

  it('does not present an unavailable live discrepancy count as zero', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => unconnectedComparison() }));
    render(<IrevComparisonPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
    await screen.findByText('Waiting for public evidence');
    expect(screen.getByLabelText('Election discrepancy count')).toHaveTextContent('Unavailable');
    expect(screen.getByRole('button', { name: 'View all discrepancies' })).toBeDisabled();
  });
  it('starts with synthetic records without requesting live sources, and shows both sample sheets inline', () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    render(<IrevComparisonPage />);
    expect(request).not.toHaveBeenCalled();
    expect(pollingUnits()).toHaveLength(48);
    expect(screen.getByText('DEMO: fictional presidential results and sample forms')).toBeInTheDocument();
    const first = presidentialDemo().records[0];
    const image = screen.getByRole('img', { name: 'INEC IReV synthetic sample EC8A-style form' });
    expect(image).toHaveAttribute('src', first.irev!.publicSheetUrl);
    expect(screen.getByRole('img', { name: 'Eyewitness synthetic sample EC8A-style form' })).toHaveAttribute('src', first.eyewitness!.publicSheetUrl);
    const panel = within(screen.getByRole('region', { name: 'INEC IReV EC8A sheet' }));
    expect(panel.getByRole('link', { name: 'Open sample sheet' })).toHaveAttribute('href', first.irev!.publicSheetUrl);
    fireEvent.click(panel.getByRole('button', { name: 'Zoom sample sheet' }));
    expect(panel.getByRole('button', { name: 'Fit sample sheet' })).toHaveAttribute('aria-pressed', 'true');
    const second = presidentialDemo().records[1];
    fireEvent.click(pollingUnits().find(button => button.textContent?.includes(second.puName))!);
    expect(screen.getByRole('img', { name: 'INEC IReV synthetic sample EC8A-style form' })).toHaveAttribute('src', second.irev!.publicSheetUrl);
    expect(panel.queryByRole('button', { name: 'Fit sample sheet' })).not.toBeInTheDocument();
  });

  it('cascades state, LGA, ward and PU, recalculates totals and clears downstream scope', () => {
    vi.stubGlobal('fetch', vi.fn());
    render(<IrevComparisonPage />);
    const demo = presidentialDemo();
    const record = demo.records[0];
    const state = screen.getByRole('combobox', { name: 'State' });
    const lga = screen.getByRole('combobox', { name: 'LGA' });
    const ward = screen.getByRole('combobox', { name: 'Ward' });
    const pu = screen.getByRole('combobox', { name: 'Polling unit' });
    fireEvent.change(state, { target: { value: record.state } });
    expect(pollingUnits()).toHaveLength(8);
    expect(within(lga).getAllByRole('option')).toHaveLength(3);
    fireEvent.change(lga, { target: { value: record.lga } });
    expect(pollingUnits()).toHaveLength(4);
    fireEvent.change(ward, { target: { value: record.ward } });
    expect(pollingUnits()).toHaveLength(2);
    fireEvent.change(pu, { target: { value: record.id } });
    expect(pollingUnits()).toHaveLength(1);
    const irev = within(screen.getByRole('region', { name: 'IReV re-collation' }));
    const eyewitness = within(screen.getByRole('region', { name: 'Eyewitness re-collation' }));
    expect(irev.getByText('1 sample sheets')).toBeInTheDocument();
    expect(eyewitness.getByText('1 sample sheets')).toBeInTheDocument();
    for (const [party, value] of Object.entries(record.irev!.votes)) {
      if (value !== null) expect(irev.getByText(value.toLocaleString('en-NG'))).toBeInTheDocument();
      expect(detailPanel().getByRole('row', { name: new RegExp(`^${party} `) })).toBeInTheDocument();
    }
    fireEvent.change(lga, { target: { value: demo.records.find(row => row.state === record.state && row.lga !== record.lga)!.lga } });
    expect(ward).toHaveValue('all');
    expect(pu).toHaveValue('all');
    fireEvent.change(state, { target: { value: 'Kano' } });
    expect(lga).toHaveValue('all');
    expect(ward).toHaveValue('all');
    expect(pu).toHaveValue('all');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Polling-unit drilldown' })).getByRole('button', { name: 'All demo records' }));
    expect(state).toHaveValue('all');
    expect(pollingUnits()).toHaveLength(48);
  });

  it('isolates source switches and aborts pending live requests on returning to demo', async () => {
    let signal: AbortSignal;
    const request = vi.fn((_url, options) => { signal = options.signal; return new Promise(() => {}); });
    vi.stubGlobal('fetch', request);
    render(<IrevComparisonPage />);
    fireEvent.change(screen.getByRole('combobox', { name: 'State' }), { target: { value: 'Lagos' } });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'sample' } });
    fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
    expect(pollingUnits()).toHaveLength(0);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Presidential demo' }));
    expect(signal!.aborted).toBe(true);
    expect(pollingUnits()).toHaveLength(48);
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveValue('all');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('exports only the scoped synthetic rows with demo filename and content labels', async () => {
    render(<IrevComparisonPage />);
    const createObjectURL = vi.fn().mockReturnValue('blob:demo');
    const NativeURL = URL;
    vi.stubGlobal('URL', class extends NativeURL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = vi.fn();
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.change(screen.getByRole('combobox', { name: 'State' }), { target: { value: 'Lagos' } });
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect((click.mock.instances[0] as HTMLAnchorElement).download).toBe('DEMO-synthetic-presidential-comparison.csv');
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(createObjectURL.mock.calls[0][0]);
    });
    expect(text).toContain('DEMO / SYNTHETIC / NOT OFFICIAL');
    expect(text).toContain('Scenario sample — no source retrieval');
    expect(text).toContain('/api/irev-comparison/demo-sheets/');
    expect(text.split('\r\n')).toHaveLength(9);
    expect(text).not.toContain('"Kano"');
  });

  it('allows only the exact demo sheet relative route, never private or other relative endpoints', () => {
    expect(safePublicUrl('/api/irev-comparison/demo-sheets/demo-01/irev', true)).toBe('/api/irev-comparison/demo-sheets/demo-01/irev');
    for (const value of ['/api/private-evidence', '//evil.example/test', '/api/irev-comparison/demo-sheets/../irev', '/api/irev-comparison/demo-sheets/x/irev?private=true', '/api/irev-comparison/demo-sheets/x/irev/extra']) {
      expect(safePublicUrl(value, true)).toBeNull();
    }
    expect(safePublicUrl('/api/irev-comparison/demo-sheets/x/irev')).toBeNull();
    expect(safePublicUrl('javascript:alert(1)', true)).toBeNull();
    expect(safePublicUrl('https://user:password@example.org/file')).toBeNull();
  });
});
