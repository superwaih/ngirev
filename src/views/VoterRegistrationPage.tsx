'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileCheck2,
  Fingerprint,
  Info,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import content from '@/data/voterRegistration.json';

type Remaining = { days: number; hours: number; minutes: number; seconds: number };

function getRemaining(deadline: number, now: number): Remaining {
  const total = Math.max(0, deadline - now);
  const seconds = Math.floor(total / 1000);
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function OfficialLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

export default function VoterRegistrationPage() {
  const deadline = useMemo(() => new Date(content.deadline).getTime(), []);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const active = now !== null && now < deadline;
  const remaining = now === null ? null : getRemaining(deadline, now);
  const units = remaining
    ? [
        { value: remaining.days, label: 'Days' },
        { value: remaining.hours, label: 'Hours' },
        { value: remaining.minutes, label: 'Minutes' },
        { value: remaining.seconds, label: 'Seconds' },
      ]
    : [];

  return (
    <div className="min-h-screen bg-page">
      <Navbar />
      <main>
        <section className="relative overflow-hidden bg-[#10251d] text-[#edf7ed]">
          <div className="absolute inset-0 bg-grid-dark opacity-60 pointer-events-none" />
          <div className="absolute -top-32 right-[-7rem] h-[30rem] w-[30rem] rounded-full bg-amber-300/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-[-13rem] left-[-5rem] h-[28rem] w-[28rem] rounded-full bg-emerald-300/10 blur-3xl pointer-events-none" />
          <div className="relative section-wrapper py-14 sm:py-20 lg:py-28">
            <div className="max-w-3xl animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/25 bg-emerald-200/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100">
                <CalendarClock size={14} /> {content.eyebrow}
              </div>
              <h1 className="mt-7 max-w-4xl font-display text-[2.8rem] font-black leading-[.98] tracking-[-0.045em] sm:text-6xl lg:text-[5.8rem]">
                {content.title}
              </h1>
              <p className="mt-7 max-w-2xl text-base leading-relaxed text-emerald-50/70 sm:text-lg">
                {content.intro}
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <OfficialLink href={content.actionLinks[0].href} className="btn-primary justify-center bg-emerald-300 px-6 py-4 text-[#10251d] hover:bg-emerald-200">
                  {content.actionLinks[0].label} <ArrowUpRight size={17} />
                </OfficialLink>
                <a href="#eligibility" className="cta-ghost-link justify-center px-6 py-4">
                  Check eligibility <ChevronRight size={16} />
                </a>
              </div>
            </div>

            <div className="mt-14 grid gap-4 lg:mt-20 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
              <div className="rounded-3xl border border-emerald-100/15 bg-emerald-950/25 p-6 backdrop-blur-sm sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-emerald-100/60">{content.countdownActiveLabel}</p>
                  <span className="font-data text-xs text-amber-200">{content.windowLabel}</span>
                </div>
                {now === null ? (
                  <div className="mt-7 grid grid-cols-4 gap-2" aria-live="polite" aria-label={content.countdownLoadingLabel}>
                    {units.length === 0 && [1, 2, 3, 4].map(item => <div key={item} className="h-20 animate-pulse rounded-2xl bg-white/10" />)}
                    <span className="sr-only">{content.countdownLoadingLabel}</span>
                  </div>
                ) : active ? (
                  <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3" aria-live="polite">
                    {units.map(unit => (
                      <div key={unit.label} className="rounded-2xl border border-emerald-100/10 bg-[#173326] px-2 py-4 text-center">
                        <p className="font-data text-2xl font-medium tracking-tight text-emerald-100 sm:text-4xl">{pad(unit.value)}</p>
                        <p className="mt-1 text-[9px] uppercase tracking-[0.13em] text-emerald-100/50">{unit.label}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-2xl border border-amber-200/20 bg-amber-200/10 p-5">
                    <p className="font-display text-xl font-bold text-amber-100">{content.countdownEndedTitle}</p>
                    <p className="mt-2 text-sm leading-relaxed text-emerald-50/65">{content.countdownEndedBody}</p>
                  </div>
                )}
                <div className="mt-6 flex items-center gap-2 text-xs text-emerald-100/55">
                  <Clock3 size={14} /> {content.deadlineLabel}: <span className="font-data text-emerald-100/80">{content.deadlineDisplay}</span>
                </div>
              </div>
              <div className="border-t border-emerald-100/15 pt-4 lg:pl-6">
                <p className="text-sm leading-relaxed text-emerald-50/60">{content.trustNote}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="eligibility" className="section-wrapper scroll-mt-20 py-16 sm:py-24 lg:py-32">
          <div className="grid gap-12 lg:grid-cols-[.75fr_1.25fr] lg:gap-24">
            <div>
              <span className="section-label">Before you begin</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">{content.eligibilityTitle}</h2>
              <p className="mt-5 max-w-md leading-relaxed text-secondary">{content.eligibilityIntro}</p>
            </div>
            <div className="space-y-3">
              {content.eligibility.map((item, index) => (
                <div key={item} className="card flex items-start gap-4 rounded-2xl p-5 sm:p-6">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-glow font-data text-xs text-accent">0{index + 1}</div>
                  <p className="pt-1 text-sm leading-relaxed text-primary sm:text-base">{item}</p>
                  <Check size={17} className="ml-auto mt-1 shrink-0 text-accent" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-default bg-surface py-16 sm:py-24">
          <div className="section-wrapper">
            <div className="max-w-2xl">
              <span className="section-label">The process</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">{content.processTitle}</h2>
              <p className="mt-5 leading-relaxed text-secondary">{content.processIntro}</p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {content.steps.map((step, index) => (
                <article key={step.number} className="relative rounded-3xl border border-default bg-page p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="font-data text-sm text-accent">{step.number}</span>
                    {index === 0 ? <FileCheck2 size={20} className="text-accent" /> : index === 1 ? <CalendarClock size={20} className="text-accent" /> : <Fingerprint size={20} className="text-accent" />}
                  </div>
                  <h3 className="mt-10 font-display text-xl font-bold text-primary">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-secondary">{step.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section-wrapper py-16 sm:py-24">
          <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-20">
            <div>
              <span className="section-label">Official next steps</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">{content.actionTitle}</h2>
              <p className="mt-5 leading-relaxed text-secondary">{content.actionIntro}</p>
              <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-accent"><ShieldCheck size={15} /> Verify every detail at INEC</div>
            </div>
            <div className="space-y-4">
              {content.actionLinks.map(link => (
                <OfficialLink key={link.href} href={link.href} className="card card-hover flex items-center gap-4 rounded-3xl p-6 sm:p-7">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-glow"><ExternalLink size={20} className="text-accent" /></div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-bold text-primary">{link.label}</h3>
                    <p className="mt-1 text-sm text-secondary">{link.detail}</p>
                  </div>
                  <ArrowUpRight size={18} className="shrink-0 text-accent" />
                </OfficialLink>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-dim py-16 sm:py-24">
          <div className="section-wrapper">
            <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-start lg:gap-20">
              <div>
                <span className="section-label">Primary sources</span>
                <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-4xl">{content.sourcesTitle}</h2>
                <p className="mt-5 leading-relaxed text-secondary">{content.sourcesIntro}</p>
              </div>
              <div className="space-y-3">
                {content.sources.map(source => (
                  <OfficialLink key={source.href} href={source.href} className="flex items-start gap-4 rounded-2xl border border-default bg-surface p-5 transition-colors hover:border-[var(--accent)]">
                    <Info size={18} className="mt-0.5 shrink-0 text-accent" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-primary">{source.label}</p>
                      <p className="mt-1 text-xs leading-relaxed text-secondary">{source.detail}</p>
                    </div>
                    <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-muted" />
                  </OfficialLink>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}