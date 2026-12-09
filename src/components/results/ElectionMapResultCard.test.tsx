import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ElectionMapArea, ElectionMapResponse, MapElection } from '@/lib/election-map-types';
import type { GeographyResponse } from '@/lib/irev-geography-types';
import ElectionMapResultCard from './ElectionMapResultCard';
import { mapCandidate, mapResultSummary, partyHeaderInk } from './election-map-candidates';

afterEach(cleanup);

const area: ElectionMapArea = {
  expected: 7, reported: 2, votes: { APC: 31, PDP: 24 }, validVotes: 92, leader: 'PDP', tied: false,
  accredited: 63, accreditedPus: 2, turnout: 21, turnoutAccredited: 63, turnoutRegistered: 300,
  turnoutPus: 2, sheets: 3, sheetUrl: 'https://evidence.example/ec8a.jpg',
  demographics: { registered: 920, female: null, male: null, pwd: null, youth: null, middle: null, older: null, source: 'Published register' },
  incidents: { count: 4, categories: {}, simulated: true, note: 'Simulation, not verified reports' },
};
function response(election: MapElection = 'ekiti-2026'): ElectionMapResponse {
  return {
    election, label: election, query: {}, scope: area, areas: { '13': area },
    geography: { level: 'states', selection: {}, items: [], breadcrumbs: [],
      boundaries: { type: 'FeatureCollection', features: [] }, bbox: null, totalExpected: 7, source: 'Original geography' },
    sources: { results: 'Readable ERAD snapshot', resultsAvailable: true, sheets: 'Linked sheet index',
      sheetsAvailable: true, demographics: 'Published register', incidents: 'Simulated incidents', turnout: 'Matched same-source pairs' },
    fetchedAt: '2026-07-18T10:31:42Z',
  };
}
const item = { id: '13', name: 'EKITI', expected: 7, boundaryAvailable: false, coordinates: null };

describe('election-only result card', () => {
  it('resolves identities by election, never by party alone', () => {
    expect(mapCandidate('osun-2026', 'APC')).toMatchObject({ name: 'Bola Oyebamiji', photo: '/candidates/oyebamiji-apc.png' });
    expect(mapCandidate('ekiti-2026', 'APC')).toMatchObject({ name: 'Biodun Oyebanji', photo: '/candidates/oyebanji-apc.jpg' });
    expect(mapCandidate('osun-2026', 'A').name).toBe('Ademola Adeleke');
    expect(mapCandidate('osun-2026', 'ADC').name).toBe('Najeem Salaam');
    expect(mapCandidate('ekiti-2026', 'PDP').name).toBe('Oluwole Oluyede');
    expect(mapCandidate('osun-2026', 'PDP')).toMatchObject({ name: 'PDP', photo: null, known: false });
    expect(mapCandidate('ekiti-2026', 'LP')).toMatchObject({ name: 'LP', photo: null, known: false });
  });

  it('derives shares and leader from readable party counts, not reported valid totals or stale leader metadata', () => {
    render(<ElectionMapResultCard item={item} area={area} response={response()} level="states" persistent close={vi.fn()} />);
    expect(screen.getByText('Leading · APC')).toBeVisible();
    expect(screen.getByText('56.4%')).toBeVisible();
    expect(screen.getByText('43.6%')).toBeVisible();
    expect(screen.getByText('7 ahead')).toBeVisible();
    expect(screen.getByText('Reported valid total: 92')).toBeVisible();
    expect(screen.getByText(/differs from 55 summed recorded-party votes/)).toBeVisible();
    expect(screen.getByText(/not the reported valid-vote total/)).toBeVisible();
    expect(screen.queryByText('Other Parties')).not.toBeInTheDocument();
  });

  it.each([
    [{ APC: 24, PDP: 24 }, 'Tied lead · no single leader'],
    [{ APC: 0, PDP: 0 }, 'No leading candidate'],
    [{}, 'No readable party counts'],
  ])('never labels a tie, all-zero or absent counts as leading', (votes, status) => {
    render(<ElectionMapResultCard item={item} area={{ ...area, votes }} response={response()} level="states" persistent close={vi.fn()} />);
    expect(screen.getByText(status)).toBeVisible();
    expect(screen.queryByText(/ahead$/)).not.toBeInTheDocument();
  });

  it('keeps absent party breakdowns unknown even when a valid-vote total exists', () => {
    render(<ElectionMapResultCard item={item} area={{ ...area, votes: {} }} response={response()} level="wards" persistent close={vi.fn()} />);
    expect(screen.getByText('No readable party counts')).toBeVisible();
    expect(screen.getByText('Unavailable')).toBeVisible();
    expect(screen.getByText(/party breakdown unavailable/)).toBeVisible();
  });

  it('gates stale counts when result sources are unavailable, absent or no PUs are readable', () => {
    expect(mapResultSummary(area, false)).toMatchObject({ readable: false, total: 0, leader: null, rows: [] });
    expect(mapResultSummary(undefined, true).leader).toBeNull();
    expect(mapResultSummary({ ...area, reported: 0 }, true).rows).toEqual([]);
    const data = response(); data.sources.resultsAvailable = false;
    render(<ElectionMapResultCard item={item} area={area} response={data} level="states" persistent close={vi.fn()} />);
    expect(screen.getAllByText('Results unavailable')[0]).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('Biodun Oyebanji')).not.toBeInTheDocument();
  });

  it('uses only finite nonnegative readable counts; never invents missing parties or a runner-up', () => {
    expect(mapResultSummary({ ...area, votes: { APC: 31, PDP: NaN, LP: -2 } }, true))
      .toMatchObject({ total: 31, rows: [['APC', 31]], margin: null });
    render(<ElectionMapResultCard item={item} area={{ ...area, votes: { APC: 31 } }} response={response()} level="states" persistent close={vi.fn()} />);
    expect(screen.getByText('100.0%')).toBeVisible();
    expect(screen.queryByText(/ahead$/)).not.toBeInTheDocument();
  });

  it('falls back to initials after failed photos and uses party identity for unknown candidates', () => {
    const data = response('osun-2026');
    render(<ElectionMapResultCard item={item} area={area} response={data} level="states" persistent close={vi.fn()} />);
    expect(screen.getByRole('img', { name: 'Portrait unavailable for PDP' })).toBeVisible();
    fireEvent.error(screen.getByRole('img', { name: 'Bola Oyebamiji' }));
    expect(screen.getByRole('img', { name: 'Portrait unavailable for Bola Oyebamiji' })).toHaveTextContent('BO');
    expect(screen.queryByText(/ahead$/)).not.toBeInTheDocument();
  });

  it.each([
    ['states', 'State'], ['lgas', 'LGA'], ['wards', 'Ward'], ['pus', 'Polling unit'],
  ] as const)('supports %s with close and preserved evidence disclosure', (level: GeographyResponse['level'], label) => {
    const close = vi.fn(); const explore = vi.fn();
    render(<ElectionMapResultCard item={item} area={area} response={response()} level={level} persistent close={close}
      explore={level === 'pus' ? undefined : explore} coordinates="Coordinates missing · list navigation only." />);
    expect(screen.getByText(`${label} · 2026 · Readable results · partial evidence`)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close location details' }));
    expect(close).toHaveBeenCalledOnce();
    if (level !== 'pus') {
      fireEvent.click(screen.getByRole('button', { name: 'Explore EKITI' }));
      expect(explore).toHaveBeenCalledOnce();
    } else expect(screen.getByText('Coordinates missing · list navigation only.')).toBeVisible();
    const summary = screen.getByText('All five evidence topics & source warnings');
    fireEvent.click(summary);
    for (const topic of ['Results evidence', 'Demographics evidence', 'IReV evidence', 'Incident evidence', 'Turnout evidence']) {
      expect(screen.getByRole('region', { name: topic })).toBeInTheDocument();
    }
    if (level === 'pus') expect(screen.getByRole('link', { name: 'Open original HTTPS result sheet' })).toBeInTheDocument();
  });

  it('keeps mobile table sizing, light evidence and persistent 44px close controls', () => {
    const css = readFileSync('src/components/results/ElectionMapResultCard.module.css', 'utf8');
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).toContain('table-layout: fixed');
    expect(css).toContain('color-scheme: light');
    expect(css).toContain('position: sticky');
    expect(css).toContain('width: 44px; height: 44px');
    expect(partyHeaderInk('#FFBF00')).toBe('#142a20');
    expect(partyHeaderInk('#50C878')).toBe('#142a20');
    expect(partyHeaderInk('#8B0000')).toBe('#fff');
  });
});
