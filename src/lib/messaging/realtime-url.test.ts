import { describe, expect, it } from 'vitest';
import { resolveMessagingRealtimeUrl } from './realtime-url';

describe('messaging realtime URL', () => {
  it('uses the explicitly configured deployment endpoint', () => {
    expect(resolveMessagingRealtimeUrl({
      MESSAGING_REALTIME_URL: 'https://messages.example.org',
      REPLIT_DEV_DOMAIN: 'ignored.replit.dev',
    })).toBe('https://messages.example.org');
  });

  it('derives the browser-accessible Replit development port', () => {
    expect(resolveMessagingRealtimeUrl({
      MESSAGING_REALTIME_URL: undefined,
      REPLIT_DEV_DOMAIN: 'example.replit.dev',
    })).toBe('https://example.replit.dev:8080');
  });

  it('fails closed for missing or unsafe endpoints', () => {
    expect(resolveMessagingRealtimeUrl({
      MESSAGING_REALTIME_URL: 'javascript:alert(1)',
      REPLIT_DEV_DOMAIN: undefined,
    })).toBeNull();
    expect(resolveMessagingRealtimeUrl({
      MESSAGING_REALTIME_URL: undefined,
      REPLIT_DEV_DOMAIN: undefined,
    })).toBeNull();
  });
});