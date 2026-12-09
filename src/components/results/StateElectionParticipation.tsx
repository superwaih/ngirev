import Link from 'next/link';
import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react';

type StateElectionParticipationProps = {
  stateName: string;
  electionDate: string;
  status: string;
  description: string;
  facts: { label: string; value: string }[];
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
};

export default function StateElectionParticipation({
  stateName,
  electionDate,
  status,
  description,
  facts,
  primaryCta,
  secondaryCta,
}: StateElectionParticipationProps) {
  return (
    <section
      aria-label={`${stateName} election participation`}
      className="overflow-hidden rounded-2xl border border-default bg-card"
    >
      <div className="grid gap-0 lg:grid-cols-[1.2fr_1fr]">
        <div className="p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-glow px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-accent">
              <MapPin size={11} /> {stateName}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
              <CalendarDays size={12} /> {electionDate}
            </span>
            <span className="rounded-full border border-default px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-secondary">
              {status}
            </span>
          </div>
          <h2 className="font-display text-xl font-black text-primary sm:text-2xl">
            Help protect the next election in {stateName}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">{description}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={primaryCta.href} className="btn-primary text-sm">
              <Users size={15} /> {primaryCta.label} <ArrowRight size={14} />
            </Link>
            {secondaryCta && (
              <Link href={secondaryCta.href} className="btn-secondary text-sm">
                {secondaryCta.label}
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-default bg-surface lg:border-l lg:border-t-0">
          {facts.map(fact => (
            <div
              key={fact.label}
              className="flex min-w-0 flex-col justify-center border-r border-default p-4 text-center last:border-r-0"
            >
              <span className="font-data text-xl font-black text-primary sm:text-2xl">{fact.value}</span>
              <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-muted sm:text-[10px]">
                {fact.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}