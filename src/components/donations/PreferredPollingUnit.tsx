'use client';

import { useEffect, useState } from 'react';
import type { DonationsMapResponse } from '@/lib/donations-map-types';

/** A preference, never a reservation or a successful reporter application. */
export default function PreferredPollingUnit({ code }: { code: string }) {
  const [data, setData] = useState<DonationsMapResponse | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError(false);
    if (!/^\d{2}-\d{2}-\d{2}-\d{3}$/.test(code)) { setError(true); return; }
    fetch(`/api/donations-map?pu=${encodeURIComponent(code)}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Unknown unit'); return response.json(); })
      .then((response: DonationsMapResponse) => {
        if (controller.signal.aborted) return;
        if (!response.geography.items.some(item => item.id === code)) throw new Error('Unknown unit');
        setData(response);
        // Only non-private geographic preference is retained for this tab.
        try { sessionStorage.setItem('ng-eyewitness-preferred-pu', JSON.stringify({ code, selection: response.geography.selection })); } catch { /* Storage can be disabled; URL still retains the preference. */ }
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [code, attempt]);
  const unit = data?.geography.items.find(item => item.id === code);
  return <section className="rounded-xl border border-default bg-surface p-4 mb-5 text-sm" aria-label="Preferred polling unit">
    <h2 className="font-semibold text-primary">Your selected polling unit</h2>
    {error ? <p role="alert" className="text-muted">This polling unit could not be verified.
      {' '}<button type="button" className="text-accent underline" onClick={() => setAttempt(value => value + 1)}>Retry</button>
      {' '}<a href="/donations#coverage-map" className="text-accent underline">Choose another unit</a></p> :
      unit ? <><p className="text-primary mt-2">{unit.name} · {unit.id}</p>
        <p className="text-muted text-xs mt-1">{[data!.geography.selection.ward, data!.geography.selection.lga, data!.geography.selection.state].filter(Boolean).join(' / ')}</p>
        <p className="text-muted text-xs mt-2">This is a location preference only. Eyewitness registration is not yet available; no application has been submitted and no place has been reserved.</p>
        <a href="/donations#coverage-map" className="text-accent text-xs underline">Choose a different polling unit</a></> :
        <p role="status" className="text-muted mt-2">Checking polling-unit details…</p>}
  </section>;
}
