import { createRequire } from 'node:module';

export const AGORA_TOKEN_TTL_SECONDS = 600;
const require = createRequire(import.meta.url);
const { RtcTokenBuilder, Role } = require('agora-token/src/RtcTokenBuilder') as {
  RtcTokenBuilder: {
    buildTokenWithUid(
      appId: string,
      certificate: string,
      channel: string,
      uid: number,
      role: number,
      privilegeExpiredTs: number,
    ): string;
  };
  Role: { PUBLISHER: number };
};

export function buildAgoraPublisherToken({
  appId,
  certificate,
  channel,
  uid,
  nowSeconds = Math.floor(Date.now() / 1000),
}: {
  appId: string;
  certificate: string;
  channel: string;
  uid: number;
  nowSeconds?: number;
}) {
  if (!/^[0-9a-f]{32}$/i.test(appId) || !/^[0-9a-f]{32}$/i.test(certificate)) {
    throw new Error('Agora credentials are invalid');
  }
  const expiresAt = nowSeconds + AGORA_TOKEN_TTL_SECONDS;
  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    certificate,
    channel,
    uid,
    Role.PUBLISHER,
    expiresAt,
  );
  if (!token) throw new Error('Agora token generation failed');
  return {
    token,
    expiresAt,
  };
}