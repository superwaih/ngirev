'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Search, Vote } from 'lucide-react';
import { PARTIES } from '@/data/electionData';

type Level = 'senatorial' | 'federal' | 'state_assembly';

interface CatalogueRecord {
  id: string;
  code: string;
  name: string;
  state: string;
  composition: string;
  collationCentre?: string;
  membershipStatus: 'resolved' | 'unresolved';
  pollingUnitCount: number | null;
  unresolvedReason?: string;
  boundaryLabel?: string;
  reviewSource?: 'official-catalogue' | 'edonkast-snapshot';
}

interface LiveElection {
  electionId: string;
  electionName: string;
  constituency: { id: string; code: string; name: string } | null;
  resultStatus: 'pending' | 'leading' | 'tied' | 'ready' | 'declared' | 'disputed';
  reporting: {
    approvedPollingUnits: number;
    expectedPollingUnits: number;
    percentage: number;
  };
  totalValidVotes: number;
  candidates: Array<{
    id?: string;
    name?: string;
    partyCode: string;
    votes: number;
    rank: number;
    percentage: number;
    declaredWinner?: boolean;
  }>;
}

const LEVEL_LABEL: Record<Level, string> = {
  senatorial: 'Senatorial District',
  federal: 'Federal Constituency',
  state_assembly: 'State Constituency',
};

const STATUS_LABEL: Record<LiveElection['resultStatus'], string> = {
  pending: 'Awaiting approved results',
  leading: 'Leading — collation incomplete',
  tied: 'Tied',
  ready: 'Collation complete — awaiting declaration',
  declared: 'Declared winner',
  disputed: 'Disputed',
};

export default function LegislativeConstituencyBrowser({ level }: { level: Level }) {
  const [records, setRecords] = useState<CatalogueRecord[]>([]);
  const [live, setLive] = useState<LiveElection[]>([]);
  const [state, setState] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [catalogueResponse, liveResponse] = await Promise.all([
          fetch(`/api/trusted-results/constituencies?level=${level}`),
          fetch('/api/trusted-results/public'),
        ]);
        if (!catalogueResponse.ok) throw new Error('The INEC constituency catalogue could not be loaded.');
        const catalogue = await catalogueResponse.json() as { constituencies: CatalogueRecord[] };
        const liveBody = liveResponse.ok
          ? await liveResponse.json() as { elections: LiveElection[] }
          : { elections: [] };
        if (!cancelled) {
          setRecords(Array.isArray(catalogue.constituencies) ? catalogue.constituencies : []);
          setLive(Array.isArray(liveBody.elections)
            ? liveBody.elections.filter(item => item.constituency)
            : []);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load constituencies.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [level]);

  const states = useMemo(
    () => [...new Set(records.map(record => record.state))].sort(),
    [records],
  );
  const choices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter(record =>
      (!state || record.state === state)
      && (!query || `${record.code} ${record.name} ${record.composition}`.toLowerCase().includes(query)),
    );
  }, [records, search, state]);
  const selected = records.find(record => record.id === selectedId);
  const result = live.find(item => item.constituency?.id === selectedId);

  return (
    <section id="constituency-collation" className="card rounded-2xl overflow-hidden scroll-mt-28">
      <div className="px-5 py-4 border-b border-default bg-glow/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center">
            <Vote size={18} className="text-accent" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-primary">2027 constituency collation</h3>
            <p className="text-xs text-muted">
              Official INEC {LEVEL_LABEL[level].toLowerCase()} catalogue and approved polling-unit results
            </p>
          </div>
        </div>
      </div>

      <div className="p-5">
        {loading ? (
          <div className="flex items-center gap-2 py-8 justify-center text-sm text-muted">
            <Loader2 size={16} className="animate-spin" /> Loading official constituencies…
          </div>
        ) : error ? (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error}
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="text-xs text-muted">
                State
                <select
                  value={state}
                  onChange={event => { setState(event.target.value); setSelectedId(''); }}
                  className="input-field text-sm mt-1"
                >
                  <option value="">All states</option>
                  {states.map(item => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-xs text-muted sm:col-span-2">
                Search official name or code
                <span className="relative block mt-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder={`Search ${LEVEL_LABEL[level].toLowerCase()}…`}
                    className="input-field text-sm pl-9"
                  />
                </span>
              </label>
            </div>

            <label className="block text-xs text-muted mt-3">
              {LEVEL_LABEL[level]}
              <select
                value={selectedId}
                onChange={event => setSelectedId(event.target.value)}
                className="input-field text-sm mt-1"
              >
                <option value="">Select from {choices.length.toLocaleString('en-US')} seats…</option>
                {choices.map(record => (
                  <option key={record.id} value={record.id}>
                    {record.code} · {record.name}
                  </option>
                ))}
              </select>
            </label>

            {selected && (
              <div className="mt-5 border border-default rounded-xl overflow-hidden">
                <div className="p-4 bg-dim/30">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted">{selected.code}</div>
                      <div className="text-base font-bold text-primary">{selected.name}</div>
                      <div className="text-xs text-secondary mt-1">{selected.state} · {selected.composition || 'Composition not supplied in source workbook'}</div>
                    </div>
                    <span className={`text-[10px] font-bold rounded-full px-2.5 py-1 ${
                      selected.membershipStatus === 'resolved'
                        ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                        : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    }`}>
                      {selected.membershipStatus === 'resolved' ? 'Boundary mapped' : 'Boundary review required'}
                    </span>
                  </div>
                  {selected.collationCentre && (
                    <div className="text-xs text-muted mt-2">INEC collation centre: {selected.collationCentre}</div>
                  )}
                  {selected.membershipStatus === 'resolved' && selected.boundaryLabel && (
                    <div className="text-xs text-muted mt-2">
                      {selected.boundaryLabel}
                      {selected.reviewSource === 'edonkast-snapshot'
                        ? ' · exact normalized crosswalk reviewed against the official catalogue'
                        : ''}
                    </div>
                  )}
                </div>

                {selected.membershipStatus === 'unresolved' ? (
                  <div className="p-4 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
                    <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                    {selected.unresolvedReason}. This seat remains visible, but polling-unit collation is blocked to prevent a false boundary.
                  </div>
                ) : !result ? (
                  <div className="p-4 text-xs text-muted">
                    No approved 2027 result has been published for this seat yet. Its verified scope contains{' '}
                    <strong>{selected.pollingUnitCount?.toLocaleString('en-US')}</strong> polling units.
                  </div>
                ) : (
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div>
                        <div className="text-xs font-bold text-primary">{STATUS_LABEL[result.resultStatus]}</div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {result.reporting.approvedPollingUnits.toLocaleString('en-US')} of{' '}
                          {result.reporting.expectedPollingUnits.toLocaleString('en-US')} polling units approved
                        </div>
                      </div>
                      {result.resultStatus === 'declared' && <CheckCircle2 size={20} className="text-green-600" />}
                    </div>
                    <div className="divide-y divide-[var(--border-dim)]">
                      {result.candidates.map(candidate => (
                        <div key={candidate.partyCode} className={`flex items-center gap-3 py-3 ${candidate.declaredWinner ? 'bg-green-500/5' : ''}`}>
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: PARTIES[candidate.partyCode]?.color ?? '#64748b' }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-primary truncate">
                              {candidate.name ?? PARTIES[candidate.partyCode]?.name ?? candidate.partyCode}
                            </div>
                            <div className="text-[10px] text-muted">{candidate.partyCode} · rank {candidate.rank}</div>
                            {candidate.declaredWinner && (
                              <div className="text-[10px] font-bold text-green-700 dark:text-green-300">Officially declared</div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="font-data text-sm font-bold text-primary">{candidate.votes.toLocaleString('en-US')}</div>
                            <div className="text-[10px] text-muted">{candidate.percentage.toFixed(2)}%</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}