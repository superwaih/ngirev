/* ─── Polling-unit watchlist data ─────────────────────────────────────────────
   Shared between the subscriber Settings ("Followed Area" tab, where units are
   added/removed) and the subscriber Dashboard ("Following" + "Your Watchlist").
   The watchlist itself is persisted to localStorage under WATCHLIST_KEY as an
   array of PU ids.

   States → LGAs → Wards where elections are holding. In production this comes
   from the INEC delimitation API; here it is generated deterministically so the
   server and client render identical markup (no hydration mismatch — no Date or
   Math.random). The id / naming scheme matches the Polling Units page so a
   watchlisted unit is the same unit everywhere in the app. */

export const WATCHLIST_KEY = 'ng-pu-watchlist';

export interface WatchPU { id: string; name: string; state: string; lga: string; ward: string; }

export const WATCH_REGIONS: { state: string; lgas: { lga: string; wards: string[] }[] }[] = [
  { state: 'Lagos', lgas: [
    { lga: 'Ikeja',     wards: ['Ward 05 – Ikeja North', 'Ward 06 – Ikeja South', 'Ward 07 – Anthony'] },
    { lga: 'Eti-Osa',   wards: ['Ward 02 – Victoria Island', 'Ward 03 – Lekki Phase 1'] },
    { lga: 'Surulere',  wards: ['Ward 04 – Aguda', 'Ward 08 – Itire'] },
  ] },
  { state: 'FCT – Abuja', lgas: [
    { lga: 'Abuja Municipal', wards: ['Ward 01 – Garki', 'Ward 04 – Wuse', 'Ward 09 – Gwarinpa'] },
    { lga: 'Bwari',           wards: ['Ward 02 – Kubwa', 'Ward 05 – Dutse'] },
  ] },
  { state: 'Rivers', lgas: [
    { lga: 'Port Harcourt', wards: ['Ward 08 – Diobu', 'Ward 09 – Old GRA', 'Ward 12 – Mile 3'] },
    { lga: 'Obio/Akpor',    wards: ['Ward 03 – Rumuokoro', 'Ward 06 – Rumuola'] },
  ] },
  { state: 'Kano', lgas: [
    { lga: 'Nassarawa', wards: ['Ward 01 – Tarauni', 'Ward 02 – Gama'] },
    { lga: 'Fagge',     wards: ['Ward 03 – Sabon Gari', 'Ward 05 – Fagge D2'] },
  ] },
  { state: 'Oyo', lgas: [
    { lga: 'Ibadan North',      wards: ['Ward 05 – Bodija', 'Ward 06 – Agodi'] },
    { lga: 'Ibadan South-West', wards: ['Ward 02 – Ring Road', 'Ward 07 – Oluyole'] },
  ] },
];

const WATCH_PU_SUFFIX = ['Primary School', 'Town Hall', 'Community Centre', 'Model College', 'Civic Hall', 'Open Space'];

function watchWardShort(ward: string) {
  const i = ward.indexOf('–');
  return i >= 0 ? ward.slice(i + 1).trim() : ward;
}

export const WATCH_PUS: WatchPU[] = [];
(() => {
  let pu = 0;
  WATCH_REGIONS.forEach((reg, si) =>
    reg.lgas.forEach((l, li) =>
      l.wards.forEach((w, wi) => {
        const count = 1 + ((si + li + wi) % 2); // 1–2 polling units per ward
        for (let k = 0; k < count; k++) {
          pu += 1;
          const id = 'PU-' + String(pu).padStart(3, '0');
          const suffix = WATCH_PU_SUFFIX[(pu + k) % WATCH_PU_SUFFIX.length];
          WATCH_PUS.push({ id, name: `${watchWardShort(w)} ${suffix}`, state: reg.state, lga: `${l.lga} LGA`, ward: w });
        }
      }),
    ),
  );
})();

export const WATCH_STATE_OPTIONS = WATCH_REGIONS.map(r => r.state);

/* Read + sanitise the persisted watchlist (array of PU ids). Safe to call only
   in the browser (after mount) — guards against corrupted localStorage. */
export function readWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/* Resolve an array of watchlist ids into full WatchPU objects, dropping unknown ids. */
export function watchedUnits(ids: string[]): WatchPU[] {
  return ids
    .map(id => WATCH_PUS.find(p => p.id === id))
    .filter((p): p is WatchPU => Boolean(p));
}
