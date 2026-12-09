import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST } from './route';

describe('subscriber registration geography', () => {
  it('rejects a self-claimed National messaging scope', async () => {
    const response = await POST(new NextRequest('http://localhost/api/platform-auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email: 'national-scope@example.invalid',
        password: 'Strong-Test-Password-123!',
        displayName: 'National Scope',
        state: 'National',
      }),
      headers: { 'content-type': 'application/json' },
    }));
    expect(response.status).toBe(400);
  });
});