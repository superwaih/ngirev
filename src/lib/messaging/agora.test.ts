import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import {
  AGORA_TOKEN_TTL_SECONDS,
  buildAgoraPublisherToken,
} from './agora';

const require = createRequire(import.meta.url);
const { AccessToken, priviledges } = require('agora-token/src/AccessToken') as {
  AccessToken: new () => {
    messages: Record<number, number>;
    fromString(token: string): boolean;
  };
  priviledges: Record<string, number>;
};

describe('Agora token expiry contract', () => {
  it('encodes an absolute ten-minute join and publisher expiry', () => {
    const nowSeconds = 1_800_000_000;
    const result = buildAgoraPublisherToken({
      appId: 'a'.repeat(32),
      certificate: 'b'.repeat(32),
      channel: 'test-channel',
      uid: 12345,
      nowSeconds,
    });
    const decoded = new AccessToken();
    expect(decoded.fromString(result.token)).not.toBe(false);
    const expectedExpiry = nowSeconds + AGORA_TOKEN_TTL_SECONDS;
    expect(decoded.messages[priviledges.kJoinChannel]).toBe(expectedExpiry);
    expect(decoded.messages[priviledges.kPublishAudioStream]).toBe(expectedExpiry);
    expect(decoded.messages[priviledges.kPublishVideoStream]).toBe(expectedExpiry);
    expect(decoded.messages[priviledges.kPublishDataStream]).toBe(expectedExpiry);
    expect(result.expiresAt).toBe(expectedExpiry);
    expect(result.token.length).toBeGreaterThan(100);
  });
});