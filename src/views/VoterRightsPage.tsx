'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  LifeBuoy,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import content from '@/data/voterRights.json';

type Scenario = (typeof content.scenarios)[number];

function ExternalAnchor({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  const isInternal = href.startsWith('/');
  return (
    <a
      href={href}
      target={isInternal ? undefined : '_blank'}
      rel={isInternal ? undefined : 'noopener noreferrer'}
      className={className}
    >
      {children}
    </a>
  );
}

function ScenarioCard({ scenario, open, onToggle }: { scenario: Scenario; open: boolean; onToggle: () => void }) {
  return (
    <article className={`overflow-hidden rounded-3xl border transition-colors duration-200 ${open ? 'border-[var(--accent)] bg-surface' : 'border-default bg-page'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-4 p-5 text-left sm:p-7">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-glow font-data text-xs font-semibold text-accent">{scenario.number}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{scenario.eyebrow}</span>
          <span className="mt-1 block font-display text-xl font-bold leading-tight text-primary sm:text-2xl">{scenario.title}</span>
          <span className="mt-2 block max-w-2xl text-sm leading-relaxed text-secondary">{scenario.summary}</span>
        </span>
        <ChevronDown size={19} className={`mt-1 shrink-0 text-accent transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-default px-5 pb-6 pt-5 sm:px-7 sm:pb-8">
          <ol className="space-y-4">
            {scenario.steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--border-dim)] font-data text-[10px] text-accent">{index + 1}</span>
                <p className="text-sm leading-relaxed text-primary">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  );
}

export default function VoterRightsPage() {
  const [openScenario, setOpenScenario] = useState<string | null>(content.scenarios[0].id);

  return (
    <div className="min-h-screen bg-page">
      <Navbar />
      <main>
        <section className="grain relative overflow-hidden bg-[#10251d] text-[#edf7ed]">
          <div className="absolute inset-0 bg-grid-dark opacity-60 pointer-events-none" />
          <div className="absolute -right-32 -top-36 h-[30rem] w-[30rem] rounded-full bg-amber-300/10 blur-3xl pointer-events-none" />
          <div className="relative section-wrapper py-14 sm:py-20 lg:py-28">
            <div className="max-w-4xl animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/25 bg-emerald-200/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-100">
                <ShieldCheck size={14} /> {content.eyebrow}
              </div>
              <h1 className="mt-7 max-w-4xl font-display text-[2.8rem] font-black leading-[.98] tracking-[-0.045em] sm:text-6xl lg:text-[5.8rem]">{content.title}</h1>
              <p className="mt-7 max-w-2xl text-base leading-relaxed text-emerald-50/70 sm:text-lg">{content.intro}</p>
              <a href="#scenarios" className="btn-primary mt-9 inline-flex justify-center bg-emerald-300 px-6 py-4 text-[#10251d] hover:bg-emerald-200">
                Find my situation <ArrowUpRight size={17} />
              </a>
            </div>
            <div className="mt-14 grid gap-4 lg:grid-cols-[1.15fr_.85fr] lg:items-end lg:gap-12">
              <div className="rounded-3xl border border-amber-200/20 bg-amber-100/10 p-5 sm:p-7">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 shrink-0 text-amber-200" size={20} />
                  <div>
                    <h2 className="font-display text-lg font-bold text-amber-100">{content.notice.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-emerald-50/70">{content.notice.body}</p>
                  </div>
                </div>
              </div>
              <p className="border-t border-emerald-100/15 pt-4 text-sm leading-relaxed text-emerald-50/60">Safety first. Calm notes and official channels are more useful than confrontation.</p>
            </div>
          </div>
        </section>

        <section className="section-wrapper py-16 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-20">
            <div>
              <span className="section-label">A quick check</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">{content.quickChecks.title}</h2>
              <p className="mt-5 leading-relaxed text-secondary">{content.quickChecks.intro}</p>
            </div>
            <div className="space-y-3">
              {content.quickChecks.items.map((item, index) => (
                <div key={item} className="card flex items-start gap-4 rounded-2xl p-5 sm:p-6">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-glow font-data text-xs text-accent">0{index + 1}</span>
                  <p className="pt-1 text-sm leading-relaxed text-primary sm:text-base">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="scenarios" className="scroll-mt-20 border-y border-default bg-surface py-16 sm:py-24">
          <div className="section-wrapper">
            <div className="max-w-2xl">
              <span className="section-label">Choose a situation</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">What is happening at your polling unit?</h2>
              <p className="mt-5 leading-relaxed text-secondary">Open the closest match. Read the steps in order, and stop if continuing would put you at risk.</p>
            </div>
            <div className="mt-10 space-y-3">
              {content.scenarios.map(scenario => (
                <ScenarioCard key={scenario.id} scenario={scenario} open={openScenario === scenario.id} onToggle={() => setOpenScenario(openScenario === scenario.id ? null : scenario.id)} />
              ))}
            </div>
          </div>
        </section>

        <section className="section-wrapper py-16 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-20">
            <div>
              <span className="section-label">Escalation directory</span>
              <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-5xl">{content.contacts.title}</h2>
              <p className="mt-5 leading-relaxed text-secondary">{content.contacts.intro}</p>
            </div>
            <div className="space-y-7">
              {content.contacts.groups.map(group => (
                <div key={group.id}>
                  <h3 className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    {group.id === 'safety-legal' ? <LifeBuoy size={14} /> : group.id === 'ngelectionpolls' ? <MapPin size={14} /> : <FileCheck2 size={14} />}
                    {group.label}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {group.contacts.map(contact => (
                      <ExternalAnchor key={contact.name} href={contact.href} className="card card-hover flex items-start gap-4 rounded-2xl p-5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-glow"><Phone size={17} className="text-accent" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-sm font-bold text-primary">{contact.name}</span>
                          <span className="mt-1 block text-xs leading-relaxed text-secondary">{contact.detail}</span>
                          <span className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-accent">{contact.value} {contact.external ? <ExternalLink size={13} /> : <ArrowUpRight size={13} />}</span>
                        </span>
                      </ExternalAnchor>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-dim py-16 sm:py-24">
          <div className="section-wrapper">
            <div className="grid gap-10 lg:grid-cols-[.7fr_1.3fr] lg:gap-20">
              <div>
                <span className="section-label">Primary sources</span>
                <h2 className="mt-3 font-display text-3xl font-black leading-tight text-primary sm:text-4xl">{content.sourcesTitle}</h2>
              </div>
              <div className="space-y-3">
                {content.sources.map(source => (
                  <ExternalAnchor key={source.id} href={source.href} className="flex items-start gap-4 rounded-2xl border border-default bg-surface p-5 transition-colors hover:border-[var(--accent)]">
                    <ExternalLink size={17} className="mt-0.5 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-sm font-bold text-primary">{source.label}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-secondary">{source.detail}</span>
                    </span>
                    <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-muted" />
                  </ExternalAnchor>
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