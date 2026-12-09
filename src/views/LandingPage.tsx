'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight, CheckCircle2, Eye, Users, BarChart3,
  AlertTriangle, Clock, Wifi, Lock, Search,
  ChevronRight, Smartphone, Download, Star,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import FactCheckFab from '../components/FactCheckFab';

const HERO_STATS = [
  { value: 99,     suffix: '%',  label: 'Prediction Accuracy' },
  { value: 150000, suffix: '+',  label: 'Eyewitness Reporters' },
  { value: 37,     suffix: '',   label: 'States + FCT' },
  { value: 176000, suffix: '+',  label: 'Polling Units' },
];
function fmt(v: number, s: string) {
  if (v >= 1000) return `${(v / 1000).toFixed(0)}K${s}`;
  return `${v}${s}`;
}

const MINI_FEATURES = [
  { icon: Wifi,   title: 'Live Polling Unit Updates',  desc: 'Real-time reports from eyewitnesses across all 176,000+ units.' },
  { icon: Eye,    title: 'Full Transparency Tools',    desc: 'All reports are publicly available to maximise accountability.' },
  { icon: Lock,   title: 'Military-Grade Security',    desc: 'End-to-end encryption protects every eyewitness submission.' },
  { icon: Search, title: 'AI Fact-Check System',       desc: 'Submissions are auto-verified against official collation data.' },
];

const FOR_ROLES = [
  {
    id: 'eyewitness', label: 'Eyewitnesses',
    desc: "I'm applying to become an Eyewitness",
    subtitle: "Here's exactly what NGelectionpolls gives you",
    features: [
      'Real-time Election Result Collation at Polling Units',
      'Report Violence, Threats or Vote Buying instantly',
      'Confirm Election Start and End times',
      'Get Compensated for Reporting Activities',
    ],
    stat: '150K+', statLabel: 'verified eyewitnesses',
    cta: 'Become an Eyewitness', ctaHref: '/signup',
  },
  {
    id: 'subscriber', label: 'Subscribers',
    desc: "I want to follow election activities",
    subtitle: "Access verified, real-time election data",
    features: [
      'View Real-time Results at Polling Unit level',
      'Review, Confirm and Share Election Results',
      'Flag any Inconsistency in Collation',
      'Donate to Support an Eyewitness Reporter',
    ],
    stat: '25K+', statLabel: 'active subscribers',
    cta: 'Subscribe Now', ctaHref: '/signup',
  },
  {
    id: 'volunteer', label: 'Volunteers',
    desc: "I want to support the mission",
    subtitle: "Join the grassroots movement for transparent elections",
    features: [
      'Assist with Account Setup for new reporters',
      'Be part of our Grassroot Mobilisers',
      'Join the Eyewitness App Training Team',
      'Coordinate activities on Election Day',
    ],
    stat: '5,000+', statLabel: 'active volunteers',
    cta: 'Volunteer Today', ctaHref: '/signup',
  },
];

const MOBILE_FEATURES = [
  'Real-time Election Result Collation at the Polling Unit',
  'Reporting Issues of Violence or Threats',
  'Reports of Vote Buying, Ballot Box Snatching and Fraud',
  'Captures BVAS Accreditation Process',
  'Confirm Time of Election from Beginning to End',
];

// Avatar bg classes — avoids dynamic inline styles for static list
const AVATAR_BG = ['bg-green-700', 'bg-green-600', 'bg-green-800', 'bg-green-500', 'bg-green-400'];
const AVATAR_LABELS = ['A', 'B', 'C', 'D', 'E'];

// ─── Phone mockup ─────────────────────────────────────────────────────────────
function PhoneMockup() {
  return (
    <div className="relative w-[290px] mx-auto animate-float">
      {/* Glow halo */}
      <div className="absolute inset-8 rounded-full blur-3xl opacity-40 bg-glow scale-[1.4]" />

      {/* Device screenshot */}
      <img
        src="/hero-mobile.png"
        alt="NGelectionpolls mobile app dashboard"
        width={290}
        height={471}
        className="relative w-full h-auto [filter:drop-shadow(0_24px_40px_rgba(20,30,20,0.22))]"
      />

      {/* Floating badge — left */}
      <div className="absolute -left-10 top-1/4 card rounded-xl p-2.5 flex items-center gap-2 whitespace-nowrap shadow-card-md">
        <div className="w-6 h-6 rounded-full flex items-center justify-center bg-glow">
          <CheckCircle2 size={13} className="text-accent" />
        </div>
        <div>
          <div className="text-[9px] font-bold text-primary">Report Verified</div>
          <div className="text-[8px] text-muted">Lagos State · 2s ago</div>
        </div>
      </div>

      {/* Floating badge — right */}
      <div className="absolute -right-8 top-2/3 card rounded-xl p-2.5 shadow-card-md">
        <div className="text-[8px] font-semibold text-primary mb-0.5">Election Active</div>
        <div className="font-data text-[11px] text-accent font-medium">7 Days Left</div>
      </div>
    </div>
  );
}

// ─── Stats strip ─────────────────────────────────────────────────────────────
function StatsSection() {
  return (
    <div className="border-y border-default bg-surface">
      <div className="section-wrapper py-6 lg:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-0 lg:divide-x divide-[var(--border)]">
          {HERO_STATS.map((s, i) => (
            <div key={s.label} className="flex flex-col items-center text-center px-4 lg:px-6 py-2 lg:py-4">
              <span className="font-data text-3xl lg:text-4xl font-medium text-accent">
                {fmt(s.value, s.suffix)}
              </span>
              <span className="text-[10px] lg:text-xs text-muted font-medium mt-1.5 uppercase tracking-wider">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const [activeRole, setActiveRole] = useState('eyewitness');
  const role = FOR_ROLES.find(r => r.id === activeRole) ?? FOR_ROLES[0];

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="grain relative overflow-hidden pt-10 pb-16 lg:pt-20 lg:pb-32">
        <div className="absolute inset-0 bg-grid opacity-60 pointer-events-none" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[500px] rounded-full blur-3xl pointer-events-none bg-glow" />

        <div className="relative section-wrapper">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left copy */}
            <div className="flex flex-col items-start animate-fade-up">
              <div className="flex items-center gap-2 mb-5 lg:mb-7 px-3.5 py-1.5 rounded-full border border-default bg-surface shadow-sm text-[10px] lg:text-xs font-medium text-secondary">
                <span className="w-2 h-2 rounded-full animate-pulse-soft bg-[var(--accent)]" />
                Built for Monitoring Elections in Nigeria
              </div>

              <h1 className="font-display text-[2.2rem] sm:text-[3.4rem] lg:text-[3.9rem] font-bold leading-[1.1] tracking-tight text-primary mb-4 lg:mb-6">
                Our Independent<br />
                <span className="gradient-text">Election</span>{' '}
                Monitoring<br />
                <span className="text-accent">Application</span>
              </h1>

              <p className="text-sm lg:text-[1.05rem] text-secondary leading-relaxed mb-6 lg:mb-9 max-w-lg">
                The democratic process in Nigeria requires champions today more than ever.
                NGelectionpolls empowers citizens to report, verify, and share real-time
                election activities across{' '}
                <strong className="text-primary font-semibold">176,000+ polling units</strong>.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3 mb-8 lg:mb-10 w-full sm:w-auto">
                <Link href="/signup" className="btn-primary text-sm px-7 py-3.5 w-full sm:w-auto justify-center">
                  Get Started <ArrowRight size={16} />
                </Link>
                <Link href="/role-select" className="btn-secondary text-sm px-7 py-3.5 w-full sm:w-auto justify-center">
                  Sign In
                </Link>
              </div>

              {/* Social proof */}
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {AVATAR_LABELS.map((label, i) => (
                    <div
                      key={i}
                      className={`w-8 h-8 rounded-full border-2 border-page flex items-center justify-center text-white text-xs font-bold ${AVATAR_BG[i]}`}
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-0.5 mb-0.5">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} size={12} className="text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-muted">
                    Trusted by <span className="text-accent font-semibold">150K+</span> eyewitnesses
                  </p>
                </div>
              </div>
            </div>

            {/* Right — phone mockup */}
            <div className="flex justify-center lg:justify-end animate-fade-in delay-225">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </section>

      <StatsSection />

      {/* ── BUILT FOR ELECTION INTEGRITY ──────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-page">
        <div className="section-wrapper">
          <div className="text-center mb-16">
            <span className="section-label">Our Mission</span>
            <h2 className="font-display text-3xl lg:text-5xl font-bold text-primary mb-4">
              Built for Election <span className="gradient-text">Integrity</span>
            </h2>
            <p className="text-secondary max-w-2xl mx-auto leading-relaxed">
              We are building a citizen-led, tech-enabled election monitoring platform that empowers
              Nigerians to actively participate in safeguarding the integrity of our democratic process.
            </p>
          </div>

          {/* Feature block 1 */}
          <div className="space-y-6">
            <div className="card rounded-3xl overflow-hidden">
              <div className="grid lg:grid-cols-2 gap-0">
                <div className="p-8 lg:p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-glow">
                      <BarChart3 className="text-accent" size={20} />
                    </div>
                    <span className="badge-green">Feature #1</span>
                  </div>
                  <h3 className="font-display text-2xl lg:text-3xl font-bold text-primary mb-4">
                    Capture Election Activities
                  </h3>
                  <p className="text-secondary leading-relaxed mb-6 text-sm">
                    Eyewitnesses at polling units can capture and submit real-time reports of activities
                    whilst preventing fraud — contributing to a transparent and accountable election.
                  </p>
                  <ul className="space-y-3">
                    {[
                      'Real-time Election Result Collation at One Polling Unit',
                      'Reports on Over-voting at Polling Units',
                      'Confirm Time of Election from Beginning to End',
                    ].map(t => (
                      <li key={t} className="feature-check">
                        <CheckCircle2 size={15} className="text-accent mt-0.5 shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/role-select" className="btn-primary mt-8 self-start text-sm">
                    Submit Report <ArrowRight size={15} />
                  </Link>
                </div>
                {/* Visual panel */}
                <div className="bg-card p-8 lg:p-12 flex items-center justify-center min-h-[280px]">
                  <div className="w-full max-w-sm space-y-3">
                    {[
                      { label: 'Reports Submitted', value: '1,247', trend: '+12%' },
                      { label: 'Units Monitored',   value: '4,891', trend: '+8%'  },
                      { label: 'Verified Reports',  value: '99.1%', trend: '+2%'  },
                    ].map(item => (
                      <div key={item.label} className="card rounded-xl p-4 flex items-center justify-between">
                        <div>
                          <div className="text-xs text-muted mb-0.5">{item.label}</div>
                          <div className="font-data text-lg font-medium text-primary">{item.value}</div>
                        </div>
                        <span className="text-xs font-semibold text-accent px-2 py-1 rounded-lg bg-glow">
                          {item.trend}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Feature block 2 */}
            <div className="card rounded-3xl overflow-hidden">
              <div className="grid lg:grid-cols-2 gap-0">
                {/* Visual panel */}
                <div className="order-2 lg:order-1 bg-card p-8 lg:p-12 flex items-center justify-center min-h-[280px]">
                  <div className="w-full max-w-sm">
                    <div className="rounded-2xl p-5 border border-red-500/20 bg-red-500/5 mb-3">
                      <div className="flex items-center gap-2 mb-3">
                        <AlertTriangle size={16} className="text-red-500" />
                        <span className="text-xs font-bold text-red-600 dark:text-red-400">Incident Report</span>
                      </div>
                      <div className="space-y-2">
                        {[
                          { label: 'Location',      val: 'Ward 3, Kano Central', color: 'text-primary' },
                          { label: 'Incident Type', val: 'Vote Buying Attempt',  color: 'text-primary' },
                          { label: 'Status',        val: 'Under Investigation',  color: 'text-amber-500' },
                        ].map(r => (
                          <div key={r.label} className="flex justify-between text-xs">
                            <span className="text-muted">{r.label}</span>
                            <span className={`font-semibold ${r.color}`}>{r.val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="card rounded-xl p-3 flex items-center gap-2 text-xs">
                      <Clock size={13} className="text-accent shrink-0" />
                      <span className="text-secondary">Authorities notified · Response in 8 mins</span>
                    </div>
                  </div>
                </div>
                {/* Content */}
                <div className="order-1 lg:order-2 p-8 lg:p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-red-500/10">
                      <AlertTriangle className="text-red-500" size={20} />
                    </div>
                    <span className="badge-red">Feature #2</span>
                  </div>
                  <h3 className="font-display text-2xl lg:text-3xl font-bold text-primary mb-4">
                    Escalate Violent Incidences
                  </h3>
                  <p className="text-secondary leading-relaxed mb-6 text-sm">
                    Users can instantly escalate reports of violence or threats at polling units through
                    the platform, ensuring swift attention from authorities and observer networks.
                  </p>
                  <ul className="space-y-3">
                    {[
                      'Report Violent Disruption of Election at Polling Units',
                      'Report Issues of Vote Buying at Polling Units',
                      'Report Ballot Box Snatching and Fraudulent Activities',
                    ].map(t => (
                      <li key={t} className="feature-check">
                        <CheckCircle2 size={15} className="text-accent mt-0.5 shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/role-select" className="btn-primary mt-8 self-start text-sm">
                    Submit Report <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Mini features */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
            {MINI_FEATURES.map(f => (
              <div key={f.title} className="card card-hover p-6 rounded-2xl">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-glow mb-4">
                  <f.icon size={19} className="text-accent" />
                </div>
                <h4 className="font-display text-sm font-semibold text-primary mb-2">{f.title}</h4>
                <p className="text-xs text-muted leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHO IS IT FOR ─────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 border-y border-default bg-surface">
        <div className="section-wrapper">
          <div className="text-center mb-10">
            <span className="section-label">Inclusive Platform</span>
            <h2 className="font-display text-3xl lg:text-5xl font-bold text-primary mb-3">
              Who is NGelectionpolls <span className="gradient-text">for?</span>
            </h2>
            <p className="text-secondary">
              Choose your role to explore what NGelectionpolls does for you.
            </p>
          </div>

          {/* Tab bar */}
          <div className="flex justify-center mb-10">
            <div className="inline-flex gap-1 p-1 rounded-2xl border border-default bg-dim">
              {FOR_ROLES.map(r => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setActiveRole(r.id)}
                  className={`tab-btn${activeRole === r.id ? ' tab-btn-active' : ''}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content panel */}
          <div className="card rounded-3xl overflow-hidden">
            <div className="grid lg:grid-cols-2 gap-0">
              <div className="p-8 lg:p-12">
                <span className="badge-green mb-4 inline-flex">{role.label}</span>
                <h3 className="font-display text-2xl lg:text-3xl font-bold text-primary mb-2">
                  {role.desc}
                </h3>
                <p className="text-muted text-sm mb-6">{role.subtitle}</p>
                <ul className="space-y-3 mb-8">
                  {role.features.map(f => (
                    <li key={f} className="feature-check">
                      <CheckCircle2 size={15} className="text-accent mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href={role.ctaHref} className="btn-primary text-sm">
                  {role.cta} <ArrowRight size={15} />
                </Link>
              </div>
              <div className="bg-card flex flex-col items-center justify-center p-8 lg:p-12 min-h-[320px]">
                <div className="text-center mb-6">
                  <div className="font-data text-5xl text-accent mb-1">{role.stat}</div>
                  <div className="text-sm text-muted">{role.statLabel}</div>
                </div>
                <div className="card rounded-2xl p-5 w-full max-w-xs">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-glow">
                      <Users size={15} className="text-accent" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-primary">{role.label}</div>
                      <div className="text-[10px] text-muted">Growing community</div>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-dim">
                    <div className="progress-fill w-3/4" />
                  </div>
                  <div className="flex justify-between text-[9px] text-muted mt-1">
                    <span>0</span><span>Target: 200K</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MOBILE APP ────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-page">
        <div className="section-wrapper">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="section-label">iOS &amp; Android · Coming Soon</span>
              <h2 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-4">
                Take NGelectionpolls{' '}
                <span className="gradient-text">everywhere you go.</span>
              </h2>
              <p className="text-secondary leading-relaxed mb-7 text-sm">
                Our platform is fully optimised for mobile eyewitnesses, ensuring real-time
                election updates reach the public instantly — on iPhone and Android.
              </p>
              <ul className="space-y-3 mb-8">
                {MOBILE_FEATURES.map(f => (
                  <li key={f} className="feature-check">
                    <CheckCircle2 size={14} className="text-accent mt-0.5 shrink-0" />
                    <span className="text-sm">{f}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                {['App Store', 'Google Play'].map(store => (
                  <button key={store} type="button" className="btn-download">
                    <Download size={15} />
                    <span className="flex flex-col items-start leading-none">
                      <span className="text-[9px] opacity-60 font-normal mb-0.5">Download on the</span>
                      {store}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-6 text-xs text-muted">
                {['iOS', 'Android', 'All screen sizes', 'Offline support', 'Free to use'].map((t, i) => (
                  <span key={t} className="flex items-center gap-1">
                    {i === 0 && <Smartphone size={10} />}{t}
                    {i < 4 && <span className="ml-3.5 opacity-40">·</span>}
                  </span>
                ))}
              </div>
            </div>

            {/* Dual phones */}
            <div className="relative flex justify-center gap-5">
              {/* Phone 1 */}
              <div className="relative w-[196px] self-end mb-10">
                <img
                  src="/coming-soon-samsung.png"
                  alt="NGelectionpolls on Samsung Galaxy"
                  className="w-full h-auto [filter:drop-shadow(0_18px_30px_rgba(20,30,20,0.22))]"
                />
              </div>

              {/* Phone 2 */}
              <div className="relative w-[196px] self-start mt-10">
                <img
                  src="/coming-soon-iphone.png"
                  alt="NGelectionpolls on iPhone"
                  className="w-full h-auto [filter:drop-shadow(0_18px_30px_rgba(20,30,20,0.22))]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────────────────── */}
      <section className="cta-section grain relative overflow-hidden py-20 lg:py-28">
        <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full blur-3xl pointer-events-none bg-green-500/15" />
        <div className="relative section-wrapper text-center">
          <span className="cta-badge">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse-soft bg-[#4ade80]" />
            Join the Movement
          </span>
          <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-5 cta-heading">
            Ready to Join The Revolution<br />
            <span className="text-[#4ade80]">of Transparency</span>{' '}in Election Monitoring
          </h2>
          <p className="cta-subtext text-base lg:text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
            Join 150K+ Eyewitness Reporters who are using NGelectionpolls to protect
            the integrity of our election processes in Nigeria.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/role-select" className="btn-primary text-sm px-8 py-4">
              Get Started <ArrowRight size={16} />
            </Link>
            <Link href="/role-select" className="cta-ghost-link">
              Sign In <ChevronRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
      <FactCheckFab />
    </div>
  );
}