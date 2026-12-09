import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { unconnectedComparison } from '@/lib/irev-comparison';
import { useIrevComparison } from './use-irev-comparison';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('public comparison request gating', () => {
  it('never requests or refreshes when disabled; enabling requests only the public endpoint', async () => {
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => unconnectedComparison() });
    vi.stubGlobal('fetch', request);
    const { result, rerender } = renderHook(({ enabled }) => useIrevComparison({ enabled }), { initialProps: { enabled: false } });
    await act(async () => { await result.current.refresh(); });
    expect(request).not.toHaveBeenCalled();
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.phase).toBe('ready'));
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('/api/irev-comparison', expect.objectContaining({ credentials: 'include', cache: 'no-store' }));
    rerender({ enabled: false });
    expect(result.current.data).toBeNull();
    await act(async () => { await result.current.refresh(); });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('aborts and discards a late live response when demo is selected', async () => {
    let resolveRequest!: (response: unknown) => void;
    let signal!: AbortSignal;
    vi.stubGlobal('fetch', vi.fn((_url, options) => {
      signal = options.signal;
      return new Promise(resolve => { resolveRequest = resolve; });
    }));
    const { result, rerender } = renderHook(({ enabled }) => useIrevComparison({ enabled }), { initialProps: { enabled: true } });
    rerender({ enabled: false });
    expect(signal.aborted).toBe(true);
    await act(async () => {
      resolveRequest({ ok: true, json: async () => unconnectedComparison() });
    });
    expect(result.current.data).toBeNull();
    expect(result.current.phase).not.toBe('ready');
  });
});
