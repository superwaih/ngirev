'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComparisonResponse } from '@/lib/irev-comparison';

type State = {
  phase: 'loading' | 'ready' | 'error';
  data: ComparisonResponse | null;
};

/** One initial request; subsequent requests are explicitly user-initiated. */
export function useIrevComparison({ enabled = true }: { enabled?: boolean } = {}) {
  const [state, setState] = useState<State>({ phase: 'loading', data: null });
  const activeRequest = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setState({ phase: 'loading', data: null });
    try {
      const response = await fetch('/api/irev-comparison', {
        credentials: 'include',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Public comparison request failed');
      const data: ComparisonResponse = await response.json();
      if (!data?.election?.label || !data.sources?.irev?.detail ||
        !data.sources?.eyewitness?.detail || !Array.isArray(data.records)) {
        throw new Error('Invalid public comparison response');
      }
      if (!controller.signal.aborted) setState({ phase: 'ready', data });
    } catch {
      if (!controller.signal.aborted) setState({ phase: 'error', data: null });
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      activeRequest.current?.abort();
      setState({ phase: 'loading', data: null });
      return;
    }
    void refresh();
    return () => activeRequest.current?.abort();
  }, [refresh]);

  return { ...state, refresh };
}
