import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import ResultsDrilldown, {
  type PartyResult,
  type DrillPU,
  type DrillWard,
  type DrillLGA,
  type DrillState,
  type DrillElectionType,
} from './ResultsDrilldown';

/* ─── fixtures ──────────────────────────────────────────────────────────── */
const pr = (apc: number, pdp: number, lp: number): PartyResult[] => [
  { code: 'APC', votes: apc },
  { code: 'PDP', votes: pdp },
  { code: 'LP', votes: lp },
];

const reportedPU: DrillPU = {
  id: 'pu-1', name: 'PU One', code: '001', reported: true,
  status: 'Result Sheet Verified', presidingOfficer: 'Jane Doe',
  registeredVoters: 1000, accreditedVoters: 600,
  results: pr(300, 150, 120),
};

// Pending polling unit: has not reported, so results is empty.
const pendingPU: DrillPU = {
  id: 'pu-2', name: 'PU Two', code: '002', reported: false,
  registeredVoters: 800, accreditedVoters: 0,
  results: [],
};

const ward: DrillWard = {
  id: 'ward-a', name: 'Ward A',
  registeredVoters: 1800, accreditedVoters: 600,
  results: pr(300, 150, 120),
  pus: [reportedPU, pendingPU],
};

const lga: DrillLGA = {
  id: 'ikeja', name: 'Ikeja LGA',
  registeredVoters: 1800, accreditedVoters: 600,
  results: pr(300, 150, 120),
  wards: [ward],
};

const state: DrillState = {
  id: 'lagos', name: 'Lagos State',
  registeredVoters: 1800, accreditedVoters: 600,
  results: pr(300, 150, 120),
  lgas: [lga],
};

const makeElection = (overrides: Partial<DrillElectionType> = {}): DrillElectionType => ({
  id: 'test-election', year: '2027', title: 'Test Election',
  accentColor: '#008751', scope: 'national', pctReported: 50,
  states: [state],
  ...overrides,
});

/* ─── navigation helpers ────────────────────────────────────────────────── */
function renderDrill(overrides: Partial<DrillElectionType> = {}) {
  const onExit = vi.fn();
  const utils = render(
    <ResultsDrilldown
      electionType={makeElection(overrides)}
      onExit={onExit}
      provenanceNote="test provenance"
    />,
  );
  return { onExit, ...utils };
}

// Expand a drill row (by its name) then click its drill-down action button.
function drillInto(rowName: RegExp, drillButtonName: RegExp) {
  fireEvent.click(screen.getByRole('button', { name: rowName }));
  fireEvent.click(screen.getByRole('button', { name: drillButtonName }));
}

describe('ResultsDrilldown', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the national overview as the initial phase', () => {
    renderDrill();
    expect(screen.getByRole('heading', { name: 'National Overview' })).toBeInTheDocument();
    // Reset is disabled while at the top level with no query.
    expect(screen.getByRole('button', { name: /Reset/ })).toBeDisabled();
  });

  it('drills national → state → LGA → ward → PU', () => {
    renderDrill();

    drillInto(/Lagos State/, /View LGAs in Lagos State/);
    expect(screen.getByRole('heading', { name: 'Lagos State' })).toBeInTheDocument();

    drillInto(/Ikeja LGA/, /View Wards in Ikeja LGA/);
    expect(screen.getByRole('heading', { level: 1, name: /Ikeja LGA/ })).toBeInTheDocument();

    drillInto(/Ward A/, /View Polling Units in Ward A/);
    expect(screen.getByRole('heading', { level: 1, name: /Ward A/ })).toBeInTheDocument();

    drillInto(/PU One/, /Open PU One result/);
    // PU is the deepest level — the polling-unit detail header is shown.
    expect(screen.getByRole('heading', { name: 'PU One' })).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
  });

  it('navigates back up the hierarchy and resets to national', () => {
    renderDrill();

    drillInto(/Lagos State/, /View LGAs in Lagos State/);
    drillInto(/Ikeja LGA/, /View Wards in Ikeja LGA/);
    drillInto(/Ward A/, /View Polling Units in Ward A/);
    drillInto(/PU One/, /Open PU One result/);
    expect(screen.getByRole('heading', { name: 'PU One' })).toBeInTheDocument();

    // Back: use the in-PU "Back to Ward A polling units" control to return to the ward.
    fireEvent.click(screen.getByRole('button', { name: /Back to Ward A polling units/ }));
    expect(screen.getByRole('heading', { name: /Polling Units in Ward A/ })).toBeInTheDocument();

    // Back further via breadcrumb to the LGA.
    fireEvent.click(screen.getByRole('button', { name: 'Ikeja LGA' }));
    expect(screen.getByRole('heading', { name: /Wards in Ikeja LGA/ })).toBeInTheDocument();

    // Reset jumps all the way back to the national overview.
    const reset = screen.getByRole('button', { name: /Reset/ });
    expect(reset).toBeEnabled();
    fireEvent.click(reset);
    expect(screen.getByRole('heading', { name: 'National Overview' })).toBeInTheDocument();
  });

  it('renders a pending polling unit (empty results) without crashing', () => {
    renderDrill();

    drillInto(/Lagos State/, /View LGAs in Lagos State/);
    drillInto(/Ikeja LGA/, /View Wards in Ikeja LGA/);
    drillInto(/Ward A/, /View Polling Units in Ward A/);

    // The pending PU row should render even though leadingParty([]) has no winner.
    drillInto(/PU Two/, /Open PU Two result/);

    expect(screen.getByText('No Result for This Polling Unit Yet')).toBeInTheDocument();
    // It must NOT fall into the reported-result detail panel.
    expect(screen.queryByText('Party Vote Distribution')).not.toBeInTheDocument();
    // Pending badge is shown.
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
  });

  it('shows the awaiting-result state in the winner bar at a level with no votes', () => {
    // An election whose only state has no aggregated results at all.
    const emptyState: DrillState = { ...state, id: 's2', name: 'Empty State', results: [], lgas: [] };
    renderDrill({ states: [emptyState] });
    expect(screen.getByText('Awaiting result')).toBeInTheDocument();
  });
});
