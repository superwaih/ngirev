'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

type TrustedRole = 'eyewitness' | 'administrator' | 'super-admin';

interface SessionResponse {
  role?: TrustedRole;
}

export async function clearTrustedSession(): Promise<void> {
  await fetch('/api/trusted-results/session', {
    method: 'DELETE',
    credentials: 'include',
  }).catch(() => undefined);
}

export default function TrustedPortalGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: readonly TrustedRole[];
  children: React.ReactNode;
}) {
  const { replace } = useRouter();
  const [authorised, setAuthorised] = useState(false);
  const allowedRoleKey = allowedRoles.join('|');

  useEffect(() => {
    const controller = new AbortController();

    async function verifySession() {
      try {
        const response = await fetch('/api/trusted-results/session', {
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
        });
        const session = response.ok
          ? await response.json() as SessionResponse
          : null;

        if (!session?.role || !allowedRoleKey.split('|').includes(session.role)) {
          replace('/admin-login');
          return;
        }

        setAuthorised(true);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          replace('/admin-login');
        }
      }
    }

    void verifySession();
    return () => controller.abort();
  }, [allowedRoleKey, replace]);

  if (!authorised) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={18} className="animate-spin" />
          Checking administrator session…
        </div>
      </div>
    );
  }

  return children;
}