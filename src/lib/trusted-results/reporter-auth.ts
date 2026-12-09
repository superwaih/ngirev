import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT_COST = 16_384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELISM = 1;
const KEY_BYTES = 64;
const MIN_PASSWORD_LENGTH = 12;

export function normalizeReporterEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function validateReporterEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateReporterPassword(password: unknown): password is string {
  return typeof password === 'string'
    && password.length >= MIN_PASSWORD_LENGTH
    && password.length <= 256;
}

export function hashReporterPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_BYTES, {
    N: SCRYPT_COST,
    r: SCRYPT_BLOCK_SIZE,
    p: SCRYPT_PARALLELISM,
    maxmem: 32 * 1024 * 1024,
  });
  return [
    'scrypt',
    SCRYPT_COST,
    SCRYPT_BLOCK_SIZE,
    SCRYPT_PARALLELISM,
    salt.toString('base64url'),
    hash.toString('base64url'),
  ].join('$');
}

export function verifyReporterPassword(password: string, encoded: string): boolean {
  const [algorithm, rawCost, rawBlockSize, rawParallelism, rawSalt, rawHash, extra] =
    encoded.split('$');
  if (algorithm !== 'scrypt' || extra !== undefined) return false;

  const cost = Number(rawCost);
  const blockSize = Number(rawBlockSize);
  const parallelism = Number(rawParallelism);
  if (
    cost !== SCRYPT_COST
    || blockSize !== SCRYPT_BLOCK_SIZE
    || parallelism !== SCRYPT_PARALLELISM
  ) {
    return false;
  }

  try {
    const salt = Buffer.from(rawSalt, 'base64url');
    const expected = Buffer.from(rawHash, 'base64url');
    if (salt.length !== 16 || expected.length !== KEY_BYTES) return false;
    const actual = scryptSync(password, salt, expected.length, {
      N: cost,
      r: blockSize,
      p: parallelism,
      maxmem: 32 * 1024 * 1024,
    });
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}