import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import IrevComparisonPage from '@/views/IrevComparisonPage';
import IrevComparisonStats from './IrevComparisonStats';
import { presidentialDemo } from '@/data/irevComparisonDemo';
import { unconnectedComparison } from '@/lib/irev-comparison';

vi.mock('@/components/Navbar', () => ({ default: () => <nav aria-label="Public navigation" /> }));
vi.mock('./IrevGeographyMap', () => ({
  default: ({ onState }: { onState: (state: string) => void }) =>
    <section aria-label="Nigeria evidence map"><button onClick={() => onState('Kano')}>Map choose Kano</button></section>,
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.PropsWithChildren<{ href: string }>) => <a href={href} {...props}>{children}</a>,
}));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const statistics = () => within(screen.getByRole('region', { name: 'Comparison statistics' }));
const headline = (name: string) => statistics().getByRole('button', { name });
const rowCount = () => screen.getAllByRole('button').filter(button => button.getAttribute('class')?.includes('rowButton')).length;

describe('election comparison statistics', () => {
  it('preserves complete-registry demo counts, six exhaustive categories and honest percentages', () => {
    render(<IrevComparisonPage />);
    for (const [label, count, percentage] of [
      ['Polling-unit results expected', '176,846', '100%'], ['Matched', 12, '<0.1%'], ['Discrepancies', 12, '<0.1%'],
      ['Missing on IReV', 6, '<0.1%'], ['Not yet checked', '176,804', '99.98%'],
    ] as const) {
      expect(within(headline(`${label}: ${count}`)).getByText(String(count))).toBeInTheDocument();
      expect(within(headline(`${label}: ${count}`)).getByText(percentage)).toBeInTheDocument();
    }
    const distribution = within(screen.getByRole('region', { name: 'Status distribution' }));
    const counts = distribution.getAllByRole('button').map(button => Number(button.querySelector('b')?.textContent));
    expect(counts).toEqual([12, 12, 6, 6, 6, 176804]);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(176846);
    expect(statistics().getByText(/DEMO \/ synthetic sample/)).toBeInTheDocument();
  });

  it('wires headlines and every distribution category without changing denominators', () => {
    render(<IrevComparisonPage />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nonexistent search' } });
    for (const [label, count, status] of [
      ['Matched', 12, 'matched'], ['Discrepancies', 12, 'discrepancy'],
      ['Missing on IReV', 6, 'irev-missing'], ['Not yet checked', 6, 'not-checked'],
    ] as const) {
      fireEvent.click(headline(`${label}: ${status === 'not-checked' ? '176,804' : count}`));
      expect(screen.getByRole('combobox', { name: 'Comparison status' })).toHaveValue(status);
      expect(screen.getByRole('searchbox')).toHaveValue('');
      expect(rowCount()).toBe(count);
      expect(headline('Polling-unit results expected: 176,846')).toBeInTheDocument();
    }
    for (const [label, status] of [['Eyewitness missing', 'eyewitness-missing'], ['Unreadable fields', 'unreadable']]) {
      fireEvent.click(screen.getByRole('button', { name: `${label} distribution: 6` }));
      expect(screen.getByRole('combobox', { name: 'Comparison status' })).toHaveValue(status);
      expect(rowCount()).toBe(6);
    }
    fireEvent.click(headline('Polling-unit results expected: 176,846'));
    expect(rowCount()).toBe(48);
  });

  it('retains sample denominators at state, LGA, ward and fictional PU levels, excluding search/status', () => {
    const records = presidentialDemo().records.filter(record => record.state === 'Lagos');
    render(<IrevComparisonPage />);
    fireEvent.change(screen.getByRole('combobox', { name: 'State' }), { target: { value: 'Lagos' } });
    expect(headline('Polling-unit results expected: 8')).toBeInTheDocument();
    expect(within(headline('Matched: 2')).getByText('25%')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'not found' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Comparison status' }), { target: { value: 'matched' } });
    expect(headline('Polling-unit results expected: 8')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'LGA' }), { target: { value: records[0].lga } });
    expect(headline('Polling-unit results expected: 4')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Ward' }), { target: { value: records[0].ward } });
    expect(headline('Polling-unit results expected: 2')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Polling unit' }), { target: { value: records[0].id } });
    expect(headline('Polling-unit results expected: 1')).toBeInTheDocument();
    expect(within(headline('Discrepancies: 1')).getByText('100%')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Discrepancies by state' })).getByRole('button', { name: 'Kano: 2 discrepancies' })).toBeInTheDocument();
  });

  it('map state callbacks reset downstream evidence filters and preserve the national bar chart', () => {
    const records = presidentialDemo().records;
    render(<IrevComparisonPage />);
    fireEvent.change(screen.getByRole('combobox', { name: 'State' }), { target: { value: 'Lagos' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'LGA' }), { target: { value: records[0].lga } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Ward' }), { target: { value: records[0].ward } });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'obsolete search' } });
    fireEvent.click(screen.getByRole('button', { name: 'Map choose Kano' }));
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveValue('Kano');
    for (const name of ['LGA', 'Ward', 'Polling unit', 'Comparison status']) expect(screen.getByRole('combobox', { name })).toHaveValue('all');
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(rowCount()).toBe(8);
    fireEvent.click(screen.getByRole('button', { name: 'Rivers: 2 discrepancies' }));
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveValue('Rivers');
  });

  it('never substitutes demo or zero counts into unconnected live mode', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => unconnectedComparison() });
    vi.stubGlobal('fetch', fetcher);
    render(<IrevComparisonPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Osun live (not connected)' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled());
    for (const label of ['Polling-unit results expected', 'Matched', 'Discrepancies', 'Missing on IReV', 'Not yet checked']) expect(headline(`${label}: Unavailable`)).toBeDisabled();
    expect(statistics().getByText(/expected live polling-unit registry is unknown/)).toBeInTheDocument();
    expect(statistics().queryByText('25%')).not.toBeInTheDocument();
    expect(fetcher.mock.calls.every(call => String(call[0]).startsWith('/api/irev-comparison'))).toBe(true);
  });

  it('shows live record counts without inventing a registry denominator', () => {
    const records = presidentialDemo().records.filter(record => record.state === 'Lagos');
    render(<IrevComparisonStats records={records} scopedRecords={records} expected={null} demo={false} available loading={false}
      scope="Lagos" selectedState="Lagos" activeStatus="all" onState={vi.fn()} onStatus={vi.fn()} />);
    expect(headline('Polling-unit results expected: Unavailable')).toBeDisabled();
    expect(headline('Matched: 2')).toBeEnabled();
    expect(within(headline('Matched: 2')).getByText('Percentage unavailable')).toBeInTheDocument();
  });
});
