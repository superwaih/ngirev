/**
 * PUResultsPage – focused tests covering:
 *  1. No-active-elections gate
 *  2. No-polling-unit gate
 *  3. Camera capture uses getUserMedia (no file/gallery input)
 *  4. Camera button requests the rear-facing stream
 *  5. Election required before result entry is enabled
 *  6. Geolocation denial surfaces a recoverable error (no submission allowed)
 */

import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PUResultsPage from './PUResultsPage';

/* ─── Shared test helpers ──────────────────────────────────────────────────── */

/** A minimal valid Session response. */
const MOCK_SESSION = {
  userId: 'wit-001',
  role: 'eyewitness',
  displayName: 'Demo Eyewitness',
};

/** An election list with one active election and its scoped polling unit. */
const MOCK_ELECTIONS = [
  {
    id: 'elec-001',
    type: 'Presidential',
    name: 'Presidential Election — National',
    electionDate: '2027-02-15',
    state: 'National',
    status: 'active',
    pollingUnits: [{
    id: 'pu-001',
    name: 'PU 003 – Ikeja Central School',
    ward: 'Ward 5 – Ikeja North',
    lga: 'Ikeja LGA',
    state: 'Lagos State',
    registeredVoters: 850,
    }],
  },
];

const MOCK_UNASSIGNED_ELECTIONS = [
  {
    ...MOCK_ELECTIONS[0],
    id: 'elec-unassigned-001',
    name: 'Lagos State Governorship Election 2026',
    pollingUnits: [],
    isAssigned: false,
  },
  {
    ...MOCK_ELECTIONS[0],
    id: 'elec-unassigned-002',
    name: 'Presidential Election 2026',
    pollingUnits: [],
    isAssigned: false,
  },
];

/** Set up fetch to return session + elections successfully. */
function mockFetchSuccess(overrides: { elections?: typeof MOCK_ELECTIONS } = {}) {
  const elections = overrides.elections ?? MOCK_ELECTIONS;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.includes('/trusted-results/session')) {
      return { ok: true, json: async () => MOCK_SESSION } as Response;
    }
    if (url.includes('/trusted-results/elections')) {
      return { ok: true, json: async () => ({ elections }) } as Response;
    }
    if (url.includes('/trusted-results/submissions?mine=1')) {
      return { ok: true, json: async () => ({ submissions: [] }) } as Response;
    }
    if (url.includes('/trusted-results/submissions')) {
      return { ok: true, json: async () => ({ id: 'PUR-9999' }) } as Response;
    }
    return { ok: false, status: 404, json: async () => ({}) } as Response;
  }));
}

/** Render and wait for the session + elections to resolve. */
async function renderAndWait(overrides: { elections?: typeof MOCK_ELECTIONS } = {}) {
  mockFetchSuccess(overrides);
  const utils = render(<PUResultsPage />);
  if (overrides.elections?.length === 0) {
    await waitFor(() => expect(screen.getByTestId('no-active-elections')).toBeInTheDocument());
  } else {
    await waitFor(() => expect(screen.getByLabelText(/active election/i)).toBeInTheDocument());
  }
  return utils;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Eyewitness authentication gate', () => {
  it('shows sign-in without fetching assignments when no session exists', async () => {
    const fetchMock = vi.fn(async (_url: string) => new Response(
      JSON.stringify({ error: 'Unauthorised' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    ));
    vi.stubGlobal('fetch', fetchMock);

    render(<PUResultsPage />);
    await waitFor(() => expect(screen.getByRole('heading', { name: /Eyewitness sign in/i })).toBeInTheDocument());
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls.some(call => String(call[0]).includes('/elections'))).toBe(false);
  });

  it('uses reporter credentials before loading assigned elections', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/trusted-results/session') && init?.method === 'POST') {
        return new Response(JSON.stringify(MOCK_SESSION), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/trusted-results/session')) {
        return new Response(JSON.stringify({ error: 'Unauthorised' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/trusted-results/elections')) {
        return new Response(JSON.stringify({ elections: MOCK_ELECTIONS }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{}', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(<PUResultsPage />);
    await user.type(await screen.findByLabelText(/Email/i), 'amina@example.test');
    await user.type(screen.getByLabelText(/Password/i), 'unique-reporter-password');
    await user.click(screen.getByRole('button', { name: /Sign in securely/i }));

    await waitFor(() => expect(screen.getByLabelText(/active election/i)).toBeInTheDocument());
    const signInCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(signInCall).toBeDefined();
    expect(JSON.parse(String(signInCall?.[1]?.body))).toMatchObject({
      role: 'eyewitness',
      email: 'amina@example.test',
      password: 'unique-reporter-password',
    });
  });
});

/* ─── 1. No-active-elections gate ─────────────────────────────────────────── */
describe('No-active-elections gate', () => {
  it('shows a gate message when the server returns an empty election list', async () => {
    await renderAndWait({ elections: [] });

    // Gate element is present
    const gateEl = screen.getByTestId('no-active-elections');
    expect(gateEl).toBeInTheDocument();
    expect(gateEl).toHaveTextContent(/no active elections/i);
  });

  it('shows active elections even when the reporter is still awaiting a PU assignment', async () => {
    const user = userEvent.setup();
    await renderAndWait({ elections: MOCK_UNASSIGNED_ELECTIONS });

    expect(screen.queryByTestId('no-active-elections')).toBeNull();
    const select = screen.getByLabelText(/active election/i);
    expect(screen.getByRole('option', {
      name: /Lagos State Governorship Election 2026 — Awaiting PU assignment/i,
    })).toBeInTheDocument();
    expect(screen.getByRole('option', {
      name: /Presidential Election 2026 — Awaiting PU assignment/i,
    })).toBeInTheDocument();

    await user.selectOptions(select, 'elec-unassigned-001');
    expect(screen.getByTestId('gate-message')).toHaveTextContent(
      /polling unit must be assigned to your account/i,
    );
    expect(screen.getByPlaceholderText('e.g. 450')).toBeDisabled();
  });

  it('requests only active elections from the server', async () => {
    await renderAndWait();
    const fetchMock = vi.mocked(fetch);
    expect(fetchMock.mock.calls.some(([url]) =>
      String(url).includes('/trusted-results/elections?status=active')
    )).toBe(true);
  });

  it('does not render vote-entry form when there are no active elections', async () => {
    await renderAndWait({ elections: [] });

    expect(screen.queryByLabelText(/total accredited voters/i)).toBeNull();
    expect(screen.queryByLabelText(/total valid votes/i)).toBeNull();
  });
});

/* ─── 2. Polling-unit requirement gate ────────────────────────────────────── */
describe('Polling-unit context requirement', () => {
  it('shows polling unit details loaded from the server session', async () => {
    const user = userEvent.setup();
    await renderAndWait();
    await user.selectOptions(screen.getByLabelText(/active election/i), 'elec-001');

    // Polling unit name should appear in the assigned PU panel
    expect(screen.getAllByText(/PU 003 – Ikeja Central School/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Ikeja LGA/i)).toBeInTheDocument();
  });

  it('shows a gate message when no election is selected yet', async () => {
    await renderAndWait();

    // The gate message should be visible since no election is selected
    const gateMsg = screen.getByTestId('gate-message');
    expect(gateMsg).toBeInTheDocument();
    expect(gateMsg).toHaveTextContent(/select an active election/i);
  });

  it('keeps result-entry fieldset disabled before election selection', async () => {
    await renderAndWait();

    // The accredited voters input should be disabled while gate is closed
    const accreditedInput = screen.getByPlaceholderText('e.g. 450');
    expect(accreditedInput).toBeDisabled();
  });

  it('unlocks result-entry fieldset after election is selected', async () => {
    const user = userEvent.setup();
    await renderAndWait();

    const select = screen.getByLabelText(/active election/i);
    await user.selectOptions(select, 'elec-001');

    const accreditedInput = screen.getByPlaceholderText('e.g. 450');
    expect(accreditedInput).not.toBeDisabled();
  });
});

/* ─── 3. Direct camera capture ────────────────────────────────────────────── */
describe('Direct camera capture', () => {
  it('does not render any file input that could open a gallery', async () => {
    await renderAndWait();
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });

  it('does not contain gallery-related wording on capture buttons', async () => {
    await renderAndWait();

    const ec8aBtn = screen.getByTestId('capture-btn-ec8a');
    const bvasBtn = screen.getByTestId('capture-btn-bvas');

    expect(ec8aBtn.textContent).not.toMatch(/gallery|upload|choose file|browse/i);
    expect(bvasBtn.textContent).not.toMatch(/gallery|upload|choose file|browse/i);
  });

  it('marks EC8A required and BVAS optional, with no standalone evidence submit buttons', async () => {
    await renderAndWait();

    expect(screen.getByTestId('capture-btn-ec8a')).toHaveTextContent(/required/i);
    expect(screen.getByTestId('capture-btn-bvas')).toHaveTextContent(/optional/i);
    expect(screen.queryByRole('button', { name: /submit ec8a/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /submit bvas/i })).toBeNull();
    expect(screen.getByRole('button', { name: /submit result for review/i })).toBeInTheDocument();
  });
});

describe('Single result report submission', () => {
  it('sends one multipart request containing EC8A and captured optional BVAS evidence', async () => {
    const user = userEvent.setup();
    const getUserMedia = vi.fn(async () => ({
      getTracks: () => [{ stop: vi.fn() }],
    }) as unknown as MediaStream);
    const geolocation = {
      getCurrentPosition: vi.fn((success: PositionCallback) => success({
        coords: {
          latitude: 6.5, longitude: 3.4, accuracy: 8,
          altitude: null, altitudeAccuracy: null, heading: null, speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      })),
    };
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia }, geolocation });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(), fillRect: vi.fn(), fillText: vi.fn(),
      fillStyle: '', font: '', textBaseline: '',
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => {
      callback(new Blob(['photo'], { type: 'image/jpeg' }));
    });
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:captured-photo'),
      revokeObjectURL: vi.fn(),
    });

    await renderAndWait();
    await user.selectOptions(screen.getByLabelText(/active election/i), 'elec-001');

    for (const id of ['ec8a', 'bvas'] as const) {
      await user.click(screen.getByTestId(`capture-btn-${id}`));
      const preview = await screen.findByTestId(`camera-preview-${id}`);
      Object.defineProperties(preview, {
        videoWidth: { value: 1280, configurable: true },
        videoHeight: { value: 720, configurable: true },
      });
      await user.click(screen.getByTestId(`take-photo-${id}`));
      await waitFor(() => expect(screen.queryByTestId(`camera-preview-${id}`)).toBeNull());
      if (id === 'ec8a') {
        await user.type(screen.getByPlaceholderText('e.g. 450'), '20');
        await user.type(screen.getByPlaceholderText('e.g. 430'), '10');
        await user.type(screen.getByPlaceholderText('e.g. 5'), '0');
        const partyInputs = screen.getAllByPlaceholderText('0');
        await user.type(partyInputs[0], '10');
        expect(screen.getByRole('button', { name: /submit result for review/i })).toBeEnabled();
      }
    }

    await user.click(screen.getByRole('button', { name: /submit result for review/i }));

    await waitFor(() => expect(screen.getByText('PUR-9999')).toBeInTheDocument());
    const calls = vi.mocked(fetch).mock.calls.filter(
      ([url, init]) => String(url).endsWith('/trusted-results/submissions') && init?.method === 'POST',
    );
    expect(calls).toHaveLength(1);
    const form = calls[0][1]?.body as FormData;
    expect(form.get('ec8aPhoto')).toBeInstanceOf(Blob);
    expect(form.get('bvasPhoto')).toBeInstanceOf(Blob);
    expect(form.get('capturedAt')).toBeTruthy();
    expect(form.get('bvasCapturedAt')).toBeTruthy();
  });
});

/* ─── 4. Camera button requests a live rear-camera stream ────────────────── */
describe('Camera capture button action', () => {
  it.each(['ec8a', 'bvas'] as const)('clicking %s requests a rear-facing stream', async id => {
    const stop = vi.fn();
    const getUserMedia = vi.fn(async () => ({
      getTracks: () => [{ stop }],
    }) as unknown as MediaStream);
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia },
      geolocation: navigator.geolocation,
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const user = userEvent.setup();
    await renderAndWait();
    await user.selectOptions(screen.getByLabelText(/active election/i), 'elec-001');

    await user.click(screen.getByTestId(`capture-btn-${id}`));
    await waitFor(() => expect(screen.getByTestId(`camera-preview-${id}`)).toBeInTheDocument());
    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
  });
});

/* ─── 5. Election selection required before capture buttons are available ──── */
describe('Election context requirement for capture', () => {
  it('capture buttons are not shown inside a disabled fieldset without an election', async () => {
    await renderAndWait();

    // Buttons exist but their parent fieldset is disabled
    const ec8aBtn = screen.getByTestId('capture-btn-ec8a');
    // The button itself may be inside a disabled fieldset, so it inherits disabled
    // We check the fieldset is disabled via the accredited input
    const accreditedInput = screen.getByPlaceholderText('e.g. 450');
    expect(accreditedInput).toBeDisabled();
    // The capture button is also inside the same fieldset
    expect(ec8aBtn.closest('fieldset')).toBeDisabled();
  });
});

/* ─── 6. Geolocation denial surfaces a recoverable error ─────────────────── */
describe('Geolocation failure handling', () => {
  it('shows a camera/GPS error when geolocation is denied, does not crash', async () => {
    const user = userEvent.setup();

    // Mock geolocation to deny access
    const mockGeolocation = {
      getCurrentPosition: vi.fn((_success, error) => {
        const err = Object.assign(new Error('User denied Geolocation'), {
          code: 1,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        }) as GeolocationPositionError;
        error(err);
      }),
    };
    const getUserMedia = vi.fn(async () => ({
      getTracks: () => [{ stop: vi.fn() }],
    }) as unknown as MediaStream);
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia },
      geolocation: mockGeolocation,
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();

    await renderAndWait();

    // Select election to unlock the fieldset
    const select = screen.getByLabelText(/active election/i);
    await user.selectOptions(select, 'elec-001');

    await user.click(screen.getByTestId('capture-btn-ec8a'));
    const preview = await screen.findByTestId('camera-preview-ec8a');
    Object.defineProperties(preview, {
      videoWidth: { value: 1280, configurable: true },
      videoHeight: { value: 720, configurable: true },
    });
    await user.click(screen.getByTestId('take-photo-ec8a'));

    // The error message should appear
    await waitFor(() => {
      expect(screen.getByText(/location access was denied/i)).toBeInTheDocument();
    });

    // No submission should have been triggered
    const fetchMock = vi.mocked(fetch);
    const submissionCalls = fetchMock.mock.calls.filter(
      ([url]) => typeof url === 'string' && url.includes('/trusted-results/submissions') && !url.includes('/mine'),
    );
    expect(submissionCalls).toHaveLength(0);
  });

  it('clears geolocation error when capture button is clicked again', async () => {
    const user = userEvent.setup();

    let callCount = 0;
    const mockGeolocation = {
      getCurrentPosition: vi.fn((_success, error) => {
        callCount++;
        if (callCount === 1) {
          // First call: deny
          const err = Object.assign(new Error('denied'), { code: 1 }) as unknown as GeolocationPositionError;
          error(err);
        }
        // Second call: left pending (timeout) — we just test that error is cleared on re-click
      }),
    };
    const getUserMedia = vi.fn(async () => ({
      getTracks: () => [{ stop: vi.fn() }],
    }) as unknown as MediaStream);
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia },
      geolocation: mockGeolocation,
    });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();

    await renderAndWait();

    const select = screen.getByLabelText(/active election/i);
    await user.selectOptions(select, 'elec-001');

    await user.click(screen.getByTestId('capture-btn-ec8a'));
    const preview = await screen.findByTestId('camera-preview-ec8a');
    Object.defineProperties(preview, {
      videoWidth: { value: 1280, configurable: true },
      videoHeight: { value: 720, configurable: true },
    });
    await user.click(screen.getByTestId('take-photo-ec8a'));

    await waitFor(() => {
      expect(screen.getByText(/location access was denied/i)).toBeInTheDocument();
    });

    // Click Take photo again — error should clear immediately
    await user.click(screen.getByTestId('take-photo-ec8a'));

    // The error banner should be gone once user retries (clearError on click)
    // (The new geo call is left pending — we just verify the prior error was cleared)
    await waitFor(() => {
      expect(screen.queryByText(/location access was denied/i)).toBeNull();
    });
  });
});
