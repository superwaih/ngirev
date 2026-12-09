import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type { OsunStateTree } from '@/data/osunRace';
import OsunResultsPage from '@/views/OsunResultsPage';

vi.mock('../Navbar', () => ({ default: () => null }));
vi.mock('../Footer', () => ({ default: () => null }));
vi.mock('./StateElectionParticipation', () => ({ default: () => null }));
vi.mock('@/views/OsunFinalSection', () => ({ default: () => <p>Final results fixture</p> }));
vi.mock('../osun/OsunDemographicsSection', () => ({ default: () => null }));
vi.mock('../osun/OsunUploadSection', () => ({ default: () => null }));
vi.mock('./ElectionMapSection', () => ({ default: ({ election }: { election: string }) => <p>Election map fixture: {election}</p> }));

beforeEach(() => { window.history.replaceState(null, '', '/results/osun-2026'); });
afterEach(cleanup);
describe('fifth election map tab integration', () => {
  it('includes Ekiti map deep-link validation and its scoped map mount without changing existing tabs', () => {
    const source = readFileSync(`${process.cwd()}/src/views/EkitiLiveResultsPage.tsx`, 'utf8');
    expect(source).toContain("{ id: 'map', label: 'Election Map', icon: MapPin }");
    expect(source).toContain("t === 'map'");
    expect(source).toContain('<ElectionMapSection election="ekiti-2026" />');
    for (const tab of ['results', 'demographics', 'upload', 'incidents']) expect(source).toContain(`{ id: '${tab}'`);
  });
  it('accepts the map deep link, switches to results and retains unrelated query parameters', () => {
    window.history.replaceState(null, '', '/results/osun-2026?tab=map&lga=Iwo');
    render(<OsunResultsPage tree={{} as OsunStateTree} />);
    expect(screen.getByText('Election map fixture: osun-2026')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Final Results' }));
    expect(new URLSearchParams(window.location.search).has('tab')).toBe(false);
    expect(new URLSearchParams(window.location.search).get('lga')).toBe('Iwo');
    fireEvent.click(screen.getByRole('button', { name: 'Election Map' }));
    expect(new URLSearchParams(window.location.search).get('tab')).toBe('map');
    expect(screen.getByText('Election map fixture: osun-2026')).toBeInTheDocument();
  });
  it('does not accept an invalid tab value', () => {
    window.history.replaceState(null, '', '/results/osun-2026?tab=not-a-tab');
    render(<OsunResultsPage tree={{} as OsunStateTree} />);
    expect(screen.getByText('Final results fixture')).toBeInTheDocument();
    expect(screen.queryByText('Election map fixture: osun-2026')).not.toBeInTheDocument();
  });
});
