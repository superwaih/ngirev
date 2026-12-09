'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Play, BookOpen, HeadphonesIcon, Share2,
  Download, ChevronDown, ArrowRight, Eye,
  Mail, Search, Users, Zap,
  Shield, FileText, Video, CheckCircle2,
  ExternalLink, Clock, ChevronRight, Star, X,
  ChevronLeft,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { RESOURCE_FAQS } from '@/data/publicFaq';
import {
  TUTORIAL_SERIES,
  GUIDELINE_SERIES,
  getSeriesNav,
} from '@/lib/resourceSeries';

// ─── Types ───────────────────────────────────────────────────────────────────

const TABS = ['Featured', 'Tutorials', 'Guidelines', 'Support'] as const;
type Tab = (typeof TABS)[number];

// ─── Static data ──────────────────────────────────────────────────────────────

const TUTORIALS = [
  {
    id: 1,
    title: 'How to Sign Up or Register on NGElectionPolls',
    desc: "Ready to become part of Nigeria's data-driven electoral movement? Walk through registration step-by-step — from verifying your email to choosing your polling unit and selecting your role.",
    duration: '3:42',
    category: 'Getting Started',
    views: '12.4K',
  },
  {
    id: 2,
    title: 'A Complete Tour of the NGElectionPolls Platform',
    desc: 'Get familiar with all key features — from uploading results to tracking real-time election insights. This tour shows you where everything lives and how to support transparent elections.',
    duration: '5:17',
    category: 'Platform Tour',
    views: '9.8K',
  },
  {
    id: 3,
    title: 'Understanding the Roles: Eyewitness vs Volunteer',
    desc: "Not sure whether to register as a Volunteer or an Eyewitness Reporter? This video breaks down both roles so you can choose how you want to contribute to election accountability.",
    duration: '4:08',
    category: 'Roles',
    views: '18.2K',
  },
  {
    id: 4,
    title: 'How to Upload Election Data or Incident Reports',
    desc: 'Learn how to submit verified election results directly from your polling unit. This guide walks you through result upload, incident reporting, and data integrity checks.',
    duration: '6:53',
    category: 'Reporting',
    views: '7.1K',
  },
  {
    id: 5,
    title: 'Holding Your Polling Unit Accountable — A Guide',
    desc: 'Login with your credentials, access polling unit results, and cross-check official INEC figures. Learn how to flag inconsistencies and escalate issues in real time.',
    duration: '7:21',
    category: 'Monitoring',
    views: '5.6K',
  },
  {
    id: 6,
    title: 'Using the AI Fact-Check & Verification System',
    desc: 'Understand how our AI cross-references submitted reports against official collation sheets. Learn how to read verification scores and appeal flagged submissions.',
    duration: '4:55',
    category: 'AI Tools',
    views: '11.3K',
  },
];

const GUIDELINES = [
  {
    id: 1,
    title: 'INEC Election Guidelines 2026 — Plain Language Summary',
    desc: 'Official guidelines issued by the Independent National Electoral Commission governing conduct at all polling units across 36 states and the FCT.',
    tag: 'Legal',
    pages: 48,
    updated: 'May 2026',
    file: '/inec-election-guidelines-2026-plain-language-summary.pdf',
  },
  {
    id: 2,
    title: 'Eyewitness Reporter Code of Conduct',
    desc: 'Defines ethical standards, behavioural expectations, and reporting protocols required of all accredited NGElectionPolls Eyewitness Reporters.',
    tag: 'Internal Policy',
    pages: 12,
    updated: 'May 2026',
    file: '/eyewitness-reporter-code-of-conduct.pdf',
  },
  {
    id: 3,
    title: 'Data Privacy & Submission Policy',
    desc: 'How your submitted data is stored, processed, anonymised, and shared — including reporter identity protection and GDPR compliance.',
    tag: 'Privacy',
    pages: 9,
    updated: 'May 2026',
    file: '/data-privacy-submission-policy.pdf',
  },
  {
    id: 4,
    title: 'Incident Escalation Procedures',
    desc: 'Step-by-step guide on what constitutes a reportable incident, escalation timelines, authority notification windows, and expected team response.',
    tag: 'Operations',
    pages: 15,
    updated: 'May 2026',
    file: '/incident-escalation-procedures.pdf',
  },
  {
    id: 5,
    title: 'Accreditation Requirements for Eyewitnesses',
    desc: 'All criteria a citizen must meet to become an accredited Eyewitness Reporter, including PVC verification, polling unit assignment, and training.',
    tag: 'Accreditation',
    pages: 6,
    updated: 'May 2026',
    file: '/accreditation-requirements-for-eyewitnesses.pdf',
  },
  {
    id: 6,
    title: "Electoral Act 2026 — Plain Language Summary",
    desc: "A plain-English interpretation of Nigeria's Electoral Act 2026, summarising key provisions relevant to polling unit monitoring and voter rights.",
    tag: 'Legal',
    pages: 22,
    updated: 'May 2026',
    file: '/electoral-act-2026-plain-language-summary.pdf',
  },
];

// accentClass maps to CSS: .res-hc-green / .res-hc-blue / .res-hc-purple
const HERO_CARDS = [
  {
    id: 'Tutorials' as Tab,
    badge: 'TUTORIALS',
    label: 'Tutorials',
    title: 'Watch tutorial videos on how NGElectionPolls works',
    icon: Video,
    accentClass: 'res-hc-green',
  },
  {
    id: 'Guidelines' as Tab,
    badge: 'GUIDELINES',
    label: 'Guidelines',
    title: 'Download INEC guidelines and NGElectionPolls reporter standards',
    icon: BookOpen,
    accentClass: 'res-hc-blue',
  },
  {
    id: 'Support' as Tab,
    badge: 'SUPPORT',
    label: 'Support',
    title: 'Reach our team and get the help you need, when you need it',
    icon: HeadphonesIcon,
    accentClass: 'res-hc-purple',
  },
] as const;

// ─── Intersection Observer hook ───────────────────────────────────────────────

function useReveal(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

// ─── Video thumbnail ──────────────────────────────────────────────────────────

function VideoThumb({ title, category, onPlay }: { title: string; category: string; onPlay?: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Play tutorial: ${title}`}
      onClick={onPlay}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPlay?.(); } }}
      className="relative aspect-video rounded-2xl overflow-hidden bg-[#030d06] cursor-pointer res-hc-green"
    >
      <div className="absolute inset-0 res-hc-bg" />
      <div className="absolute inset-0 bg-grid opacity-10" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full blur-3xl bg-accent/15 pointer-events-none" />

      {/* Brand */}
      <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
        <div className="w-5 h-5 rounded-md bg-accent flex items-center justify-center">
          <Eye size={9} className="text-white" />
        </div>
        <span className="text-[9px] font-bold text-white/55 tracking-wide">NGElectionPolls</span>
      </div>

      {/* Category */}
      <div className="absolute top-3 right-3 z-10 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-0.5 border border-white/10">
        <span className="text-[9px] font-bold text-white/70 uppercase tracking-wider">{category}</span>
      </div>

      {/* Ghost title */}
      <div className="absolute inset-0 flex items-center justify-center px-8 z-10">
        <p className="text-white/35 text-[11px] font-semibold text-center leading-snug group-hover:text-white/20 transition-colors">
          {title}
        </p>
      </div>

      {/* Play button */}
      <div className="absolute inset-0 flex items-center justify-center z-20">
        <div className="w-12 h-12 rounded-full bg-white/15 border border-white/25 backdrop-blur-sm flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:bg-white/25 group-hover:border-white/40">
          <Play size={17} className="text-white ml-0.5" fill="white" />
        </div>
      </div>

      {/* Hover tint */}
      <div className="absolute inset-0 bg-accent/8 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </div>
  );
}

// ─── Coming-soon modal ────────────────────────────────────────────────────────

function VideoComingSoonModal({ title, onClose }: { title: string; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-soon-title"
      onClick={onClose}
    >
      <div
        className="card relative w-full max-w-sm rounded-3xl p-7 text-center"
        onClick={e => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-primary hover:bg-glow transition-colors"
        >
          <X size={16} />
        </button>
        <div className="mx-auto w-14 h-14 rounded-2xl bg-glow flex items-center justify-center mb-4">
          <Video size={24} className="text-accent" />
        </div>
        <h3 id="video-soon-title" className="font-display text-lg font-bold text-primary mb-2">
          Video coming soon
        </h3>
        <p className="text-sm text-secondary leading-relaxed mb-1.5">
          <span className="font-semibold text-primary">&ldquo;{title}&rdquo;</span> is currently in production.
        </p>
        <p className="text-xs text-muted leading-relaxed mb-6">
          This tutorial video will be available here shortly. Check back soon!
        </p>
        <button type="button" onClick={onClose} className="btn-primary text-sm w-full justify-center">
          Got it
        </button>
      </div>
    </div>,
    document.body
  );
}

// ─── Series prev/next navigation strip ───────────────────────────────────────

function SeriesNavStrip({
  tab,
  id,
}: {
  tab: 'tutorials' | 'guidelines';
  id: number;
}) {
  const nav = getSeriesNav(tab, id);
  if (!nav) return null;
  const { series, position, prev, next } = nav;
  return (
    <div className="flex items-center justify-between mt-3 px-0.5 pt-2.5 border-t border-default">
      <span className="text-[9px] font-bold text-accent uppercase tracking-[0.14em]">
        {series.title} · {position + 1}/{series.items.length}
      </span>
      <div className="flex items-center gap-2">
        {prev ? (
          <a
            href={`#${prev.anchor}`}
            className="inline-flex items-center gap-1 text-[9px] font-semibold text-muted hover:text-accent transition-colors"
            aria-label="Previous in series"
          >
            <ChevronLeft size={10} />
            Prev
          </a>
        ) : (
          <span className="text-[9px] text-muted/40 select-none">Prev</span>
        )}
        <span className="text-muted/30 text-[9px]">|</span>
        {next ? (
          <a
            href={`#${next.anchor}`}
            className="inline-flex items-center gap-1 text-[9px] font-semibold text-muted hover:text-accent transition-colors"
            aria-label="Next in series"
          >
            Next
            <ChevronRight size={10} />
          </a>
        ) : (
          <span className="text-[9px] text-muted/40 select-none">Next</span>
        )}
      </div>
    </div>
  );
}

// ─── Video card ───────────────────────────────────────────────────────────────

function VideoCard({ item, index }: { item: (typeof TUTORIALS)[number]; index: number }) {
  const { ref, visible } = useReveal();
  const [soonOpen, setSoonOpen] = useState(false);
  // Anchor id from series metadata, falling back to generic form
  const nav = getSeriesNav('tutorials', item.id);
  const anchorId = nav ? nav.series.items[nav.position].anchor : `tutorial-${item.id}`;
  return (
    <div
      ref={ref}
      id={anchorId}
      data-delay={index}
      className={`group res-reveal ${visible ? 'res-shown' : ''} scroll-mt-24`}
    >
      {soonOpen && <VideoComingSoonModal title={item.title} onClose={() => setSoonOpen(false)} />}
      <VideoThumb title={item.title} category={item.category} onPlay={() => setSoonOpen(true)} />

      <div className="flex items-center justify-between mt-3.5 mb-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="res-caption-badge">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="6" width="20" height="12" rx="2"/>
              <path d="M8 12h2M14 12h2M8 16h8"/>
            </svg>
            Caption Enabled
          </span>
          <span className="flex items-center gap-1 text-[9px] text-muted font-data">
            <Clock size={8} />
            {item.duration}
          </span>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted hover:text-accent transition-colors px-2.5 py-1 rounded-lg hover:bg-glow cursor-pointer"
        >
          <Share2 size={10} />
          Share
        </button>
      </div>

      <h3 className="font-display text-[0.83rem] font-bold text-primary mb-2 leading-snug group-hover:text-accent transition-colors duration-200 cursor-pointer">
        {item.title}
      </h3>
      <p className="text-xs text-secondary leading-relaxed line-clamp-3">{item.desc}</p>
      <div className="flex items-center gap-1 mt-2.5">
        <Eye size={9} className="text-muted" />
        <span className="text-[9px] text-muted font-data">{item.views} views</span>
      </div>

      <SeriesNavStrip tab="tutorials" id={item.id} />
    </div>
  );
}

// ─── Guideline card ───────────────────────────────────────────────────────────

function GuidelineCard({ item, index }: { item: (typeof GUIDELINES)[number]; index: number }) {
  const { ref, visible } = useReveal();
  const file = (item as { file?: string }).file;
  const nav = getSeriesNav('guidelines', item.id);
  const anchorId = nav ? nav.series.items[nav.position].anchor : `guideline-${item.id}`;
  return (
    <div
      ref={ref}
      id={anchorId}
      data-delay={index}
      className={`card card-hover p-6 rounded-2xl group cursor-pointer res-reveal ${visible ? 'res-shown' : ''} scroll-mt-24`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-glow flex items-center justify-center shrink-0">
          <FileText size={18} className="text-accent" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-semibold text-muted">{item.pages}pp</span>
          <span className="badge-green text-[9px] py-0.5 px-2">PDF</span>
        </div>
      </div>

      <span className="block text-[9px] font-bold text-accent uppercase tracking-[0.14em] mb-2">
        {item.tag}
      </span>
      <h3 className="font-display text-sm font-bold text-primary mb-2 leading-snug group-hover:text-accent transition-colors duration-200">
        {item.title}
      </h3>
      <p className="text-xs text-secondary leading-relaxed mb-5">{item.desc}</p>

      <div className="flex items-center justify-between">
        {file ? (
          <a
            href={file}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[11px] font-semibold text-accent hover:gap-3 transition-all duration-200"
          >
            <Download size={12} />
            Download
            <ArrowRight size={11} className="opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </a>
        ) : (
          <button
            type="button"
            className="inline-flex items-center gap-2 text-[11px] font-semibold text-accent hover:gap-3 transition-all duration-200"
          >
            <Download size={12} />
            Download
            <ArrowRight size={11} className="opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
          </button>
        )}
        <span className="text-[9px] text-muted">Updated {item.updated}</span>
      </div>

      <SeriesNavStrip tab="guidelines" id={item.id} />
    </div>
  );
}

// ─── FAQ accordion item ───────────────────────────────────────────────────────

function FAQItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  const { ref, visible } = useReveal();
  return (
    <div
      ref={ref}
      data-delay={index}
      className={`border border-default rounded-2xl overflow-hidden bg-surface res-reveal ${visible ? 'res-shown' : ''}`}
    >
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open ? 'true' : 'false'}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-dim transition-colors cursor-pointer"
      >
        <span className="font-display text-sm font-semibold text-primary pr-4 leading-snug">{q}</span>
        <ChevronDown
          size={16}
          className={`text-accent shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      <div className={`res-faq-body ${open ? 'open' : ''}`}>
        <p className="px-6 pb-5 text-sm text-secondary leading-relaxed">{a}</p>
      </div>
    </div>
  );
}

// ─── Hero resource card ───────────────────────────────────────────────────────

function HeroResourceCard({
  card,
  index,
  onClick,
  active,
}: {
  card: (typeof HERO_CARDS)[number];
  index: number;
  onClick: () => void;
  active: boolean;
}) {
  const Icon = card.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      data-idx={index}
      className={`hero-res-card ${card.accentClass} relative rounded-3xl overflow-hidden text-left cursor-pointer group ${
        active ? 'res-hc-ring' : ''
      }`}
    >
      {/* Background */}
      <div className="absolute inset-0 res-hc-bg" />
      <div className="absolute inset-0 bg-grid opacity-15" />

      {/* Glow orb */}
      <div className="absolute -bottom-8 -right-8 w-40 h-40 res-hc-glow pointer-events-none" />

      {/* Floating icon motif */}
      <div className="absolute top-3 right-3 w-9 h-9 rounded-xl flex items-center justify-center opacity-30 group-hover:opacity-55 transition-opacity res-hc-icon-bg">
        <Icon size={18} className="res-hc-text" />
      </div>

      {/* Content */}
      <div className="relative z-10 p-5 sm:p-6">
        <span className="inline-block text-[9px] font-bold tracking-[0.18em] uppercase mb-4 px-2.5 py-1 rounded-full border res-hc-badge">
          {card.badge}
        </span>
        <p className="text-white text-sm font-semibold leading-snug pr-8">
          {card.title}
        </p>
        <div className="flex items-center gap-1.5 mt-4 text-white/50 text-[10px] font-medium group-hover:text-white/70 transition-colors">
          <span>Explore {card.label}</span>
          <ChevronRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>

      {/* Active underline */}
      {active && <div className="absolute bottom-0 left-0 right-0 h-0.5 res-hc-text bg-current" />}

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
    </button>
  );
}

// ─── Featured section ─────────────────────────────────────────────────────────

function FeaturedSection({ onTab }: { onTab: (t: Tab) => void }) {
  const { ref, visible } = useReveal();
  return (
    <div className="space-y-10">
      {/* Top 3 tutorials */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-lg font-bold text-primary">Most Watched Tutorials</h3>
            <p className="text-xs text-muted mt-0.5">Top tutorial videos picked by our team</p>
          </div>
          <button type="button" onClick={() => onTab('Tutorials')} className="text-xs font-semibold text-accent inline-flex items-center gap-1.5 hover:gap-2.5 transition-all">
            View all <ChevronRight size={13} />
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {TUTORIALS.slice(0, 3).map((item, i) => (
            <VideoCard key={item.id} item={item} index={i} />
          ))}
        </div>
      </div>

      {/* Top 3 guidelines */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-lg font-bold text-primary">Key Guidelines</h3>
            <p className="text-xs text-muted mt-0.5">Essential documents for every reporter</p>
          </div>
          <button type="button" onClick={() => onTab('Guidelines')} className="text-xs font-semibold text-accent inline-flex items-center gap-1.5 hover:gap-2.5 transition-all">
            View all <ChevronRight size={13} />
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {GUIDELINES.slice(0, 3).map((item, i) => (
            <GuidelineCard key={item.id} item={item} index={i} />
          ))}
        </div>
      </div>

      {/* Stats strip */}
      <div
        ref={ref}
        className={`grid grid-cols-2 sm:grid-cols-4 gap-4 res-reveal ${visible ? 'res-shown' : ''}`}
      >
        {[
          { icon: Video,    val: '6',     label: 'Tutorial Videos' },
          { icon: FileText, val: '6',     label: 'PDF Guides'      },
          { icon: Users,    val: '150K+', label: 'Active Reporters'},
          { icon: Star,     val: '4.9',   label: 'Average Rating'  },
        ].map(s => (
          <div key={s.label} className="card rounded-2xl p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-glow flex items-center justify-center shrink-0">
              <s.icon size={16} className="text-accent" />
            </div>
            <div>
              <div className="font-data text-base font-semibold text-primary">{s.val}</div>
              <div className="text-[10px] text-muted">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Tutorials section ────────────────────────────────────────────────────────

function TutorialsSection() {
  return (
    <div className="grid sm:grid-cols-2 gap-8">
      {TUTORIALS.map((item, i) => (
        <VideoCard key={item.id} item={item} index={i} />
      ))}
    </div>
  );
}

// ─── Guidelines section ───────────────────────────────────────────────────────

function GuidelinesSection() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {GUIDELINES.map((item, i) => (
        <GuidelineCard key={item.id} item={item} index={i} />
      ))}
    </div>
  );
}

// ─── Support section ──────────────────────────────────────────────────────────

const CONTACT_CARDS = [
  {
    icon: Mail,
    title: 'Email Support',
    desc: 'Send us a detailed message and our team will respond within 24 hours.',
    action: 'support@ngelectionpolls.ng',
    href: 'mailto:support@ngelectionpolls.ng',
    cardClass: 'bg-blue-500/5 border-blue-500/20',
    iconClass: 'text-blue-500',
    iconBg: 'bg-blue-500/10',
  },
  {
    icon: ExternalLink,
    title: 'Help Centre',
    desc: 'Browse our full knowledge base with step-by-step articles and guides.',
    action: 'Open Help Centre',
    href: '/resources#faq',
    cardClass: 'bg-accent/5 border-accent/20',
    iconClass: 'text-accent',
    iconBg: 'bg-glow',
  },
] as const;

function SupportSection() {
  return (
    <div className="space-y-10">
      {/* Contact cards */}
      <div className="grid sm:grid-cols-3 gap-5">
        {CONTACT_CARDS.map((c, i) => (
          <a
            key={c.title}
            href={c.href}
            data-delay={i}
            className={`res-contact-card card p-6 rounded-2xl border group hover:-translate-y-1 transition-all duration-300 ${c.cardClass}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${c.iconBg}`}>
              <c.icon size={18} className={c.iconClass} />
            </div>
            <h3 className="font-display text-sm font-bold text-primary mb-1">{c.title}</h3>
            <p className="text-xs text-secondary leading-relaxed mb-4">{c.desc}</p>
            <span className={`text-xs font-semibold ${c.iconClass} inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all`}>
              {c.action}
              <ArrowRight size={11} />
            </span>
          </a>
        ))}
      </div>

      {/* What we offer */}
      <div className="card rounded-3xl p-7 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-glow flex items-center justify-center shrink-0">
            <Shield size={22} className="text-accent" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-primary">How we support reporters</h3>
            <p className="text-sm text-muted">Every accredited Eyewitness Reporter has access to these resources</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            'Onboarding call for new Eyewitness Reporters',
            '24-hour support on election days',
            'Dedicated WhatsApp support group',
            'Video library covering all platform features',
            'Live training sessions before elections',
            'Incident escalation hotline number',
            'Identity protection and data privacy guarantee',
            'Direct feedback channel to our ops team',
          ].map(f => (
            <div key={f} className="flex items-start gap-2.5 text-sm text-secondary">
              <CheckCircle2 size={14} className="text-accent mt-0.5 shrink-0" />
              <span>{f}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 pt-6 border-t border-default flex flex-col sm:flex-row gap-3">
          <Link href="/role-select" className="btn-primary text-sm">
            Become a Reporter <ArrowRight size={15} />
          </Link>
          <Link href="/contact" className="btn-secondary text-sm">
            Contact Our Team
          </Link>
        </div>
      </div>

      {/* FAQ */}
      <div id="faq" className="scroll-mt-24">
        <div className="mb-7">
          <h3 className="font-display text-xl font-bold text-primary mb-1">Frequently Asked Questions</h3>
          <p className="text-sm text-muted">
            Can't find the answer?{' '}
            <Link href="/contact" className="text-accent hover:underline">Contact us</Link>.
          </p>
        </div>
        <div className="space-y-3">
          {RESOURCE_FAQS.map((f, i) => (
            <FAQItem key={f.q} q={f.q} a={f.a} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ResourcesPage() {
  const [activeTab, setActiveTab] = useState<Tab>('Featured');
  const [search, setSearch]       = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const switchTab = useCallback((tab: Tab) => {
    if (tab === activeTab) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setActiveTab(tab);
      setIsTransitioning(false);
    }, 150);
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-14 pb-10 sm:pt-16 sm:pb-12">
        <div className="absolute inset-0 bg-grid opacity-50 pointer-events-none" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[360px] rounded-full blur-3xl pointer-events-none bg-glow opacity-60" />

        <div className="section-wrapper">
          <div className="res-hero-eyebrow inline-flex items-center gap-2 mb-5 px-3.5 py-1.5 rounded-full border border-default bg-surface text-xs font-medium text-secondary shadow-sm">
            <Zap size={11} className="text-accent" />
            NGElectionPolls Resource Centre
          </div>

          <div className="res-hero-title">
            <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-accent mb-2">
              YOUR RESOURCE HUB:
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-primary leading-[1.08] tracking-display mb-4 max-w-2xl">
              Find training videos, INEC guidelines{' '}
              <span className="gradient-text">and support</span> — all in one place.
            </h1>
            <p className="text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
              Everything you need to become an effective NGElectionPolls Eyewitness Reporter
              or Volunteer — guides, tutorials, and live support.
            </p>
          </div>

          <div className="res-hero-search mt-7 flex items-center gap-3 max-w-lg">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search tutorials, guides, FAQs…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input-field pl-10 pr-4 py-3 w-full text-sm"
                aria-label="Search resources"
              />
            </div>
            <button type="button" className="btn-primary py-3 px-5 text-sm shrink-0">
              Search
            </button>
          </div>
        </div>
      </section>

      {/* ── HERO CARDS ─────────────────────────────────────────────────────── */}
      <section className="pb-10">
        <div className="section-wrapper">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {HERO_CARDS.map((card, i) => (
              <HeroResourceCard
                key={card.id}
                card={card}
                index={i}
                active={activeTab === card.id}
                onClick={() => switchTab(card.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── TABS + CONTENT ─────────────────────────────────────────────────── */}
      <section className="pb-20 lg:pb-28">
        <div className="section-wrapper">

          {/* Tab bar — active tab uses border-bottom via CSS (.res-tab-btn-active), no inline style needed */}
          <div
            className="flex items-center border-b border-default mb-10 overflow-x-auto scrollbar-hide"
            role="tablist"
            aria-label="Resource categories"
          >
            {TABS.map(tab => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => switchTab(tab)}
                className={`res-tab-btn shrink-0 ${activeTab === tab ? 'res-tab-btn-active' : ''}`}
              >
                {tab === 'Featured'   && <Star size={13} aria-hidden="true" />}
                {tab === 'Tutorials'  && <Video size={13} aria-hidden="true" />}
                {tab === 'Guidelines' && <BookOpen size={13} aria-hidden="true" />}
                {tab === 'Support'    && <HeadphonesIcon size={13} aria-hidden="true" />}
                {tab}
              </button>
            ))}
          </div>

          {/* Content — CSS class handles fade via [data-transitioning] selector */}
          <div
            className="res-tab-content"
            data-transitioning={isTransitioning ? 'true' : 'false'}
          >
            {activeTab === 'Featured'   && <FeaturedSection onTab={switchTab} />}
            {activeTab === 'Tutorials'  && <TutorialsSection />}
            {activeTab === 'Guidelines' && <GuidelinesSection />}
            {activeTab === 'Support'    && <SupportSection />}
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────────────── */}
      <section className="cta-section grain relative overflow-hidden py-16 lg:py-20">
        <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] rounded-full blur-3xl pointer-events-none bg-green-500/15" />
        <div className="relative section-wrapper text-center">
          <span className="cta-badge inline-flex items-center gap-1.5 mb-5">
            <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-[#4ade80]" />
            Ready to Get Started?
          </span>
          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight mb-4 cta-heading">
            Protect Democracy —<br />
            <span className="text-[#4ade80]">Become an Eyewitness</span>
          </h2>
          <p className="cta-subtext text-sm sm:text-base mb-8 max-w-xl mx-auto leading-relaxed">
            Join 150K+ verified reporters helping make Nigerian elections
            the most transparent in history.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/role-select" className="btn-primary text-sm px-7 py-3.5">
              Get Started <ArrowRight size={15} />
            </Link>
            <Link href="/contact" className="cta-ghost-link text-sm">
              Talk to Us <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}