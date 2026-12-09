import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { hashReporterPassword } from '@/lib/trusted-results/reporter-auth';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query: mocks.query }),
}));

import { POST } from './route';

function request(body: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/trusted-results/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('trusted-results session issuance', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    vi.stubEnv('NODE_ENV', 'production');
    delete process.env.TRUSTED_RESULTS_DEMO_BOOTSTRAP;
    process.env.SESSION_SECRET = 'test-session-secret-with-more-than-32-characters';
    process.env.TRUSTED_RESULTS_ADMIN_PASSWORD = 'server-password';
    process.env.TRUSTED_RESULTS_ADMIN_ACCESS_KEY = 'SERVERKEY';
    process.env.TRUSTED_RESULTS_ADMIN_EMAIL = 'admin@example.test';
    process.env.TRUSTED_RESULTS_SUPER_ADMIN_PASSWORD = 'super-password';
    process.env.TRUSTED_RESULTS_SUPER_ADMIN_ACCESS_KEY = 'SUPERKEY';
    process.env.TRUSTED_RESULTS_SUPER_ADMIN_EMAIL = 'super@example.test';
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete process.env.TRUSTED_RESULTS_ADMIN_PASSWORD;
    delete process.env.TRUSTED_RESULTS_ADMIN_ACCESS_KEY;
    delete process.env.TRUSTED_RESULTS_ADMIN_EMAIL;
    delete process.env.TRUSTED_RESULTS_SUPER_ADMIN_PASSWORD;
    delete process.env.TRUSTED_RESULTS_SUPER_ADMIN_ACCESS_KEY;
    delete process.env.TRUSTED_RESULTS_SUPER_ADMIN_EMAIL;
  });

  it.each([
    {},
    { role: 'eyewitness' },
    { role: 'eyewitness', demo: true },
  ])('does not mint an anonymous production eyewitness cookie for %o', async body => {
    const response = await POST(request(body));
    expect([400, 401]).toContain(response.status);
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('allows the fixed demo eyewitness only behind the explicit development gate', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    process.env.TRUSTED_RESULTS_DEMO_BOOTSTRAP = 'true';
    const response = await POST(request({ role: 'eyewitness', demo: true }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      role: 'eyewitness',
      userId: '00000000-0000-0000-0000-000000000001',
    });
    expect(response.headers.get('set-cookie')).toContain('tr_session=');
  });

  it('issues a unique eyewitness cookie only for an approved reporter password', async () => {
    const password = 'unique-reporter-password';
    mocks.query.mockResolvedValueOnce({
      rows: [{
        id: '11111111-1111-4111-8111-111111111111',
        display_name: 'Amina Reporter',
        password_hash: hashReporterPassword(password),
      }],
    });
    const response = await POST(request({
      role: 'eyewitness',
      email: 'amina@example.test',
      password,
    }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      role: 'eyewitness',
      userId: '11111111-1111-4111-8111-111111111111',
      displayName: 'Amina Reporter',
    });
    expect(response.headers.get('set-cookie')).toContain('tr_session=');
  });

  it('does not issue a cookie for an unknown, suspended, or wrong-password reporter', async () => {
    mocks.query.mockResolvedValueOnce({ rows: [] });
    const response = await POST(request({
      role: 'eyewitness',
      email: 'blocked@example.test',
      password: 'wrong-password-long-enough',
    }));
    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it.each(['administrator', 'super-admin'])(
    'does not mint a %s cookie from a caller-selected role',
    async role => {
      const response = await POST(request({ role }));
      expect(response.status).toBe(401);
      expect(response.headers.get('set-cookie')).toBeNull();
    },
  );

  it('fails closed when administrator credentials are not configured', async () => {
    delete process.env.TRUSTED_RESULTS_ADMIN_PASSWORD;
    delete process.env.TRUSTED_RESULTS_ADMIN_ACCESS_KEY;
    const response = await POST(request({
      role: 'administrator',
      email: 'admin@example.test',
      password: 'anything',
      accessKey: 'anything',
    }));
    expect(response.status).toBe(503);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('does not let administrator credentials mint a super-admin cookie', async () => {
    const response = await POST(request({
      role: 'super-admin',
      email: 'admin@example.test',
      password: 'server-password',
      accessKey: 'SERVERKEY',
    }));
    expect(response.status).toBe(401);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('issues a privileged cookie only after role-specific credential verification', async () => {
    const response = await POST(request({
      role: 'super-admin',
      email: 'super@example.test',
      password: 'super-password',
      accessKey: 'SUPERKEY',
    }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ role: 'super-admin' });
    expect(response.headers.get('set-cookie')).toContain('tr_session=');
  });
});