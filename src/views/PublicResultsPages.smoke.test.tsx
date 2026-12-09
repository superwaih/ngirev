import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ElectionResultsPage from './ElectionResultsPage';
import OsunResultsPage, { ThreePartyBanner } from './OsunResultsPage';
import OsunFinalSection from './OsunFinalSection';
import OsunDemographicsSection from '../components/osun/OsunDemographicsSection';
import type { OsunStateTree } from '../data/osunRace';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.PropsWithChildren<{ href: string; [key: string]: unknown }>) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

vi.mock('next/navigation', () => ({
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({ push: vi.fn() }),
  redirect: vi.fn(),
}));

vi.mock('../components/Navbar', () => ({
  default: () => <nav aria-label="Main navigation" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <footer />,
}));

const OSUN_TREE: OsunStateTree = {
  name: 'Osun State',
  pus: 1,
  voters: 100,
  wards: 1,
  lgas: [
    {
      id: '01',
      name: 'Test LGA',
      pus: 1,
      voters: 100,
      wards: [
        { id: '01', name: 'Test Ward', pus: 1, voters: 100 },
      ],
    },
  ],
};

beforeEach(() => {
  window.history.replaceState(null, '', '/results');
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })));
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
});

describe('public results pages smoke coverage', () => {
  it.each([
    ['hub', 'How these results are produced'],
    ['presidential', 'National Vote Share'],
    ['gubernatorial', 'Osun 2026 Governorship'],
    ['senate', '2023 Senate'],
    ['house', '2023 House of Reps'],
    ['state-assembly', 'National Seat Distribution'],
    ['schedule', 'Upcoming Elections'],
  ])('renders the /results %s view', (tab, expectedText) => {
    window.history.replaceState(null, '', `/results?tab=${tab}`);

    const { container } = render(<ElectionResultsPage embedded />);

    expect(container).toHaveTextContent(expectedText);
  });

  it('renders the Osun results page and final-results section', () => {
    render(<OsunResultsPage tree={OSUN_TREE} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Osun State' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'LGAs in Osun State' })).toBeInTheDocument();
  });

  it('renders OsunFinalSection independently', () => {
    render(<OsunFinalSection tree={OSUN_TREE} />);

    expect(screen.getByText('State Party Standings')).toBeInTheDocument();
    expect(screen.getAllByText('Test LGA')).not.toHaveLength(0);
  });

  it('renders OsunDemographicsSection', () => {
    render(<OsunDemographicsSection />);

    expect(screen.getByRole('heading', { name: 'Demographics & Accessibility' })).toBeInTheDocument();
    expect(screen.getByText('LGA Detailed Drilldown')).toBeInTheDocument();
  });

  it('renders the Osun three-party banner icon paths', () => {
    render(<ThreePartyBanner />);

    expect(screen.getByRole('heading', { name: 'Osun State Governorship Election' })).toBeInTheDocument();
    expect(screen.getByText('Wards in the state')).toBeInTheDocument();
  });
});