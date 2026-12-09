/**
 * Tests for VerifiedEyewitnessResultsPage
 *
 * Covers:
 *  - Loading state rendering
 *  - Error state rendering and retry
 *  - Empty state rendering
 *  - Loaded state: election cards, party totals, PU drill-down
 *  - Safe type mapping: malicious extra fields (reporter_id, reviewer, contact, payment) never rendered
 *  - Evidence image viewer mounting
 *  - Disclaimer banner dismiss
 *  - Media URL construction
 *  - Election-level filter form
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import VerifiedEyewitnessResultsPage from './VerifiedEyewitnessResultsPage';

// ─── Mock next/link (renders as plain <a>) ────────────────────────────────────
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: React.PropsWithChildren<{ href: string; [k: string]: unknown }>) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

// ─── Mock Navbar and Footer (avoid complex deps) ─────────────────────────────
vi.mock('../components/Navbar', () => ({
  default: () => <nav data-testid="navbar" />,
}));
vi.mock('../components/Footer', () => ({
  default: () => <footer data-testid="footer" />,
}));

// ─── Fixture data ─────────────────────────────────────────────────────────────

/** Build a minimal raw API response matching the malicious-input scenario. */
function makeMaliciousApiResponse() {
  return {
    elections: [
      {
        // Safe fields
        electionId: 'EL-2026-GOV-EK',
        electionName: 'Ekiti 2026 Governorship',
        electionType: 'Governorship',
        electionDate: '2026-11-15',
        state: 'Ekiti',
        totalApprovedPUs: 2,
        totalAccredited: 1500,
        totalValidVotes: 1400,
        totalRejected: 100,
        totalVotesCast: 1500,
        partyTotals: { APC: 900, PDP: 500 },
        // Malicious extra fields — must NEVER appear in rendered output
        reporter_id: 'MALICIOUS-REPORTER-UUID',
        reporterName: 'Jane Doe',
        reporterPhone: '+2348011111111',
        reporterEmail: 'jane@example.com',
        reviewer_id: 'MALICIOUS-REVIEWER-UUID',
        reviewerName: 'John Reviewer',
        paymentRef: 'PAY-SECRET-123',
        bankAccount: '0012345678',
        pollingUnits: [
          {
            puId: 'pu-001',
            puCode: 'EK/IK/001',
            puName: 'Ikere PU 001',
            ward: 'Ward 1',
            lga: 'Ikere',
            state: 'Ekiti',
            accredited: 750,
            votesCast: 750,
            validVotes: 710,
            rejectedVotes: 40,
            partyVotes: { APC: 450, PDP: 260 },
            capturedAt: '2026-11-15T14:30:00Z',
            // Malicious fields on PU too
            reporter_id: 'PU-REPORTER-SECRET',
            reporterPhone: '+2348099999999',
            evidence: [
              {
                evidenceId: 'ev-001',
                formType: 'EC8A',
                mediaId: 'media-abc-123',
                capturedAt: '2026-11-15T14:30:00Z',
                // Malicious evidence fields
                reporterName: 'Secret Reporter',
                reviewerNote: 'Internal review note',
              },
              {
                evidenceId: 'ev-002',
                formType: 'BVAS',
                mediaId: null,
                capturedAt: null,
              },
            ],
          },
        ],
      },
    ],
  };
}

// ─── Helper: mock fetch ───────────────────────────────────────────────────────

function mockFetchOnce(data: unknown, status = 200) {
  global.fetch = vi.fn().mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  } as Response);
}

function mockFetchError(message: string) {
  global.fetch = vi.fn().mockRejectedValueOnce(new Error(message));
}

function mockFetchHttpError(status: number, errorText: string) {
  global.fetch = vi.fn().mockResolvedValueOnce({
    ok: false,
    status,
    json: async () => ({ error: errorText }),
  } as Response);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('VerifiedEyewitnessResultsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── Loading state ───────────────────────────────────────────────────────────

  it('shows a loading spinner while the API call is in flight', async () => {
    // Never resolve — keep loading
    global.fetch = vi.fn().mockReturnValue(new Promise(() => {}));
    render(<VerifiedEyewitnessResultsPage />);

    expect(
      screen.getByRole('status', { name: /loading approved results/i }),
    ).toBeInTheDocument();
  });

  // ── Error state ─────────────────────────────────────────────────────────────

  it('shows an error alert when fetch rejects', async () => {
    mockFetchError('Network error');
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByRole('alert')).toBeInTheDocument()
    );
    expect(screen.getByText(/failed to load results/i)).toBeInTheDocument();
    expect(screen.getByText('Network error')).toBeInTheDocument();
  });

  it('shows an error alert when the API returns a non-OK HTTP status', async () => {
    mockFetchHttpError(503, 'Service unavailable');
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByRole('alert')).toBeInTheDocument()
    );
    expect(screen.getByText('Service unavailable')).toBeInTheDocument();
  });

  it('calls fetch again when Try again is clicked after an error', async () => {
    mockFetchError('Timeout');
    // Second call also errors — we just verify fetch is called twice
    mockFetchError('Timeout');
    global.fetch = vi.fn()
      .mockRejectedValueOnce(new Error('Timeout'))
      .mockRejectedValueOnce(new Error('Timeout'));

    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  // ── Empty state ─────────────────────────────────────────────────────────────

  it('shows an empty state when the API returns an empty elections array', async () => {
    mockFetchOnce({ elections: [] });
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText(/no approved results yet/i)).toBeInTheDocument()
    );
  });

  it('shows an empty state when the API returns a plain empty array', async () => {
    mockFetchOnce([]);
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText(/no approved results yet/i)).toBeInTheDocument()
    );
  });

  // ── Loaded state: election card ─────────────────────────────────────────────

  it('renders the election name and type from safe fields', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );
    expect(screen.getByText('Governorship')).toBeInTheDocument();
  });

  it('renders aggregate stats (accredited, valid, rejected)', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );
    // 1,500 accredited
    expect(screen.getAllByText('1,500').length).toBeGreaterThan(0);
    // 1,400 valid
    expect(screen.getAllByText('1,400').length).toBeGreaterThan(0);
    // 100 rejected
    expect(screen.getAllByText('100').length).toBeGreaterThan(0);
  });

  it('renders party chips and vote counts', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getAllByText('APC').length).toBeGreaterThan(0)
    );
    expect(screen.getAllByText('PDP').length).toBeGreaterThan(0);
    // 900 APC votes
    expect(screen.getAllByText('900').length).toBeGreaterThan(0);
  });

  // ── Safe type mapping: malicious fields never rendered ──────────────────────

  it('never renders reporter_id or reporterName', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    const html = document.body.innerHTML;
    expect(html).not.toContain('MALICIOUS-REPORTER-UUID');
    expect(html).not.toContain('Jane Doe');
    expect(html).not.toContain('+2348011111111');
    expect(html).not.toContain('jane@example.com');
  });

  it('never renders reviewer identity fields', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    const html = document.body.innerHTML;
    expect(html).not.toContain('MALICIOUS-REVIEWER-UUID');
    expect(html).not.toContain('John Reviewer');
  });

  it('never renders payment or bank account fields', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    const html = document.body.innerHTML;
    expect(html).not.toContain('PAY-SECRET-123');
    expect(html).not.toContain('0012345678');
  });

  it('never renders PU-level reporter phone', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    // Expand PU list
    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));

    const html = document.body.innerHTML;
    expect(html).not.toContain('PU-REPORTER-SECRET');
    expect(html).not.toContain('+2348099999999');
  });

  it('never renders evidence-level reviewer notes', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    // Expand PU list
    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    // Open PU detail
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));

    const html = document.body.innerHTML;
    expect(html).not.toContain('Internal review note');
    expect(html).not.toContain('Secret Reporter');
  });

  // ── PU drill-down ───────────────────────────────────────────────────────────

  it('expands polling unit list when "Show X polling units" is clicked', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    const expandBtn = screen.getByRole('button', { name: /show.*polling unit/i });
    expect(expandBtn).toBeInTheDocument();

    await user.click(expandBtn);
    expect(screen.getByText('Ikere PU 001')).toBeInTheDocument();
    expect(screen.getByText('EK/IK/001')).toBeInTheDocument();
  });

  it('drills into a PU detail card and shows party vote distribution', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    // Expand PU list
    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    // Open PU detail
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));

    expect(screen.getByRole('heading', { level: 3, name: 'Ikere PU 001' })).toBeInTheDocument();
    expect(screen.getByText('Party Vote Distribution')).toBeInTheDocument();
  });

  it('navigates back from PU detail to polling unit list', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));
    expect(screen.getByRole('heading', { level: 3, name: 'Ikere PU 001' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /back to polling units list/i }));
    expect(screen.getByText('EK/IK/001')).toBeInTheDocument();
  });

  // ── Evidence ────────────────────────────────────────────────────────────────

  it('shows a "View EC8A Result Form" button for evidence with a mediaId', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));

    expect(
      screen.getByRole('button', { name: /view ec8a result form image/i }),
    ).toBeInTheDocument();
  });

  it('constructs the correct media API URL for evidence images', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));

    // Click to open image viewer
    await user.click(screen.getByRole('button', { name: /view ec8a result form image/i }));

    // The modal dialog should appear
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // The img src should point to the correct media endpoint
    const img = screen.getByRole('img', { name: /ec8a result form/i });
    expect(img).toHaveAttribute('src', '/api/trusted-results/media/media-abc-123');
  });

  it('shows "BVAS — no image" for evidence without a mediaId', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));

    expect(screen.getByText('BVAS — no image')).toBeInTheDocument();
  });

  it('closes the evidence image modal when the close button is clicked', async () => {
    mockFetchOnce(makeMaliciousApiResponse());
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText('Ekiti 2026 Governorship')).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /show.*polling unit/i }));
    await user.click(screen.getByRole('button', { name: /open ikere pu 001 result/i }));
    await user.click(screen.getByRole('button', { name: /view ec8a result form image/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close image viewer/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // ── Disclaimer ───────────────────────────────────────────────────────────────

  it('renders the unofficial eyewitness evidence disclaimer', async () => {
    mockFetchOnce({ elections: [] });
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText(/unofficial eyewitness evidence/i)).toBeInTheDocument()
    );
  });

  it('dismisses the disclaimer when the dismiss button is clicked', async () => {
    mockFetchOnce({ elections: [] });
    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByText(/unofficial eyewitness evidence/i)).toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /dismiss disclaimer/i }));
    expect(screen.queryByText(/unofficial eyewitness evidence/i)).not.toBeInTheDocument();
  });

  // ── Election filter form ─────────────────────────────────────────────────────

  it('includes ?electionId= in the fetch URL when filter is applied', async () => {
    mockFetchOnce({ elections: [] });
    // Set up a second call to check URL
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ elections: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ elections: [] }) });

    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.queryByRole('status', { name: /loading/i })).not.toBeInTheDocument()
    );

    const input = screen.getByRole('textbox', { name: /election id filter/i });
    await user.type(input, 'EL-2026-GOV-EK');

    await user.click(screen.getByRole('button', { name: /filter/i }));

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('electionId=EL-2026-GOV-EK')
    );
  });

  it('clears the filter and refetches without electionId when Clear is clicked', async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ elections: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ elections: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ elections: [] }) });

    const user = userEvent.setup();
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.queryByRole('status', { name: /loading/i })).not.toBeInTheDocument()
    );

    const input = screen.getByRole('textbox', { name: /election id filter/i });
    await user.type(input, 'some-id');

    await user.click(screen.getByRole('button', { name: /filter/i }));
    await waitFor(() =>
      expect(screen.queryByRole('status', { name: /loading/i })).not.toBeInTheDocument()
    );

    await user.click(screen.getByRole('button', { name: /clear/i }));

    // Last call should be to the plain URL without electionId
    const lastCall = (global.fetch as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0] as string;
    expect(lastCall).not.toContain('electionId');
  });

  // ── Page structure ───────────────────────────────────────────────────────────

  it('renders the page heading', async () => {
    mockFetchOnce({ elections: [] });
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: /verified eyewitness results/i })).toBeInTheDocument()
    );
  });

  it('renders a breadcrumb link back to /results', async () => {
    mockFetchOnce({ elections: [] });
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toBeInTheDocument()
    );
    const link = screen.getByRole('link', { name: /election results/i });
    expect(link).toHaveAttribute('href', '/results');
  });

  it('renders Navbar and Footer', async () => {
    mockFetchOnce({ elections: [] });
    render(<VerifiedEyewitnessResultsPage />);

    await waitFor(() =>
      expect(screen.getByTestId('navbar')).toBeInTheDocument()
    );
    expect(screen.getByTestId('footer')).toBeInTheDocument();
  });
});
