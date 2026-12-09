import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ElectionsView from './ElectionsView';

let pathname = '/super-admin/elections';
vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
}));

const election = {
  id: 'EL-2026-GOV-LA',
  name: 'Lagos State Governorship 2026',
  type: 'Governorship',
  electionDate: '2026-02-15',
  state: 'Lagos',
  status: 'active',
  pollingUnitCount: 1,
  pollingUnits: [],
};

const coverageCatalog = {
  source: 'INEC polling-unit register',
  national: {
    name: 'National',
    stateCount: 37,
    pollingUnitCount: 176846,
    registeredVoters: 93469008,
  },
  states: [
    {
      id: '24',
      name: 'Lagos',
      pollingUnitCount: 13325,
      registeredVoters: 7060195,
    },
    {
      id: '25',
      name: 'Nasarawa',
      pollingUnitCount: 3699,
      registeredVoters: 1895755,
    },
  ],
};

const constituencyCatalog = {
  constituencies: [
    {
      id: 'SC/04/AB',
      code: 'SC/04/AB',
      name: 'AROCHUKWU',
      state: 'Abia',
      level: 'state_assembly',
      membershipStatus: 'resolved',
      pollingUnitCount: 212,
    },
    {
      id: 'FC/253/NW',
      code: 'FC/253/NW',
      name: 'Awe/Doma/Keana',
      state: 'Nasarawa',
      level: 'federal',
      membershipStatus: 'resolved',
      pollingUnitCount: 519,
    },
  ],
};

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('ElectionsView server contract', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    pathname = '/super-admin/elections';
    fetchMock.mockReset();
    fetchMock.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/session')) return Promise.resolve(response({ ok: true }));
      if (url.endsWith('/elections/coverage')) return Promise.resolve(response(coverageCatalog));
      if (url.includes('/constituencies')) return Promise.resolve(response(constituencyCatalog));
      if (url.includes('/elections') && init?.method === 'POST') {
        return Promise.resolve(response({ id: 'EL-NEW' }, 201));
      }
      if (url.includes('/elections')) return Promise.resolve(response({ elections: [election] }));
      return Promise.resolve(response({}));
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses the existing authenticated admin session and renders the election envelope', async () => {
    render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    const sessionCall = fetchMock.mock.calls.find(call => String(call[0]).endsWith('/session'));
    expect(sessionCall).toBeUndefined();
    expect(screen.getAllByText(election.id).length).toBeGreaterThan(0);
  });

  it('never mints an administrator session from the administrator route', async () => {
    pathname = '/administrator/elections';
    render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    const sessionCall = fetchMock.mock.calls.find(call => String(call[0]).endsWith('/session'));
    expect(sessionCall).toBeUndefined();
  });

  it('states that election scope is server-managed', async () => {
    render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    expect(screen.getByText(/managed server-side/i)).toBeInTheDocument();
    expect(screen.queryByText(/browser-only simulation/i)).not.toBeInTheDocument();
  });

  it('opens the server-backed election form with state polling-unit coverage', async () => {
    render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /add new election/i }));
    expect(screen.getAllByText(/controls eyewitness gating/i).length).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText(/PU001\/001\/001/)).not.toBeInTheDocument();
    expect(screen.getByText(/select a state above/i)).toBeInTheDocument();
  });

  it('submits complete state coverage for a governorship election', async () => {
    const { container } = render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /add new election/i }));
    fireEvent.change(screen.getByPlaceholderText(/Lagos State Governorship 2026/i), {
      target: { value: 'Lagos Governorship 2027' },
    });
    fireEvent.change(screen.getByDisplayValue('Select state / jurisdiction…'), {
      target: { value: 'Lagos' },
    });
    expect(screen.getByText(/13,325 polling units selected/i)).toBeInTheDocument();
    fireEvent.change(container.querySelector('input[type="date"]')!, {
      target: { value: '2027-03-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create election/i }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
      expect(call).toBeTruthy();
      expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
        type: 'Governorship',
        state: 'Lagos',
        polling_unit_coverage: { mode: 'state', state: 'Lagos' },
      });
    });
  });

  it('selects every state only for a Presidential election', async () => {
    const { container } = render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /add new election/i }));
    fireEvent.change(screen.getByDisplayValue('Governorship'), {
      target: { value: 'Presidential' },
    });
    expect(screen.getByDisplayValue('National')).toBeInTheDocument();
    expect(screen.getByText(/176,846 polling units selected/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Lagos State Governorship 2026/i), {
      target: { value: 'Presidential Election 2027' },
    });
    fireEvent.change(container.querySelector('input[type="date"]')!, {
      target: { value: '2027-02-27' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create election/i }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
      expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
        type: 'Presidential',
        state: 'National',
        polling_unit_coverage: { mode: 'national' },
      });
    });
  });

  it('creates a State Assembly election from one verified official constituency', async () => {
    const { container } = render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /add new election/i }));
    fireEvent.change(screen.getByDisplayValue('Governorship'), {
      target: { value: 'State Assembly' },
    });
    fireEvent.change(screen.getByDisplayValue('Select state / jurisdiction…'), {
      target: { value: 'Abia' },
    });
    fireEvent.change(screen.getByDisplayValue('Select constituency…'), {
      target: { value: 'SC/04/AB' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Lagos State Governorship 2026/i), {
      target: { value: 'Arochukwu State Constituency Election 2027' },
    });
    fireEvent.change(container.querySelector('input[type="date"]')!, {
      target: { value: '2027-02-27' },
    });
    expect(screen.getByText(/212 polling units selected · 2023 boundaries reused for 2027/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /create election/i }));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
      expect(JSON.parse(String(call?.[1]?.body))).toMatchObject({
        type: 'State Assembly',
        state: 'Abia',
        polling_unit_coverage: {
          mode: 'constituency',
          constituency_id: 'SC/04/AB',
        },
      });
    });
  });

  it('discovers and selects a canonical Nasarawa federal constituency', async () => {
    render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /add new election/i }));
    fireEvent.change(screen.getByDisplayValue('Governorship'), {
      target: { value: 'House of Reps' },
    });
    fireEvent.change(screen.getByDisplayValue('Select state / jurisdiction…'), {
      target: { value: 'Nasarawa' },
    });
    const constituencySelect = screen.getByDisplayValue('Select constituency…');
    fireEvent.change(constituencySelect, {
      target: { value: 'FC/253/NW' },
    });
    expect(screen.getByText(/519 polling units selected · 2023 boundaries reused for 2027/i)).toBeInTheDocument();
    expect((constituencySelect as HTMLSelectElement).value).toBe('FC/253/NW');
  });

  it('preserves existing polling-unit coverage when editing ordinary details', async () => {
    render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByTitle('Edit')[0]);
    expect(screen.getByText(/1 polling units are currently attached/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
      expect(call).toBeTruthy();
      expect(JSON.parse(String(call?.[1]?.body))).not.toHaveProperty('polling_unit_coverage');
    });
  });

  it('explains how to recover when the active session lacks election permission', async () => {
    fetchMock.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/elections/coverage')) return Promise.resolve(response(coverageCatalog));
      if (url.includes('/elections') && init?.method === 'POST') {
        return Promise.resolve(response({ error: 'Forbidden' }, 403));
      }
      if (url.includes('/elections')) return Promise.resolve(response({ elections: [election] }));
      return Promise.resolve(response({}));
    });

    const { container } = render(<ElectionsView />);
    await waitFor(() => expect(screen.getAllByText(election.name).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /add new election/i }));
    fireEvent.change(screen.getByPlaceholderText(/Lagos State Governorship 2026/i), {
      target: { value: 'Test Governorship Election' },
    });
    fireEvent.change(screen.getByDisplayValue('Select state / jurisdiction…'), {
      target: { value: 'Lagos' },
    });
    fireEvent.change(container.querySelector('input[type="date"]')!, {
      target: { value: '2026-10-10' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create election/i }));

    expect(await screen.findByText(/sign in again as an Administrator or Super Admin/i)).toBeInTheDocument();
  });
});