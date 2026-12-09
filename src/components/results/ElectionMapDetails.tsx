import { PARTIES } from '@/data/electionData';
import type { ElectionMapArea, ElectionMapResponse } from '@/lib/election-map-types';
import { count, metricText, safeSheetUrl } from './election-map-metrics';
import styles from './ElectionMapSection.module.css';
import shared from '../donations/DonationsCoverageMap.module.css';

export default function ElectionMapDetails({ area, response, pollingUnit = false }: {
  area: ElectionMapArea | undefined; response: ElectionMapResponse; pollingUnit?: boolean;
}) {
  if (!area) return <p className={shared.notice}>Evidence for this location is unknown. No counts have been inferred.</p>;
  const sheet = response.sources.sheetsAvailable ? safeSheetUrl(area.sheetUrl) : null;
  return <div className={styles.topics}>
    <section className={styles.topic} aria-label="Results evidence">
      <h5>Results · readable evidence</h5>
      <p>{metricText(area, 'results', response.sources)}</p>
      <p>Reported coverage: {response.sources.resultsAvailable ? `${count(area.reported)} / ${count(area.expected)} PUs` : 'Unavailable'}</p>
      {response.sources.resultsAvailable && area.reported > 0 && <table>
        <thead><tr><th>Party</th><th>Votes</th></tr></thead>
        <tbody>{Object.entries(area.votes).sort((a, b) => b[1] - a[1]).map(([party, votes]) =>
          <tr key={party}><td><span style={{ color: PARTIES[party]?.color }}>{party}</span></td><td>{count(votes)}</td></tr>)}
          <tr><th>Valid votes</th><td>{count(area.validVotes)}</td></tr>
        </tbody>
      </table>}
      <p>Accredited: {response.sources.resultsAvailable ? count(area.accredited) : 'Unavailable'} · readable in {response.sources.resultsAvailable ? count(area.accreditedPus) : 'Unknown'} PUs</p>
      <p>{response.sources.results}</p>
    </section>
    <section className={styles.topic} aria-label="Demographics evidence">
      <h5>Demographics · published register</h5>
      <dl>{([
        ['Registered voters', area.demographics.registered], ['Female', area.demographics.female],
        ['Male', area.demographics.male], ['PWD', area.demographics.pwd], ['Youth', area.demographics.youth],
        ['Middle age', area.demographics.middle], ['Older', area.demographics.older],
      ] as const).map(([label, value]) => <div key={label} style={{ display: 'contents' }}><dt>{label}</dt><dd>{count(value)}</dd></div>)}</dl>
      <p>{area.demographics.source}</p>
      <p>Unknown fields are not inferred.</p>
    </section>
    <section className={styles.topic} aria-label="IReV evidence">
      <h5>IReV · linked result sheets</h5>
      <p>{response.sources.sheetsAvailable ? `${count(area.sheets)} linked sheets / ${count(area.expected)} expected PUs` : 'Sheet coverage unknown · source unavailable'}</p>
      <p>Counts describe linked sheets, not necessarily all INEC portal uploads or readable results.</p>
      {pollingUnit && (sheet ? <a href={sheet} target="_blank" rel="noopener noreferrer">Open original HTTPS result sheet</a> : <p>No linked HTTPS result sheet available.</p>)}
      <p>{response.sources.sheets}</p>
    </section>
    <section className={styles.topic} aria-label="Incident evidence">
      <h5>Incidents{area.incidents.simulated ? ' · SIMULATED' : ''}</h5>
      <p>{area.incidents.count == null ? 'Unavailable · not zero incidents' : `${count(area.incidents.count)} ${area.incidents.simulated ? 'simulated incidents · not verified reports' : 'incidents'}`}</p>
      {Object.entries(area.incidents.categories).map(([category, value]) => <p key={category}>{category}: {count(value)}</p>)}
      <p>{area.incidents.note}</p><p>{response.sources.incidents}</p>
    </section>
    <section className={styles.topic} aria-label="Turnout evidence">
      <h5>Turnout · accreditation-based proxy · partial</h5>
      <p>{metricText(area, 'turnout', response.sources)}</p>
      <p>Matched accredited / registered: {response.sources.resultsAvailable && area.turnoutPus > 0 ? `${count(area.turnoutAccredited)} / ${count(area.turnoutRegistered)}` : 'Unknown / unavailable'}</p>
      <p>Matched readable PUs: {response.sources.resultsAvailable ? `${count(area.turnoutPus)} / ${count(area.expected)}` : 'Unknown / unavailable'}</p>
      <p>Accredited ÷ registered, only on matched same-source readable PU pairs. Not electionwide official participation.</p>
      <p>{response.sources.turnout}</p>
    </section>
  </div>;
}
