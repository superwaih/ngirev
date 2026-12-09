import { describe, expect, it } from 'vitest';
import { getSRParty, SR_PARTIES, srRoleRoute } from './party';

describe('situation-room organisation branding', () => {
  it('registers JDPC with its own route, logo, and four coordinator roles', () => {
    const jdpc = getSRParty('jdpc');

    expect(jdpc.name).toBe('Catholic Secretariat of Nigeria – JDPC');
    expect(jdpc.basePath).toBe('/jdpc-situation-room');
    expect(jdpc.logoSrc).toBe('/organizations/csn-jdpc-logo.jpg');
    expect(jdpc.allowedRoleIds).toEqual(['national', 'state', 'lga', 'ward']);
    expect(srRoleRoute('jdpc', 'state')).toBe('/jdpc-situation-room/state');
  });

  it('preserves the existing OK Movement and ADC route families', () => {
    expect(SR_PARTIES.ok.basePath).toBe('/situation-room');
    expect(SR_PARTIES.adc.basePath).toBe('/adc-situation-room');
    expect(SR_PARTIES.ok.allowedRoleIds).toBeUndefined();
    expect(SR_PARTIES.adc.allowedRoleIds).toBeUndefined();
  });
});