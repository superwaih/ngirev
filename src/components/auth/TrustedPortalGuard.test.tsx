import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import TrustedPortalGuard, { clearTrustedSession } from './TrustedPortalGuard';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('TrustedPortalGuard', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    replace.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders a super-admin portal only for a matching server session', async () => {
    fetchMock.mockResolvedValue(response({ role: 'super-admin' }));

    render(
      <TrustedPortalGuard allowedRoles={['super-admin']}>
        <p>Protected portal</p>
      </TrustedPortalGuard>,
    );

    expect(screen.getByText(/checking administrator session/i)).toBeInTheDocument();
    expect(await screen.findByText('Protected portal')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('redirects an eyewitness session away from the super-admin portal', async () => {
    fetchMock.mockResolvedValue(response({ role: 'eyewitness' }));

    render(
      <TrustedPortalGuard allowedRoles={['super-admin']}>
        <p>Protected portal</p>
      </TrustedPortalGuard>,
    );

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/admin-login'));
    expect(screen.queryByText('Protected portal')).not.toBeInTheDocument();
  });

  it('clears the trusted-results cookie on sign-out', async () => {
    fetchMock.mockResolvedValue(response({ ok: true }));

    await clearTrustedSession();

    expect(fetchMock).toHaveBeenCalledWith('/api/trusted-results/session', {
      method: 'DELETE',
      credentials: 'include',
    });
  });
});