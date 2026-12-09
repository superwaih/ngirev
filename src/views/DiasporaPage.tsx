'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  ChevronDown,
  CircleDollarSign,
  Globe2,
  HeartHandshake,
  LockKeyhole,
  Mail,
  Megaphone,
  Network,
  Quote,
  Radio,
  Scale,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { DIASPORA_FAQS } from '@/data/publicFaq';

const PATHWAYS = [
  {
    icon: CircleDollarSign,
    eyebrow: 'Fund the watch',
    title: 'Put an eyewitness at a polling unit.',
    body: 'A verified donation helps train, equip and support independent citizens who will document what happens on the ground.',
    cta: 'Donate to the mission',
    href: '/donate',
    tone: 'bg-glow',
  },
  {
    icon: UsersRound,
    eyebrow: 'Give your time',
    title: 'Make distance useful.',
    body: 'Join the volunteer network from wherever you live. Help with research, translation, training, community support or election-day coordination.',
    cta: 'Find your role',
    href: '/role-select',
    tone: 'bg-[rgba(245,158,11,0.11)]',
  },
  {
    icon: Megaphone,
    eyebrow: 'Move the conversation',
    title: 'Bring more Nigerians into the room.',
    body: 'Share verified updates, host a civic briefing or connect the movement to trusted diaspora communities and institutions.',
    cta: 'Talk to our team',
    href: '/contact',
    tone: 'bg-[rgba(59,130,246,0.10)]',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Choose what you can give',
    body: 'Money, time, expertise or reach. There is no single correct way to stand with voters at home.',
  },
  {
    number: '02',
    title: 'Connect to the work',
    body: 'We route your support to practical election monitoring: field reporting, verification, technology and public accountability.',
  },
  {
    number: '03',
    title: 'See the evidence',
    body: 'Follow verified activity, public results and the trail of decisions through our live platform and transparency tools.',
  },
];

function SignalCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof ShieldCheck;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="card card-hover p-5 sm:p-6">
      <div className="w-10 h-10 rounded-xl bg-glow flex items-center justify-center mb-5">
        <Icon size={19} className="text-accent" />
      </div>
      <p className="text-[10px] uppercase tracking-[0.16em] font-bold text-muted mb-2">{label}</p>
      <p className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight">{value}</p>
      <p className="text-xs text-secondary leading-relaxed mt-2">{detail}</p>
    </div>
  );
}

export default function DiasporaPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      <main>
        <section className="grain relative overflow-hidden bg-[#082015] text-[#effcf2]">
          <div className="absolute inset-0 bg-grid-dark opacity-70 pointer-events-none" />
          <div className="absolute -top-40 -right-24 w-[34rem] h-[34rem] rounded-full bg-green-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-56 left-1/4 w-[28rem] h-[28rem] rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

          <div className="relative section-wrapper pt-16 pb-20 sm:pt-24 sm:pb-28 lg:pt-28 lg:pb-36">
            <div className="max-w-4xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-green-300/25 bg-green-300/10 px-3.5 py-2 text-[10px] sm:text-xs font-bold uppercase tracking-[0.16em] text-green-200 animate-fade-up">
                <Globe2 size={14} />
                Secure 2027 · The diaspora field note
              </div>
              <h1 className="font-display text-[2.7rem] sm:text-6xl lg:text-[5.8rem] font-black leading-[0.98] tracking-[-0.045em] mt-7 max-w-4xl animate-fade-up delay-75">
                You may be far from home.
                <span className="block text-green-300">You can still help secure 2027.</span>
              </h1>
              <p className="text-base sm:text-lg lg:text-xl leading-relaxed text-green-100/70 max-w-2xl mt-7 animate-fade-up delay-150">
                From London to Lagos, Toronto to Abuja, Nigerians abroad can help protect the 2027 elections with evidence, solidarity and practical support for the people watching on the ground.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mt-9 animate-fade-up delay-225">
                <Link href="/donate" className="btn-primary justify-center px-7 py-4 bg-green-400 text-[#082015] hover:bg-green-300">
                  Back the watch <ArrowRight size={17} />
                </Link>
                <Link href="/role-select" className="cta-ghost-link justify-center px-7 py-4">
                  Find your role <UsersRound size={16} />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-16 lg:mt-24 max-w-5xl">
              {[
                ['176,000+', 'polling units to make visible'],
                ['37', 'states and the FCT'],
                ['24/7', 'public access to evidence'],
                ['1', 'shared democratic responsibility'],
              ].map(([value, label], i) => (
                <div key={label} className={`border-t border-green-200/20 pt-4 animate-fade-up delay-${[150, 225, 300, 400][i]}`}>
                  <p className="font-data text-xl sm:text-2xl text-green-300 font-medium">{value}</p>
                  <p className="text-[10px] sm:text-xs leading-relaxed text-green-100/55 mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section-wrapper py-16 sm:py-24 lg:py-32">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-12 lg:gap-20 items-start">
            <div className="lg:sticky lg:top-24">
              <span className="section-label">A borderless responsibility</span>
              <h2 className="font-display text-3xl sm:text-5xl font-black leading-[1.03] text-primary">
                Distance changes your vantage point.
                <span className="block text-accent">It does not remove your stake.</span>
              </h2>
              <p className="text-secondary leading-relaxed mt-5 max-w-md">
                You know what a credible election means because you have built a life around systems that should work. Help make that expectation possible at home too.
              </p>
              <Link href="/results" className="inline-flex items-center gap-2 text-sm font-bold text-accent mt-7 hover:gap-3 transition-all">
                See the evidence in public <ArrowRight size={16} />
              </Link>
            </div>
            <div className="space-y-5">
              <div className="card rounded-3xl p-6 sm:p-8 border-l-4 border-l-accent">
                <div className="flex gap-4">
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-glow flex items-center justify-center">
                    <Radio size={20} className="text-accent" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-primary">A signal from every polling unit</h3>
                    <p className="text-sm text-secondary leading-relaxed mt-2">Independent eyewitnesses record the process as it unfolds, giving communities a shared reference point when rumours travel faster than facts.</p>
                  </div>
                </div>
              </div>
              <div className="card rounded-3xl p-6 sm:p-8 border-l-4 border-l-amber-400">
                <div className="flex gap-4">
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-[rgba(245,158,11,0.12)] flex items-center justify-center">
                    <Scale size={20} className="text-amber-500" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-primary">A record that outlives election day</h3>
                    <p className="text-sm text-secondary leading-relaxed mt-2">Evidence-led accountability means the public can inspect results, question inconsistencies and keep institutions answerable after the headlines move on.</p>
                  </div>
                </div>
              </div>
              <div className="card rounded-3xl p-6 sm:p-8 border-l-4 border-l-blue-500">
                <div className="flex gap-4">
                  <div className="w-11 h-11 shrink-0 rounded-2xl bg-[rgba(59,130,246,0.10)] flex items-center justify-center">
                    <Network size={20} className="text-blue-500" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-primary">A network that crosses time zones</h3>
                    <p className="text-sm text-secondary leading-relaxed mt-2">Diaspora supporters amplify trusted information, open doors and give local monitors the practical backing needed to stay present.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-default bg-surface py-16 sm:py-24">
          <div className="section-wrapper">
            <div className="max-w-2xl mb-10 sm:mb-14">
              <span className="section-label">Choose your contribution</span>
              <h2 className="font-display text-3xl sm:text-5xl font-black text-primary leading-tight">There is work for your hands, wherever they are.</h2>
              <p className="text-secondary mt-4 leading-relaxed">The strongest election watch is built from many kinds of courage. Pick a first step and make it real.</p>
            </div>
            <div className="grid lg:grid-cols-3 gap-5">
              {PATHWAYS.map(({ icon: Icon, eyebrow, title, body, cta, href, tone }) => (
                <article key={title} className="card card-hover rounded-3xl p-6 sm:p-8 flex flex-col">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${tone}`}>
                    <Icon size={21} className="text-accent" />
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.17em] font-bold text-muted mt-7">{eyebrow}</p>
                  <h3 className="font-display text-2xl font-bold text-primary leading-tight mt-2">{title}</h3>
                  <p className="text-sm text-secondary leading-relaxed mt-4 flex-1">{body}</p>
                  <Link href={href} className="inline-flex items-center gap-2 text-sm font-bold text-accent mt-7 group">
                    {cta} <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section-wrapper py-16 sm:py-24 lg:py-32">
          <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-12 lg:gap-24">
            <div>
              <span className="section-label">How support becomes impact</span>
              <h2 className="font-display text-3xl sm:text-5xl font-black text-primary leading-[1.04]">From a decision abroad to a stronger record at home.</h2>
              <p className="text-secondary leading-relaxed mt-5">No grand gestures required. Consistent, accountable action compounds.</p>
              <div className="flex items-center gap-2 mt-8 text-xs font-semibold text-accent">
                <LockKeyhole size={15} /> Built around trust, verification and public evidence
              </div>
            </div>
            <div className="space-y-0">
              {STEPS.map((step, i) => (
                <div key={step.number} className="relative flex gap-5 sm:gap-7 pb-10 last:pb-0">
                  {i < STEPS.length - 1 && <span className="absolute left-[19px] top-10 bottom-0 w-px bg-[var(--border)]" />}
                  <span className="relative z-10 w-10 h-10 shrink-0 rounded-full bg-text text-[var(--bg)] flex items-center justify-center font-data text-xs">{step.number}</span>
                  <div className="pt-1">
                    <h3 className="font-display text-xl font-bold text-primary">{step.title}</h3>
                    <p className="text-sm text-secondary leading-relaxed mt-2 max-w-lg">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-dim py-16 sm:py-24">
          <div className="section-wrapper">
            <div className="grid sm:grid-cols-3 gap-4">
              <SignalCard icon={BadgeCheck} label="Independent by design" value="Non-partisan" detail="Visibility and verification come before political preference." />
              <SignalCard icon={BarChart3} label="Evidence in the open" value="Live results" detail="Follow public reporting and collation as the picture develops." />
              <SignalCard icon={HeartHandshake} label="Connected citizens" value="One network" detail="Local knowledge and diaspora reach, working in the same direction." />
            </div>
          </div>
        </section>

        <section className="section-wrapper py-16 sm:py-24">
          <div className="grid lg:grid-cols-[1fr_0.9fr] gap-12 items-start">
            <div className="card rounded-3xl p-7 sm:p-10 bg-[#102b1d] border-green-900/40 text-green-50">
              <Quote size={28} className="text-green-300 mb-7" />
              <blockquote className="font-display text-2xl sm:text-3xl font-bold leading-tight">“The country is not asking us to watch from a distance. It is asking us to help make the truth harder to hide.”</blockquote>
              <div className="flex items-center gap-3 mt-8 pt-6 border-t border-green-100/15">
                <div className="w-9 h-9 rounded-full bg-green-400 text-[#102b1d] flex items-center justify-center font-bold text-sm">ND</div>
                <div><p className="text-sm font-semibold">Nigerian diaspora community</p><p className="text-xs text-green-100/55 mt-0.5">A shared reason to stay involved</p></div>
              </div>
            </div>
            <div>
              <span className="section-label">Questions worth asking</span>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-primary mb-6">Bring your whole community with you.</h2>
              <div className="divide-y border-y border-default">
                {DIASPORA_FAQS.map((faq, i) => (
                  <div key={faq.q}>
                    <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full py-5 flex items-center justify-between gap-4 text-left">
                      <span className="font-display text-sm sm:text-base font-semibold text-primary">{faq.q}</span>
                      <ChevronDown size={17} className={`shrink-0 text-accent transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                    </button>
                    {openFaq === i && <p className="text-sm text-secondary leading-relaxed pb-5 pr-8 animate-fade-in">{faq.a}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="cta-section grain relative overflow-hidden py-16 sm:py-24">
          <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
          <div className="relative section-wrapper text-center">
            <span className="cta-badge"><Sparkles size={13} /> A practical invitation</span>
            <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black leading-tight cta-heading max-w-4xl mx-auto">Your voice can travel further than you think.</h2>
            <p className="cta-subtext max-w-2xl mx-auto mt-5 text-base leading-relaxed">Stand with the people documenting Nigeria’s elections. Give what you can, share what is verified and keep the public record alive.</p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 mt-9">
              <Link href="/donate" className="btn-primary justify-center px-8 py-4">Support the watch <ArrowRight size={16} /></Link>
              <Link href="/transparency" className="cta-ghost-link justify-center px-8 py-4">View our transparency <ShieldCheck size={16} /></Link>
            </div>
            <Link href="/contact" className="inline-flex items-center gap-2 text-xs font-semibold text-green-100/60 hover:text-green-100 mt-7"><Mail size={14} /> Have a diaspora partnership idea? Contact us</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}