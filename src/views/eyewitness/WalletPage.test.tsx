import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/* ─── Next.js router mock ─────────────────────────────────────────────────── */
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter:   () => ({ push: mockPush }),
  usePathname: () => '/eyewitness/wallet',
}));

/* ─── ResultNotifications mock (isolated in its own test file) ────────────── */
vi.mock('./ResultNotifications', () => ({
  default: () => <div data-testid="result-notifications">Notifications panel</div>,
}));

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
function mockWalletResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const WALLET_OK = {
  available: 1_200,
  lifetime:  2_000,
  withdrawn: 800,
  pending:   0,
  minWithdrawal: 100,
  payoutDestination: {
    bankName:       'Zenith Bank',
    accountMasked:  '•••• 7890',
    accountName:    'Test User',
    verified:       true,
  },
  earnings: [
    { label: 'PU Results', desc: 'Verified results', count: 5, points: 200, color: '#4169E1' },
  ],
  transactions: [
    { id: 'tx1', type: 'earn',   title: 'PU Result Verified', detail: 'PU 001',   date: 'Today', points: 40,  status: 'completed' },
    { id: 'tx2', type: 'payout', title: 'Payout Processed',  detail: 'Via admin', date: '2 days ago', points: 800, status: 'completed' },
  ],
};

/* ─── Module under test (imported after mocks) ────────────────────────────── */
import WalletPage from './WalletPage';

/* ─── Tests ───────────────────────────────────────────────────────────────── */
describe('WalletPage', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    mockPush.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /* ── Loading state ──────────────────────────────────────────────────────── */
  it('shows loading skeleton while fetching', () => {
    fetchMock.mockReturnValue(new Promise(() => {})); // never resolves
    render(<WalletPage />);
    expect(screen.getByLabelText('Loading wallet')).toBeInTheDocument();
    expect(screen.getByText(/Loading wallet/i)).toBeInTheDocument();
  });

  /* ── Error state ────────────────────────────────────────────────────────── */
  it('shows error panel on API failure', async () => {
    fetchMock.mockResolvedValue(
      new Response('Internal Server Error', { status: 500 }),
    );
    render(<WalletPage />);
    await waitFor(() => expect(screen.getByText(/Could not load wallet/i)).toBeInTheDocument());
    // When response body is non-empty it is shown; otherwise falls back to HTTP N
    expect(screen.getByText(/Internal Server Error|HTTP 500/i)).toBeInTheDocument();
  });

  it('requires sign-in on 401 without bootstrapping or retrying a shared session', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }));

    render(<WalletPage />);
    await waitFor(() => expect(screen.getByText(/Eyewitness sign-in required/i)).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toMatch(/wallet/);
    expect(fetchMock.mock.calls.some(call => String(call[0]).includes('/session'))).toBe(false);
  });

  it('shows retry button that re-fetches on click', async () => {
    fetchMock
      .mockResolvedValueOnce(mockWalletResponse({ error: 'fail' }, 503))
      .mockResolvedValueOnce(mockWalletResponse(WALLET_OK));

    render(<WalletPage />);
    await waitFor(() => expect(screen.getByText(/Could not load wallet/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    await waitFor(() => expect(screen.getByText('1,200')).toBeInTheDocument());
  });

  /* ── Successful render ──────────────────────────────────────────────────── */
  it('renders balance, stat pills, earnings, and transactions from API data', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => expect(screen.getByText('1,200')).toBeInTheDocument());

    // Stat pills
    expect(screen.getByText(/2,000 pts/)).toBeInTheDocument(); // Lifetime
    expect(screen.getByText(/800 pts/)).toBeInTheDocument();   // Withdrawn
    expect(screen.getByText(/No pending requests/)).toBeInTheDocument();

    // Earnings breakdown
    expect(screen.getByText('PU Results')).toBeInTheDocument();
    expect(screen.getByText('+200')).toBeInTheDocument();

    // Transactions
    expect(screen.getByText('PU Result Verified')).toBeInTheDocument();
    expect(screen.getByText('Payout Processed')).toBeInTheDocument();
  });

  it('shows masked payout destination from API without inventing bank data', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => screen.getByText('Zenith Bank'));
    expect(screen.getByText('•••• 7890')).toBeInTheDocument();
    // Account name only shown if API provides it
    expect(screen.getByText('Test User')).toBeInTheDocument();
  });

  it('shows no payout destination panel when API returns null payoutDestination', async () => {
    fetchMock.mockResolvedValue(
      mockWalletResponse({ ...WALLET_OK, payoutDestination: null }),
    );
    render(<WalletPage />);

    await waitFor(() => screen.getByText(/No payout account on file/i));
    expect(screen.queryByText('Zenith Bank')).not.toBeInTheDocument();
  });

  it('shows empty earnings state when API returns no earnings', async () => {
    fetchMock.mockResolvedValue(
      mockWalletResponse({ ...WALLET_OK, earnings: [], transactions: [] }),
    );
    render(<WalletPage />);

    await waitFor(() => screen.getByText(/No wallet activity yet/i));
    expect(screen.queryByText(/How you earned/)).not.toBeInTheDocument();
  });

  it('renders ResultNotifications panel', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => screen.getByTestId('result-notifications'));
  });

  /* ── Payout modal ───────────────────────────────────────────────────────── */
  it('disables Request Payout button when balance is below minimum', async () => {
    fetchMock.mockResolvedValue(
      mockWalletResponse({ ...WALLET_OK, available: 50, minWithdrawal: 100 }),
    );
    render(<WalletPage />);

    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    const btns = screen.getAllByRole('button', { name: /Request Payout/i });
    btns.forEach(btn => expect(btn).toBeDisabled());
  });

  it('opens payout modal when balance meets minimum', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    const [heroBtn] = screen.getAllByRole('button', { name: /Request Payout/i });
    fireEvent.click(heroBtn);

    expect(screen.getByText('Request Payout', { selector: 'h3' })).toBeInTheDocument();
    // Shows masked payout destination (at least one occurrence)
    expect(screen.getAllByText('Zenith Bank').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('•••• 7890').length).toBeGreaterThanOrEqual(1);
  });

  it('modal shows manual-processing notice, not automatic 2-3 day promise', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Request Payout/i })[0]);

    // Must contain manual processing language
    expect(screen.getByText(/manually by our admin team/i)).toBeInTheDocument();
    // Must NOT promise "2-3 business days" in the modal info section
    const modalText = screen.getByText(/manually by our admin team/i).closest('p')?.textContent ?? '';
    expect(modalText).not.toMatch(/2.3 business days/i);
  });

  it('validates minimum redemption of 100 points', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Request Payout/i })[0]);

    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '50');

    expect(screen.getByText(/Minimum payout is/i)).toBeInTheDocument();
    // The submit button inside the modal form
    const submitBtn = document.querySelector('button[type="submit"]')!;
    expect(submitBtn).toBeDisabled();
  });

  it('validates max payout does not exceed available balance', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);

    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Request Payout/i })[0]);

    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '99999');

    expect(screen.getByText(/Exceeds available balance/i)).toBeInTheDocument();
  });

  it('submits POST /api/trusted-results/redemptions with points and shows success', async () => {
    fetchMock
      .mockResolvedValueOnce(mockWalletResponse(WALLET_OK))  // wallet load
      .mockResolvedValueOnce(new Response('{}', { status: 200 })); // redemption POST

    render(<WalletPage />);
    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Request Payout/i })[0]);

    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '200');

    const submitBtn = screen.getByRole('button', { name: /Request ₦3,000/i });
    fireEvent.click(submitBtn);

    await waitFor(() => screen.getByText('Payout Requested'));
    // Verify correct endpoint and payload
    const [, redemptionCall] = fetchMock.mock.calls;
    expect(redemptionCall[0]).toMatch(/redemptions/);
    const body = JSON.parse(redemptionCall[1].body);
    expect(body.points).toBe(200);
    // Success message is manual-processing language
    expect(screen.getByText(/processed manually by our admin team/i)).toBeInTheDocument();
  });

  it('shows error if redemption POST fails', async () => {
    fetchMock
      .mockResolvedValueOnce(mockWalletResponse(WALLET_OK))
      .mockResolvedValueOnce(new Response('', { status: 503 })); // empty body → HTTP 503 message

    render(<WalletPage />);
    await waitFor(() => screen.getAllByRole('button', { name: /Request Payout/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Request Payout/i })[0]);

    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '200');
    // click the submit button (shows "Request ₦3,000" label)
    const submitBtn = screen.getByRole('button', { name: /Request ₦/i });
    fireEvent.click(submitBtn);

    await waitFor(() =>
      expect(screen.getByText(/Request failed \(503\)/i)).toBeInTheDocument(),
    );
    // Modal stays open
    expect(screen.getByText('Request Payout', { selector: 'h3' })).toBeInTheDocument();
  });

  /* ── Point rate ─────────────────────────────────────────────────────────── */
  it('displays ₦15 per point conversion rate', async () => {
    fetchMock.mockResolvedValue(mockWalletResponse(WALLET_OK));
    render(<WalletPage />);
    await waitFor(() => screen.getByText(/1 pt = ₦15/));
  });
});
