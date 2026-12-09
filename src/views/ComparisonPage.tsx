'use client';

import { ArrowUpRight, ExternalLink, Info, Scale, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import content from '@/data/platformComparison.json';

type Platform = (typeof content.platforms)[number];
type Criterion = (typeof content.criteria)[number];

function SourceLink({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const internal = href.startsWith('/');
  return (
    <a href={href} target={internal ? undefined : '_blank'} rel={internal ? undefined : 'noopener noreferrer'} className={className}>
      {children}
    </a>
  );
}

function PlatformHeader({ platform }: { platform: Platform }) {
  return (
    <div className="min-w-0 border-t-2 border-[var(--accent)] bg-surface p-5 sm:p-6">
      <p className="font-data text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">{platform.tagline}</p>
      <h2 className="mt-3 font-display text-xl font-black leading-tight text-primary sm:text-2xl">{platform.name}</h2>
      <p className="mt-3 text-sm leading-relaxed text-secondary">{platform.description}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {platform.sources.map(source => (
          <SourceLink key={source.href} href={source.href} className="inline-flex items-center gap-1.5 rounded-full border border-default px-2.5 py-1.5 text-[11px] font-semibold text-accent transition-colors hover:border-[var(--accent)]">
            {source.label} <ArrowUpRight size={12} />
          </SourceLink>
        ))}
      </div>
    </div>
  );
}

function ComparisonRow({ criterion, platforms }: { criterion: Criterion; platforms: Platform[] }) {
  return (
    <section className="border-t border-default">
      <div className="grid lg:grid-cols-[.68fr_1.32fr]">
        <div className="bg-dim p-5 sm:p-7">
          <p className="font-data text-[10px] font-bold uppercase tracking-[0.16em] text-accent">{criterion.label}</p>
          <h3 className="mt-2 font-display text-lg font-bold leading-tight text-primary sm:text-xl">{criterion.question}</h3>
        </div>
        <div className="grid md:grid-cols-3">
          {platforms.map(platform => (
            <div key={platform.id} className="border-t border-default p-5 first:border-t-0 md:border-l md:border-t-0 sm:p-7">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-muted md:hidden">{platform.name}</p>
              <p className="text-sm leading-relaxed text-primary">{criterion.values[platform.id as keyof typeof criterion.values]}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ComparisonPage() {
  return (
    <div className="min-h-screen bg-page">
      <Navbar />
      <main>
        <section className="grain relative overflow-hidden bg-[#182a27] text-[#edf5ed]">
          <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-50" />
          <div className="pointer-events-none absolute -right-36 -top-40 h-[30rem] w-[30rem] rounded-full bg-amber-300/10 blur-3xl" />
          <div className="relative section-wrapper py-14 sm:py-20 lg:py-28">
            <div className="max-w-4xl animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-100/20 bg-emerald-100/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100">
                <Scale size={14} /> {content.eyebrow}
              </div>
              <h1 className="mt-7 max-w-4xl font-display text-[2.8rem] font-black leading-[.98] tracking-[-0.045em] sm:text-6xl lg:text-[5.8rem]">{content.title}</h1>
              <p className="mt-7 max-w-2xl text-base leading-relaxed text-emerald-50/70 sm:text-lg">{content.intro}</p>
              <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-emerald-50/60">
                <span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-amber-200" /> {content.reviewedOn}</span>
                <span>{content.disclaimer}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section-wrapper py-14 sm:py-20">
          <div className="mb-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-amber-700/20 bg-amber-50/60 p-5 dark:bg-amber-100/10">
            <Info size={19} className="mt-0.5 shrink-0 text-accent" />
            <p className="text-sm leading-relaxed text-primary">{content.reviewNote}</p>
          </div>

          <div className="overflow-hidden rounded-3xl border border-default bg-surface">
            <div className="hidden border-b border-default bg-dim px-7 py-4 lg:grid lg:grid-cols-[.68fr_1.32fr]">
              <p className="font-data text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Criterion</p>
              <div className="grid grid-cols-3 gap-0">
                {content.platforms.map(platform => <p key={platform.id} className="border-l border-default px-4 font-data text-[10px] font-bold uppercase tracking-[0.12em] text-accent">{platform.name}</p>)}
              </div>
            </div>
            <div className="grid lg:grid-cols-[.68fr_1.32fr]">
              <div className="bg-dim p-5 sm:p-7">
                <p className="font-data text-[10px] font-bold uppercase tracking-[0.16em] text-accent">At a glance</p>
                <p className="mt-2 text-sm leading-relaxed text-secondary">The public descriptions, side by side. Read each cell as a bounded claim, not a verdict.</p>
              </div>
              <div className="grid md:grid-cols-3">
                {content.platforms.map(platform => <PlatformHeader key={platform.id} platform={platform} />)}
              </div>
            </div>
            {content.criteria.map(criterion => <ComparisonRow key={criterion.id} criterion={criterion} platforms={content.platforms} />)}
          </div>
        </section>

        <section className="border-y border-default bg-dim py-14 sm:py-20">
          <div className="section-wrapper">
            <div className="grid gap-10 lg:grid-cols-[.72fr_1.28fr] lg:gap-20">
              <div>
                <span className="section-label">Caveats first</span>
                <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">{content.caveatsTitle}</h2>
              </div>
              <div className="space-y-3">
                {content.caveats.map((caveat, index) => (
                  <div key={caveat} className="card flex items-start gap-4 rounded-2xl p-5 sm:p-6">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-glow font-data text-xs text-accent">0{index + 1}</span>
                    <p className="pt-1 text-sm leading-relaxed text-primary sm:text-base">{caveat}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section-wrapper py-14 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[.72fr_1.28fr] lg:gap-20">
            <div>
              <span className="section-label">Trace every claim</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-4xl">{content.sourcesTitle}</h2>
              <p className="mt-5 leading-relaxed text-secondary">{content.sourcesIntro}</p>
            </div>
            <div className="space-y-3">
              {content.sources.map(source => (
                <SourceLink key={source.href} href={source.href} className="card card-hover flex items-start gap-4 rounded-2xl p-5">
                  <ExternalLink size={17} className="mt-0.5 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-sm font-bold text-primary">{source.label}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-secondary">{source.detail}</span>
                  </span>
                  <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-muted" />
                </SourceLink>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}