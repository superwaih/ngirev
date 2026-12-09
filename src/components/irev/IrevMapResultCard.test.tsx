import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComparisonRecord, PublicSheet } from '@/lib/irev-comparison';
import IrevMapResultCard, { safePublicSheetUrl } from './IrevMapResultCard';

const sheet = (votes: PublicSheet['votes'], publicSheetUrl: string | null = null): PublicSheet => ({
  votes, publicSheetUrl, registered: 317, accredited: 143, validVotes: 129,
  rejected: 3, totalVotesCast: 132, retrievedAt: '2023-02-26T08:32:00Z', provenance: 'Public EC8A fixture',
});
const record = (id: string, irev: PublicSheet | null, eyewitness: PublicSheet | null): ComparisonRecord => ({
  id, puCode: id, puName: `Community hall ${id}`, state: 'Lagos', lga: 'Ikeja', ward: 'Ward real',
  irev, eyewitness, checkedAt: '2023-02-26T10:00:00Z',
});
const item = { id: 'real-code', name: 'Community Hall', expected: 17, boundaryAvailable: false,
  coordinates: [3.4, 6.5] as [number, number], locationStatus: 'inside', registeredVoters: 317 };
const mount = (records: ComparisonRecord[], extra = {}) => render(<IrevMapResultCard item={item} records={records}
  level="pus" demo={false} persistent close={vi.fn()} {...extra} />);
afterEach(cleanup);

describe('comparison evidence cards', () => {
  it('shows source-specific votes, readable denominators and unknown versus readable zero without invented candidates or differences', () => {
    mount([
      record('a', sheet({ APC: 0, LP: null }), null),
      record('b', null, sheet({ APC: 91, LP: 23 })),
    ]);
    const table = within(screen.getByRole('table', { name: 'Source-specific party votes' }));
    const apc = within(table.getByRole('row', { name: /APC/ }));
    expect(apc.getByText('0')).toBeInTheDocument();
    expect(apc.getByText('91')).toBeInTheDocument();
    const lp = within(table.getByRole('row', { name: /LP/ }));
    expect(lp.getByText('Unavailable')).toBeInTheDocument();
    expect(lp.getByText('23')).toBeInTheDocument();
    expect(screen.getByText(/do not subtract these totals/)).toBeInTheDocument();
    expect(screen.queryByText(/Leading|Governorship:|2026/)).not.toBeInTheDocument();
    expect(screen.getByText(/317 · register only, NOT election votes/)).toBeInTheDocument();
  });

  it('exposes per-record paired differences and safe public links, with source provenance', () => {
    mount([record('a', sheet({ APC: 113 }, 'https://evidence.example.org/sheet-a'), sheet({ APC: 117 }, 'javascript:alert(1)'))]);
    fireEvent.click(screen.getByText(/Paired fields, sheet links/));
    const fields = within(screen.getByRole('table', { name: 'a source fields' }));
    expect(within(fields.getByText('APC').closest('tr')!).getByText('4')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open IReV public sheet' })).toHaveAttribute('href', 'https://evidence.example.org/sheet-a');
    expect(screen.queryByRole('link', { name: 'Open eyewitness public sheet' })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Public EC8A fixture/)).toHaveLength(2);
  });

  it('keeps unchecked and unpaired source fields visible without computing a difference', () => {
    const row = record('a', sheet({ APC: 113 }), sheet({ APC: 117 }));
    mount([{ ...row, checkedAt: null }]);
    fireEvent.click(screen.getByText(/Paired fields, sheet links/));
    const cells = within(within(screen.getByRole('table', { name: 'a source fields' })).getByText('APC').closest('tr')!);
    expect(cells.getByText('113')).toBeInTheDocument();
    expect(cells.getByText('117')).toBeInTheDocument();
    expect(cells.getByText('Unavailable')).toBeInTheDocument();
    expect(cells.queryByText('4')).not.toBeInTheDocument();
  });

  it('labels synthetic evidence and never treats an unlinked real PU as verified zero votes', () => {
    const close = vi.fn();
    mount([], { demo: true, close });
    expect(screen.getByText('Demo / synthetic evidence')).toBeInTheDocument();
    expect(screen.getByText('No EC8A comparison linked for this real PU.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close location details' }));
    expect(close).toHaveBeenCalledOnce();
  });

  it('never presents synthetic state/LGA sample size as real polling-unit coverage', () => {
    mount([record('synthetic-code', sheet({ APC: 13 }), null)], { demo: true, level: 'states' });
    expect(screen.getByText(/1 synthetic records · 17 imported PUs expected \(separate register\)/)).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByText(/Synthetic sample size is not real evidence coverage/)).toBeInTheDocument();
  });

  it('offers all linked records incrementally', () => {
    mount(Array.from({ length: 12 }, (_, i) => record(`pu-${i}`, sheet({ APC: i }), null)));
    fireEvent.click(screen.getByText(/Paired fields, sheet links/));
    expect(screen.getAllByRole('region', { name: /source details/ })).toHaveLength(10);
    fireEvent.click(screen.getByRole('button', { name: /Show next records/ }));
    expect(screen.getAllByRole('region', { name: /source details/ })).toHaveLength(12);
  });

  it.each(['javascript:alert(1)', 'data:text/html,test', '/private-sheet', 'https://user:password@example.org/sheet', 'not a URL'])('rejects unsafe or non-public link %s', url => {
    expect(safePublicSheetUrl(url)).toBeNull();
  });
});
