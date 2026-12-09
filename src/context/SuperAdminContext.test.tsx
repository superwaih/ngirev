import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { PAYMENT_GATEWAYS } from '@/data/superAdminMock';
import {
  GATEWAY_SEED_VERSION,
  SUPER_ADMIN_STORAGE_KEY,
  SuperAdminProvider,
  useSuperAdmin,
} from './SuperAdminContext';

function GatewayProbe() {
  const { gatewaySeedVersion, gateways } = useSuperAdmin();

  return (
    <>
      <output data-testid="gateway-seed-version">{gatewaySeedVersion}</output>
      <output data-testid="gateway-ids">{JSON.stringify(gateways.map(gateway => gateway.id))}</output>
    </>
  );
}

function renderProvider() {
  return render(
    <SuperAdminProvider>
      <GatewayProbe />
    </SuperAdminProvider>,
  );
}

function renderedGatewayIds(): string[] {
  return JSON.parse(screen.getByTestId('gateway-ids').textContent ?? '[]');
}

function persistedState(): { gatewaySeedVersion?: number; gateways?: Array<{ id: string }> } {
  return JSON.parse(window.localStorage.getItem(SUPER_ADMIN_STORAGE_KEY) ?? '{}');
}

describe('SuperAdminProvider gateway seed migration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('adds PG-09 exactly once to a persisted blob without a seed version', async () => {
    const legacyGateways = PAYMENT_GATEWAYS.filter(gateway => gateway.id !== 'PG-09');
    window.localStorage.setItem(
      SUPER_ADMIN_STORAGE_KEY,
      JSON.stringify({ gateways: legacyGateways }),
    );

    const firstLoad = renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('gateway-seed-version')).toHaveTextContent(
        String(GATEWAY_SEED_VERSION),
      );
      expect(renderedGatewayIds().filter(id => id === 'PG-09')).toHaveLength(1);
      expect(persistedState().gateways?.filter(gateway => gateway.id === 'PG-09')).toHaveLength(1);
    });

    firstLoad.unmount();
    renderProvider();

    await waitFor(() => {
      expect(renderedGatewayIds().filter(id => id === 'PG-09')).toHaveLength(1);
      expect(persistedState().gateways?.filter(gateway => gateway.id === 'PG-09')).toHaveLength(1);
    });
  });

  it('does not restore a seeded gateway deleted at the current seed version', async () => {
    const gatewaysAfterAdminDeletion = PAYMENT_GATEWAYS.filter(gateway => gateway.id !== 'PG-09');
    window.localStorage.setItem(
      SUPER_ADMIN_STORAGE_KEY,
      JSON.stringify({
        gatewaySeedVersion: GATEWAY_SEED_VERSION,
        gateways: gatewaysAfterAdminDeletion,
      }),
    );

    renderProvider();

    await waitFor(() => {
      expect(screen.getByTestId('gateway-seed-version')).toHaveTextContent(
        String(GATEWAY_SEED_VERSION),
      );
      expect(renderedGatewayIds()).not.toContain('PG-09');
      expect(persistedState().gateways?.map(gateway => gateway.id)).not.toContain('PG-09');
    });
  });
});
