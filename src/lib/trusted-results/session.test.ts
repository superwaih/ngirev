// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  COOKIE_NAME,
  DEMO_USERS,
  encodeSession,
  getSession,
  type SessionPayload,
} from './session';

function requestWith(payload: SessionPayload) {
  const token = encodeSession(payload);
  return new NextRequest('http://localhost/api/trusted-results/wallet', {
    headers: { cookie: `${COOKIE_NAME}=${token}` },
  });
}

describe('trusted-results session validation', () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = 'test-session-secret-with-more-than-32-characters';
    vi.stubEnv('NODE_ENV', 'production');
    delete process.env.TRUSTED_RESULTS_DEMO_BOOTSTRAP;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects the legacy shared demo identity in production', () => {
    expect(getSession(requestWith({
      ...DEMO_USERS.eyewitness,
      issuedAt: Math.floor(Date.now() / 1000),
    }))).toBeNull();
  });

  it('rejects demo-marked cookies outside the explicit development gate', () => {
    expect(getSession(requestWith({
      ...DEMO_USERS.eyewitness,
      issuedAt: Math.floor(Date.now() / 1000),
      isDemo: true,
    }))).toBeNull();
  });

  it('accepts a demo-marked cookie only while the explicit development gate is active', () => {
    vi.stubEnv('NODE_ENV', 'development');
    process.env.TRUSTED_RESULTS_DEMO_BOOTSTRAP = 'true';
    expect(getSession(requestWith({
      ...DEMO_USERS.eyewitness,
      issuedAt: Math.floor(Date.now() / 1000),
      isDemo: true,
    }))).toMatchObject({
      role: 'eyewitness',
      userId: DEMO_USERS.eyewitness.userId,
      isDemo: true,
    });
  });

  it('rejects future-dated cookies instead of extending their lifetime', () => {
    expect(getSession(requestWith({
      userId: '11111111-1111-4111-8111-111111111111',
      role: 'eyewitness',
      displayName: 'Future Reporter',
      issuedAt: Math.floor(Date.now() / 1000) + 120,
    }))).toBeNull();
  });
});