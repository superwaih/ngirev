'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { GeographyItem, GeographyResponse } from '@/lib/irev-geography-types';
import type { ElectionMapArea, ElectionMapResponse } from '@/lib/election-map-types';
import { count } from './election-map-metrics';
import { mapCandidate, mapResultSummary, partyHeaderInk } from './election-map-candidates';
import ElectionMapDetails from './ElectionMapDetails';
import styles from './ElectionMapResultCard.module.css';

const levels: Record<GeographyResponse['level'], string> = {
  states: 'State', lgas: 'LGA', wards: 'Ward', pus: 'Polling unit',
};

function Portrait({ name, photo, known }: { name: string; photo: string | null; known: boolean }) {
  const [failed, setFailed] = useState(false);
  return photo && !failed
    ? <img className={styles.portrait} src={photo} alt={name} width={38} height={38} onError={() => setFailed(true)} />
    : <span className={styles.portrait} role="img" aria-label={`Portrait unavailable for ${name}`}>
      {known ? name.split(/\s+/).slice(0, 2).map(part => part[0]).join('') : name}
    </span>;
}

export default function ElectionMapResultCard({ item, area, response, level, persistent, close, explore, coordinates }: {
  item: GeographyItem; area: ElectionMapArea | undefined; response: ElectionMapResponse;
  level: GeographyResponse['level']; persistent: boolean; close: () => void;
  explore?: () => void; coordinates?: ReactNode;
}) {
  const result = mapResultSummary(area, response.sources.resultsAvailable);
  const hasPartyCounts = result.rows.length > 0;
  const color = result.leader ? mapCandidate(response.election, result.leader).color : '#53675e';
  const status = !result.readable ? 'Results unavailable' : !hasPartyCounts ? 'No readable party counts' : result.tied ? 'Tied lead · no single leader' :
    result.leader ? `Leading · ${result.leader}` : 'No leading candidate';
  const coverage = area && area.expected > 0 ? Math.min(100, area.reported / area.expected * 100) : 0;
  const knownMargin = result.margin !== null && result.rows.slice(0, 2)
    .every(([party]) => mapCandidate(response.election, party).known);
  return <article className={styles.card} style={{ '--party-color': color, '--header-ink': partyHeaderInk(color) } as CSSProperties}
    id={level === 'pus' ? 'donation-pu-details' : 'donation-area-details'} aria-label={`${item.name} election evidence`}>
    <div className={styles.closeDock}><button type="button" className={styles.close} onClick={close} aria-label="Close location details"><X size={17} /></button></div>
    <header className={styles.header}>
      <span className={styles.status}>{status}</span>
      <h4>Governorship: {item.name}</h4>
      <p className={styles.meta}>{levels[level]} · 2026 · {result.readable ? 'Readable results · partial evidence' : 'Awaiting readable evidence'}</p>
      <span className={styles.code}>{item.id} · {persistent ? 'Selected location' : 'Hover preview'}</span>
      <div className={styles.total}><strong>{result.readable && hasPartyCounts ? count(result.total) : 'Unavailable'}</strong> recorded-party votes</div>
    </header>
    {result.rows.length > 0 ? <table className={styles.table} aria-label="Recorded candidate and party votes">
      <thead><tr><th scope="col">Candidate</th><th scope="col">Percent</th><th scope="col">Votes</th></tr></thead>
      <tbody>{result.rows.map(([party, votes]) => {
        const candidate = mapCandidate(response.election, party);
        const share = result.total > 0 ? votes / result.total * 100 : null;
        const leading = party === result.leader;
        return <tr key={party} className={`${styles.row} ${leading ? styles.leading : ''}`} style={{
          '--party-color': candidate.color, '--row-tint': `color-mix(in srgb, ${candidate.color} 14%, #fff)`,
          '--share': `${share ?? 0}%`,
        } as CSSProperties}>
          <td><div className={styles.person}><Portrait key={`${response.election}-${party}`} {...candidate} />
            <div><strong>{candidate.name}</strong><small>{party} · {candidate.partyName}</small>
              {!candidate.known && <small>Candidate identity unavailable</small>}</div></div></td>
          <td className={styles.percent}>{share === null ? '—' : `${share.toFixed(1)}%`}</td>
          <td className={styles.votes}><strong>{count(votes)}</strong>
            {leading && knownMargin && <small>{count(result.margin)} ahead</small>}</td>
        </tr>;
      })}</tbody>
    </table> : <div className={styles.empty}>No readable party vote counts available for this location. Missing evidence is not zero votes.</div>}
    <footer className={styles.footer}>
      <div className={styles.coverage}><strong>Reported: {result.readable ? `${count(area?.reported)} / ${count(area?.expected)} PUs` : 'Unavailable'}</strong>
        {result.readable && <progress max={100} value={coverage} aria-label="Reported polling-unit coverage" />}</div>
      <p>Percent = party votes ÷ sum of readable recorded-party votes, not the reported valid-vote total. Partial counts are not electionwide shares.</p>
      {result.readable && !hasPartyCounts && area?.validVotes != null && <p>Reported valid total: {count(area.validVotes)} · party breakdown unavailable.</p>}
      {result.readable && hasPartyCounts && area?.validVotes != null && area.validVotes !== result.total &&
        <p><strong>Reported valid total: {count(area.validVotes)}</strong> · differs from {count(result.total)} summed recorded-party votes. No missing votes have been allocated.</p>}
      <p>{response.sources.results}</p>
      <p>Snapshot: {response.fetchedAt}</p>
      <p className={styles.disclaimer}>Leading in readable recorded evidence only; not a projected or declared winner.</p>
    </footer>
    <div className={styles.navigation}>{explore
      ? <button type="button" className={styles.explore} onClick={explore}>Explore {item.name}<ArrowRight size={14} /></button>
      : <p className={styles.coordinates}>{coordinates}</p>}</div>
    <details className={styles.evidence}>
      <summary>All five evidence topics &amp; source warnings</summary>
      <div className={styles.evidenceBody}><ElectionMapDetails area={area} response={response} pollingUnit={level === 'pus'} /></div>
    </details>
  </article>;
}
