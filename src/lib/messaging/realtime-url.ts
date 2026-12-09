export function resolveMessagingRealtimeUrl(
  env: Record<string, string | undefined> = process.env,
) {
  const configured = env.MESSAGING_REALTIME_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      return ['http:', 'https:'].includes(url.protocol) ? url.origin : null;
    } catch {
      return null;
    }
  }
  const developmentDomain = env.REPLIT_DEV_DOMAIN?.trim();
  if (!developmentDomain) return null;
  try {
    return new URL(`https://${developmentDomain}:8080`).origin;
  } catch {
    return null;
  }
}