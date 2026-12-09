import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignupPage from './SignupPage';
import LoginPage from './LoginPage';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams('role=subscriber&intent=donate&amount=500'),
}));

vi.mock('../components/Navbar', () => ({ default: () => <nav /> }));
vi.mock('../components/AuthBrandPanel', () => ({ default: () => <aside /> }));

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('public authentication pages', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    push.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('registers a subscriber through the established account API and opens verification', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(response({ userId: '1', role: 'subscriber' }, 201));
    render(<SignupPage />);

    await user.type(screen.getByLabelText(/full name/i), 'Ada Okafor');
    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/phone number/i), '08000000000');
    await user.selectOptions(screen.getByLabelText(/^state$/i), 'Lagos');
    await user.type(screen.getByLabelText(/^password$/i), 'twelve-character-password');
    await user.type(screen.getByLabelText(/confirm password/i), 'twelve-character-password');
    await user.click(screen.getByText(/i agree that/i));
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Ada Okafor',
        isOrganization: false,
        organizationName: '',
        organizationType: undefined,
        email: 'ada@example.com',
        phone: '08000000000',
        password: 'twelve-character-password',
        role: 'subscriber',
        volunteerRole: undefined,
        diaspora: false,
        state: 'Lagos',
        country: '',
      }),
    }));
    expect(push).toHaveBeenCalledWith('/verify-email?email=ada%40example.com&intent=donate&amount=500');
  });

  it('signs subscribers in through the established account API', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(response({ userId: '1', role: 'subscriber' }));
    render(<LoginPage />);

    await user.type(screen.getByLabelText(/email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'twelve-character-password');
    await user.click(screen.getByRole('button', { name: /sign in to subscriber portal/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', password: 'twelve-character-password' }),
    }));
    expect(push).toHaveBeenCalledWith('/subscriber/dashboard?intent=donate&amount=500');
  });
});