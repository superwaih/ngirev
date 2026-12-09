import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import IncidentReportsPage from './IncidentReportsPage';

const session = {
  userId: 'reporter-1',
  role: 'eyewitness',
  displayName: 'Field Reporter',
};

const assignedElection = {
  id: 'election-live',
  name: 'Live Governorship Election',
  type: 'Governorship',
  electionDate: '2026-08-08',
  state: 'Ekiti',
  status: 'active',
  pollingUnits: [{
    id: 'pu-assigned',
    code: 'PU-001',
    name: 'Community School',
    ward: 'Central Ward',
    lga: 'Ado Ekiti',
    state: 'Ekiti',
  }],
};

const unassignedElection = {
  ...assignedElection,
  id: 'election-unassigned',
  name: 'Unassigned Election',
  pollingUnits: [],
  isAssigned: false,
};

function response(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function installFetch(elections = [assignedElection], incidents: unknown[] = []) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/trusted-results/session')) return response(session);
    if (url.includes('/trusted-results/elections?status=active')) return response({ elections });
    if (url.includes('/trusted-results/incidents?mine=1')) return response({ incidents });
    if (url.endsWith('/trusted-results/incidents') && init?.method === 'POST') {
      return response({ id: 'server-incident-id', status: 'pending' }, 201);
    }
    return response({ error: 'Not found' }, 404);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function renderReady(elections = [assignedElection], incidents: unknown[] = []) {
  const fetchMock = installFetch(elections, incidents);
  render(<IncidentReportsPage />);
  await screen.findByLabelText(/active election/i);
  if (elections.length > 0) {
    await screen.findByRole('option', { name: new RegExp(elections[0].name, 'i') });
  }
  return fetchMock;
}

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: vi.fn(() => 'blob:captured-photo'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: vi.fn(),
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('IncidentReportsPage live evidence flow', () => {
  it('contains no gallery or file picker and requires an exact rear camera', async () => {
    const getUserMedia = vi.fn(async () => ({
      getTracks: () => [{ stop: vi.fn() }],
    }));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });
    await renderReady();
    await userEvent.selectOptions(screen.getByLabelText(/active election/i), assignedElection.id);

    expect(document.querySelector('input[type="file"]')).toBeNull();
    await userEvent.click(screen.getByTestId('capture-photo'));

    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { exact: 'environment' } },
      audio: false,
    });
    expect(await screen.findByTestId('camera-preview')).toBeInTheDocument();
  });

  it('obtains high-accuracy geolocation at the shutter and creates a capture', async () => {
    const stop = vi.fn();
    const callOrder: string[] = [];
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop }] })) },
    });
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      callOrder.push('geolocation');
      success({
      coords: {
        latitude: 7.621,
        longitude: 5.221,
        accuracy: 4,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      },
      timestamp: Date.now(),
      toJSON: () => ({}),
      });
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(() => callOrder.push('drawImage')),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => {
      callback(new Blob(['jpeg'], { type: 'image/jpeg' }));
    });

    await renderReady();
    await userEvent.selectOptions(screen.getByLabelText(/active election/i), assignedElection.id);
    await userEvent.click(screen.getByTestId('capture-photo'));
    const video = await screen.findByTestId('camera-preview');
    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 800 });
    Object.defineProperty(video, 'videoHeight', { configurable: true, value: 600 });
    await userEvent.click(screen.getByTestId('camera-shutter'));

    await screen.findByText(/device GPS captured with photo/i);
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
    expect(callOrder).toEqual(['drawImage', 'geolocation']);
    expect(stop).toHaveBeenCalled();
  });

  it('submits the backend multipart field names and displays the server id', async () => {
    const locationTimestamp = Date.now();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: vi.fn() }] })) },
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (success: PositionCallback) => success({
        coords: {
          latitude: 7.6, longitude: 5.2, accuracy: 3, altitude: null,
          altitudeAccuracy: null, heading: null, speed: null, toJSON: () => ({}),
        },
        timestamp: locationTimestamp,
        toJSON: () => ({}),
      }) },
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => callback(new Blob(['jpeg'], { type: 'image/jpeg' })));
    const fetchMock = await renderReady();
    await userEvent.selectOptions(screen.getByLabelText(/active election/i), assignedElection.id);
    await userEvent.selectOptions(screen.getByLabelText(/incident category/i), 'violence');
    await userEvent.type(screen.getByLabelText(/concise title/i), 'Incident at entrance');
    await userEvent.type(screen.getByLabelText(/detailed description/i), 'Security personnel intervened at the polling unit entrance.');
    await userEvent.click(screen.getByTestId('capture-photo'));
    const video = await screen.findByTestId('camera-preview');
    Object.defineProperty(video, 'videoWidth', { configurable: true, value: 800 });
    Object.defineProperty(video, 'videoHeight', { configurable: true, value: 600 });
    await userEvent.click(screen.getByTestId('camera-shutter'));
    await screen.findByText(/device GPS captured with photo/i);
    await userEvent.click(screen.getByRole('button', { name: /submit incident report/i }));

    await screen.findByText(/server-incident-id/);
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    const form = post?.[1]?.body as FormData;
    expect(Object.fromEntries(form.entries())).toMatchObject({
      electionId: assignedElection.id,
      pollingUnitId: 'pu-assigned',
      category: 'violence',
      severity: 'medium',
      title: 'Incident at entrance',
      latitude: '7.6',
      longitude: '5.2',
      accuracy: '3',
      locationCapturedAt: new Date(locationTimestamp).toISOString(),
    });
    expect(form.get('photo')).toBeInstanceOf(Blob);
  });

  it('renders the live incidents feed without seeded records', async () => {
    const incident = {
      id: 'live-api-report',
      category: 'equipment_failure',
      severity: 'high',
      title: 'BVAS stopped responding',
      description: 'The assigned BVAS unit stopped responding during accreditation.',
      status: 'rejected',
      election: { id: assignedElection.id, name: assignedElection.name, type: assignedElection.type },
      pollingUnit: assignedElection.pollingUnits[0],
      capturedAt: '2026-08-08T09:30:00.000Z',
      latitude: 7.62,
      longitude: 5.22,
      accuracy: 5,
      evidence: [{ id: 'media-live', url: '/api/trusted-results/incidents/media/media-live' }],
      reviewReason: 'The image was too dark to verify.',
      createdAt: '2026-08-08T09:31:00.000Z',
    };
    await renderReady([assignedElection], [incident]);
    await userEvent.click(screen.getByRole('button', { name: /my reports/i }));

    expect(await screen.findByText('BVAS stopped responding')).toBeInTheDocument();
    expect(screen.getByText('live-api-report')).toBeInTheDocument();
    expect(screen.getByText(/image was too dark/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Evidence for BVAS/i })).toHaveAttribute('src', incident.evidence[0].url);
    expect(screen.queryByText(/INC-0038|Party agent altercation/i)).toBeNull();
  });

  it('shows unassigned elections but keeps all report fields locked', async () => {
    await renderReady([unassignedElection]);
    await userEvent.selectOptions(screen.getByLabelText(/active election/i), unassignedElection.id);

    expect(screen.getByText(/Awaiting polling-unit assignment/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/incident category/i)).toBeDisabled();
    expect(screen.getByTestId('capture-photo')).toBeDisabled();
    expect(screen.getByRole('button', { name: /submit incident report/i })).toBeDisabled();
  });
});