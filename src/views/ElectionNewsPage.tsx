'use client';

// Election News & Update — editorial newsroom page covering past, ongoing and
// upcoming Nigerian elections. Hero styled after the "Nigeria General Election"
// campaign banner (green/white, countdown strip, civic slogans).

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  Newspaper, CalendarDays, ShieldCheck, Users, Vote, Trophy, MapPin,
  ArrowRight, Radio, Clock, TrendingUp, Landmark, AlertTriangle, Megaphone,
  CheckCircle2, Timer, Mail, ChevronRight, BellRing, Eye, BadgeCheck,
  Heart, Share2, Check,
} from 'lucide-react';

/* ─── content ────────────────────────────────────────────────────────────── */

const OSUN_ELECTION_DATE = new Date('2026-08-15T08:00:00+01:00');
const PRES_NASS_2027_DATE = new Date('2027-01-16T08:00:00+01:00');
const GOV_ASSEMBLY_2027_DATE = new Date('2027-02-06T08:00:00+01:00');

const TICKER_ITEMS = [
  'BREAKING: APC declared winner of the 2026 Ekiti State gubernatorial election with 84.4% of votes counted',
  'INEC confirms Saturday, 15 August 2026 for the Osun State gubernatorial election',
  'Ekiti 2026: over 2,390 polling-unit result sheets (EC8A) uploaded to the results portal',
  'Observer mission commends peaceful conduct across Ekiti — flags vote-buying reports at some units',
  'Osun 2026: PVC collection window closes ahead of election day — check your collection centre',
  'NGelectionpolls deploys accredited eyewitnesses across all 30 LGAs of Osun State',
  '2027 General Elections: Presidential & National Assembly polls hold 16 January 2027 — Governorship & State Assembly follow 6 February 2027',
  'INEC Continuous Voter Registration (PVC) exercise now ongoing across all 36 states and the FCT — register or transfer before the cut-off',
];

type NewsCategory = 'Past Election' | 'Ongoing Coverage' | 'Upcoming Election';

const CAT_STYLE: Record<NewsCategory, { color: string; icon: typeof Trophy }> = {
  'Past Election': { color: '#16a34a', icon: Trophy },
  'Ongoing Coverage': { color: '#f59e0b', icon: Radio },
  'Upcoming Election': { color: '#0ea5e9', icon: CalendarDays },
};

interface NewsStory {
  id: string;
  category: NewsCategory;
  title: string;
  excerpt: string;
  date: string;
  readMins: number;
  href?: string;
  featured?: boolean;
  image?: string;
  imageAlt?: string;
  stats: { views: number; likes: number; shares: number };
}

const STORIES: NewsStory[] = [
  {
    id: 'ekiti-declared',
    category: 'Past Election',
    title: 'APC wins Ekiti 2026 governorship as INEC declares final result',
    excerpt:
      'The All Progressives Congress secured 308,418 votes (84.4%) across the state\'s 16 LGAs, with the Peoples Democratic Party a distant second on 39,077 votes. The result was declared on Saturday, 21 June 2026.',
    date: '21 Jun 2026', readMins: 4, href: '/results/ekiti-2026', featured: true,
    image: '/news/voting-nigeria.jpg', imageAlt: 'Voters at a polling unit during a Nigerian election',
    stats: { views: 48213, likes: 3172, shares: 1284 },
  },
  {
    id: 'ekiti-sheets',
    category: 'Past Election',
    title: 'Ekiti 2026: polling-unit result sheets published for public scrutiny',
    excerpt:
      '2,390 of 2,445 EC8A result sheets are now viewable polling unit by polling unit — drill from state to LGA, ward and unit level and compare uploads against announced figures.',
    date: '22 Jun 2026', readMins: 3, href: '/results/ekiti-2026',
    image: '/news/ballot-logistics.jpg', imageAlt: 'INEC officials handling election materials',
    stats: { views: 21406, likes: 1489, shares: 662 },
  },
  {
    id: 'ekiti-incidents',
    category: 'Past Election',
    title: 'Observer mission: peaceful poll, but vote-buying and BVAS hitches reported',
    excerpt:
      'Accredited observers reported BVAS malfunctions at about 13% of sampled units and cash-for-votes activity near some polling units, while praising early deployment and overall calm.',
    date: '23 Jun 2026', readMins: 5, href: '/results/ekiti-2026',
    image: '/news/bvas-device.jpg', imageAlt: 'A BVAS accreditation device used at Nigerian polling units',
    stats: { views: 17852, likes: 926, shares: 431 },
  },
  {
    id: 'osun-date',
    category: 'Upcoming Election',
    title: 'INEC fixes 15 August 2026 for the Osun State gubernatorial election',
    excerpt:
      'The commission confirmed the timetable for the off-cycle governorship poll: campaigns close 48 hours before election day, with accreditation and voting opening 8:30 a.m. across all 30 LGAs.',
    date: '02 Jul 2026', readMins: 3, featured: true,
    image: '/news/inec-hq.jpg', imageAlt: 'INEC headquarters in Abuja',
    stats: { views: 32547, likes: 2093, shares: 1121 },
  },
  {
    id: 'osun-eyewitness',
    category: 'Ongoing Coverage',
    title: 'NGelectionpolls to deploy accredited eyewitnesses across Osun State',
    excerpt:
      'Our monitoring network is recruiting and certifying volunteers in all 332 wards to report turnout, incidents and results in real time on election day — just as we did in Ekiti.',
    date: '10 Jul 2026', readMins: 2, href: '/role-select',
    image: '/news/voting-nigeria.jpg', imageAlt: 'Voters queueing at a Nigerian polling unit',
    stats: { views: 9634, likes: 741, shares: 289 },
  },
  {
    id: 'osun-pvc',
    category: 'Upcoming Election',
    title: 'Osun 2026: last-mile PVC collection drive begins in all 30 LGAs',
    excerpt:
      'INEC state offices have opened weekend collection windows so registered voters can pick up their permanent voter cards before the register closes for election day.',
    date: '12 Jul 2026', readMins: 3,
    image: '/news/pvc-registration.jpg', imageAlt: 'Nigerians registering for their permanent voter cards',
    stats: { views: 12318, likes: 864, shares: 402 },
  },
  {
    id: 'cvr-extension',
    category: 'Ongoing Coverage',
    title: 'INEC extends voter registration to 24 July, unveils full self-service option',
    excerpt:
      'The commission has extended the ongoing nationwide Continuous Voter Registration by two weeks — from 10 to 24 July 2026 — and launched an online self-service portal so eligible Nigerians can complete registration without visiting an office.',
    date: '04 Jul 2026', readMins: 4, featured: true,
    image: '/news/ondo-cvr-awareness.jpg', imageAlt: 'Participants at a voter registration awareness drive ahead of the CVR deadline',
    stats: { views: 27904, likes: 1957, shares: 1466 },
  },
  {
    id: 'inec-2027-funding',
    category: 'Upcoming Election',
    title: 'INEC: over ₦500 billion released for 2027 election preparations',
    excerpt:
      'The commission says funding for the 2027 general elections has been secured early, covering procurement of election technology, logistics and the expansion of polling units nationwide.',
    date: '09 Jul 2026', readMins: 3,
    image: '/news/inec-hq.jpg', imageAlt: 'INEC headquarters in Abuja',
    stats: { views: 15271, likes: 803, shares: 517 },
  },
  {
    id: 'general-2027',
    category: 'Upcoming Election',
    title: '2027 General Elections: INEC confirms January and February polling dates',
    excerpt:
      'Nigerians will elect the President, 109 Senators and 360 House of Representatives members on 16 January 2027, with Governorship and State House of Assembly elections following on 6 February 2027.',
    date: '14 Jul 2026', readMins: 4,
    image: '/news/ballot-logistics.jpg', imageAlt: 'INEC officials preparing election materials',
    stats: { views: 38166, likes: 2648, shares: 1893 },
  },
  {
    id: 'pvc-cvr',
    category: 'Ongoing Coverage',
    title: 'PVC registration exercise ongoing across all 36 states and the FCT',
    excerpt:
      'INEC\'s Continuous Voter Registration is live nationwide — new registrations, transfers and card replacements are being processed at state and LGA offices ahead of the 2027 general elections.',
    date: '15 Jul 2026', readMins: 3,
    image: '/news/cvr-registration.jpg', imageAlt: 'A continuous voter registration session in Nigeria',
    stats: { views: 19542, likes: 1174, shares: 908 },
  },
];

const EKITI_SCORE = {
  winner: {
    firstName: 'Biodun', lastName: 'Oyebanji', party: 'APC',
    votes: '308,418', pct: 84.4, photo: '/candidates/oyebanji-apc.jpg',
  },
  runnerUp: {
    firstName: 'Oluwole', lastName: 'Oluyede', party: 'PDP',
    votes: '39,077', pct: 10.7, photo: '/candidates/oluyede-pdp.jpg',
  },
  lgasWon: 16, lgasTotal: 16, leadVotes: '269,341',
};

const EKITI_STATS = [
  { label: 'Valid Votes', value: '365,304', icon: Vote },
  { label: 'Turnout', value: '35.4%', icon: TrendingUp },
  { label: 'Accredited', value: '383,531', icon: BadgeCheck },
  { label: 'Registered', value: '1,083,421', icon: Users },
];

const OSUN_FACTS = [
  { label: 'Election Day', value: 'Sat, 15 Aug 2026', icon: CalendarDays },
  { label: 'LGAs', value: '30', icon: MapPin },
  { label: 'Wards', value: '332', icon: Landmark },
  { label: 'Polls Open', value: '8:30 AM', icon: Clock },
];

const GENERAL_2027 = [
  {
    id: 'pres-nass',
    title: 'Presidential & National Assembly',
    date: 'Saturday, 16 January 2027',
    target: PRES_NASS_2027_DATE,
    details: ['President & Vice President', 'Senate — 109 seats', 'House of Representatives — 360 seats'],
    icon: Landmark,
  },
  {
    id: 'gov-assembly',
    title: 'Governorship & State Assembly',
    date: 'Saturday, 6 February 2027',
    target: GOV_ASSEMBLY_2027_DATE,
    details: ['State Governors', 'State Houses of Assembly', 'Held three weeks after the presidential poll'],
    icon: Vote,
  },
];

const PVC_STEPS = [
  { title: 'Register or transfer', desc: 'New voters register; existing voters can transfer to a new polling unit or replace damaged/lost cards.' },
  { title: 'Biometric capture', desc: 'Fingerprints and photograph are captured at your state or LGA INEC office.' },
  { title: 'Collect your PVC', desc: 'Pick up your permanent voter card at the centre where you registered before the cut-off.' },
];

const OSUN_MILESTONES = [
  { date: '02 Jul 2026', title: 'Election timetable confirmed', desc: 'INEC publishes the official timetable and guidelines for the poll.', done: true },
  { date: '12 Jul 2026', title: 'PVC collection drive', desc: 'Weekend collection windows open across all 30 LGAs.', done: true },
  { date: '25 Jul 2026', title: 'Final voter register published', desc: 'Certified register displayed for claims and objections.', done: false },
  { date: '06 Aug 2026', title: 'Campaigns close', desc: 'All rallies and campaign activity end 48 hours to the poll.', done: false },
  { date: '15 Aug 2026', title: 'Election day', desc: 'Accreditation and voting open 8:30 a.m. — live coverage here.', done: false },
];

/* ─── countdown (client-only to avoid hydration mismatch) ────────────────── */

function useCountdown(target: Date) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return useMemo(() => {
    if (!now) return null;
    const diff = Math.max(0, target.getTime() - now.getTime());
    const days = Math.floor(diff / 86_400_000);
    const hours = Math.floor((diff % 86_400_000) / 3_600_000);
    const minutes = Math.floor((diff % 3_600_000) / 60_000);
    const seconds = Math.floor((diff % 60_000) / 1000);
    return { days, hours, minutes, seconds };
  }, [now, target]);
}

function CountdownUnit({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="rounded-xl bg-accent text-white px-3 py-2.5 sm:px-4 sm:py-3 text-center min-w-[64px] sm:min-w-[76px] shadow-sm">
      <p className="font-data text-xl sm:text-2xl font-black leading-none tabular-nums">
        {value === null ? '––' : String(value).padStart(2, '0')}
      </p>
      <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.15em] mt-1 text-white/80">{label}</p>
    </div>
  );
}

/* ─── small shared pieces ────────────────────────────────────────────────── */

function SectionHeading({ icon: Icon, eyebrow, title, sub }: {
  icon: typeof Newspaper; eyebrow: string; title: string; sub?: string;
}) {
  return (
    <div className="mb-6 sm:mb-8">
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-2">
        <Icon size={14} /> {eyebrow}
      </p>
      <h2 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight">{title}</h2>
      {sub && <p className="text-sm text-muted mt-2 max-w-2xl leading-relaxed">{sub}</p>}
    </div>
  );
}

const ENGAGE_KEY = 'ng-news-engagement-v1';

interface EngageState {
  liked?: boolean;
  shared?: number;
  viewed?: boolean;
}
type EngagementMap = Record<string, EngageState>;

function formatCount(n: number) {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(n);
}

function EngagementBar({ story, engagement, onLike, onShare, justShared }: {
  story: NewsStory;
  engagement: EngageState | undefined;
  onLike: (id: string) => void;
  onShare: (story: NewsStory) => void;
  justShared: boolean;
}) {
  const liked = engagement?.liked ?? false;
  const views = story.stats.views + (engagement?.viewed ? 1 : 0);
  const likes = story.stats.likes + (liked ? 1 : 0);
  const shares = story.stats.shares + (engagement?.shared ?? 0);
  return (
    <div className="flex items-center gap-1.5 text-muted">
      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold font-data"
        title={`${views.toLocaleString()} views`}>
        <Eye size={14} /> {formatCount(views)}
      </span>
      <button type="button" onClick={() => onLike(story.id)} aria-pressed={liked}
        aria-label={liked ? 'Unlike this story' : 'Like this story'}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold font-data transition-colors ${liked
          ? 'text-accent bg-glow'
          : 'hover:text-primary hover:bg-dim'}`}>
        <Heart size={14} className={liked ? 'fill-current' : ''} /> {formatCount(likes)}
      </button>
      <button type="button" onClick={() => onShare(story)}
        aria-label="Share this story"
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-bold font-data transition-colors ${justShared
          ? 'text-accent bg-glow'
          : 'hover:text-primary hover:bg-dim'}`}>
        {justShared ? <Check size={14} /> : <Share2 size={14} />} {justShared ? 'Copied' : formatCount(shares)}
      </button>
    </div>
  );
}

function CategoryPill({ category }: { category: NewsCategory }) {
  const s = CAT_STYLE[category];
  const Icon = s.icon;
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full"
      style={{ background: `${s.color}1a`, color: s.color }}>
      <Icon size={11} /> {category}
    </span>
  );
}

/* ─── page ───────────────────────────────────────────────────────────────── */

export default function ElectionNewsPage() {
  const countdown = useCountdown(OSUN_ELECTION_DATE);
  const presCountdown = useCountdown(PRES_NASS_2027_DATE);
  const govCountdown = useCountdown(GOV_ASSEMBLY_2027_DATE);
  const countdown2027: Record<string, ReturnType<typeof useCountdown>> = {
    'pres-nass': presCountdown,
    'gov-assembly': govCountdown,
  };
  const [email, setEmail] = useState('');
  const [engagement, setEngagement] = useState<EngagementMap>({});
  const [justSharedId, setJustSharedId] = useState<string | null>(null);

  useEffect(() => {
    let stored: EngagementMap = {};
    try {
      stored = JSON.parse(localStorage.getItem(ENGAGE_KEY) ?? '{}') as EngagementMap;
    } catch { /* corrupted storage — start fresh */ }
    const next: EngagementMap = { ...stored };
    for (const s of STORIES) {
      next[s.id] = { ...next[s.id], viewed: true };
    }
    setEngagement(next);
    try { localStorage.setItem(ENGAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  }, []);

  const persistEngagement = (updater: (prev: EngagementMap) => EngagementMap) => {
    setEngagement(prev => {
      const next = updater(prev);
      try { localStorage.setItem(ENGAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  };

  const handleLike = (id: string) => {
    persistEngagement(prev => {
      const cur = prev[id] ?? {};
      return { ...prev, [id]: { ...cur, liked: !cur.liked } };
    });
  };

  const handleShare = async (story: NewsStory) => {
    const url = `${window.location.origin}${story.href ?? '/news'}`;
    let shared = false;
    if (navigator.share) {
      try {
        await navigator.share({ title: story.title, text: story.excerpt, url });
        shared = true;
      } catch { /* user cancelled or share failed — fall back to clipboard */ }
    }
    if (!shared) {
      try {
        await navigator.clipboard.writeText(url);
        shared = true;
        setJustSharedId(story.id);
        setTimeout(() => setJustSharedId(cur => (cur === story.id ? null : cur)), 2000);
      } catch { /* clipboard unavailable */ }
    }
    if (shared) {
      persistEngagement(prev => {
        const cur = prev[story.id] ?? {};
        return { ...prev, [story.id]: { ...cur, shared: (cur.shared ?? 0) + 1 } };
      });
    }
  };
  const [subscribed, setSubscribed] = useState(false);
  const featured = STORIES.filter(s => s.featured);
  const rest = STORIES.filter(s => !s.featured);

  return (
    <div className="min-h-screen bg-page">
      <Navbar />
      <main>
        {/* ── hero — custom newsroom composition (no stock imagery) ── */}
        <section className="relative overflow-hidden border-b border-dim">
          {/* layered background: glow washes + dot grid + flag stripe */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full opacity-60"
              style={{ background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)' }} />
            <div className="absolute -bottom-40 right-[-120px] w-[560px] h-[560px] rounded-full opacity-50"
              style={{ background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)' }} />
            <div className="absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage: 'radial-gradient(color-mix(in srgb, var(--accent) 22%, transparent) 1px, transparent 1px)',
                backgroundSize: '26px 26px',
                maskImage: 'radial-gradient(ellipse 80% 70% at 70% 30%, black 0%, transparent 75%)',
                WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 70% 30%, black 0%, transparent 75%)',
              }} />
            <div className="absolute top-0 inset-x-0 h-1 flex" >
              <span className="flex-1 bg-accent" /><span className="flex-1 bg-transparent" /><span className="flex-1 bg-accent" />
            </div>
          </div>

          <div className="section-wrapper relative py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* left — headline, countdown, CTAs */}
              <div className="lg:col-span-7">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-4">
                  <span className="w-8 h-px bg-accent inline-block" /> Federal Republic of Nigeria
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-primary leading-[1.05]">
                  Election News
                  <span className="block text-accent">&amp; Update</span>
                </h1>
                <p className="mt-4 text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                  Your vote. Your voice. <span className="font-bold text-primary">Our future.</span>{' '}
                  Verified reporting on past, ongoing and upcoming Nigerian elections — from declared
                  results to election-day countdowns.
                </p>

                {/* countdown */}
                <div className="mt-8">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-3">
                    <Timer size={13} /> Countdown to Osun Election Day
                  </p>
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <CountdownUnit value={countdown?.days ?? null} label="Days" />
                    <span className="font-data text-xl font-black text-muted">:</span>
                    <CountdownUnit value={countdown?.hours ?? null} label="Hours" />
                    <span className="font-data text-xl font-black text-muted">:</span>
                    <CountdownUnit value={countdown?.minutes ?? null} label="Minutes" />
                    <span className="font-data text-xl font-black text-muted">:</span>
                    <CountdownUnit value={countdown?.seconds ?? null} label="Seconds" />
                  </div>
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <Link href="/results/ekiti-2026"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                    <Trophy size={16} /> Ekiti 2026 Final Result
                  </Link>
                  <a href="#osun-2026"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-dim bg-card px-5 py-3 text-sm font-bold text-primary transition hover:border-accent">
                    <CalendarDays size={16} /> Osun 2026 Preview
                  </a>
                </div>
              </div>

              {/* right — live snapshot card cluster */}
              <div className="lg:col-span-5 relative">
                <div className="absolute -inset-6 rounded-[32px] opacity-70 pointer-events-none" aria-hidden="true"
                  style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--accent-glow) 0%, transparent 70%)' }} />

                <div className="relative space-y-4">
                  {/* declared result card */}
                  <div className="card p-5 shadow-lg">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-accent">
                        <BadgeCheck size={13} /> Result Declared
                      </p>
                      <span className="text-[10px] font-data text-muted">21 Jun 2026</span>
                    </div>
                    <p className="text-xs font-bold text-muted uppercase tracking-widest">Ekiti State · Gubernatorial</p>
                    <div className="mt-3 space-y-2.5">
                      {[
                        { party: 'APC', votes: '308,418', pct: 84.4, win: true },
                        { party: 'PDP', votes: '39,077', pct: 10.7, win: false },
                        { party: 'Others', votes: '17,809', pct: 4.9, win: false },
                      ].map(r => (
                        <div key={r.party}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className={`font-black ${r.win ? 'text-primary' : 'text-muted'}`}>
                              {r.party}{r.win && <span className="ml-1.5 text-[9px] font-bold text-accent uppercase">Winner</span>}
                            </span>
                            <span className="font-data text-muted">{r.votes} · {r.pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-dim overflow-hidden">
                            <div className={`h-full rounded-full ${r.win ? 'bg-accent' : 'bg-dim'}`}
                              style={{ width: `${r.pct}%`, background: r.win ? undefined : 'color-mix(in srgb, var(--text-3) 45%, transparent)' }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <Link href="/results/ekiti-2026"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
                      Full breakdown <ArrowRight size={13} />
                    </Link>
                  </div>

                  {/* next poll card */}
                  <div className="card p-5 shadow-lg sm:ml-8">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-xl grid place-items-center shrink-0 bg-accent text-white">
                          <Vote size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[10px] font-black uppercase tracking-widest text-muted">Next Poll</p>
                          <p className="text-sm font-black text-primary truncate">Osun Gubernatorial</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-data text-2xl font-black text-accent leading-none tabular-nums">
                          {countdown ? countdown.days : '––'}
                        </p>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-muted mt-0.5">days left</p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-dim flex items-center justify-between text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays size={12} /> Sat, 15 Aug 2026</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin size={12} /> 30 LGAs · 332 wards</span>
                    </div>
                  </div>

                  {/* monitoring pill */}
                  <div className="flex items-center gap-3 rounded-2xl border border-dim bg-card/70 backdrop-blur px-4 py-3 sm:ml-4">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent" />
                    </span>
                    <p className="text-xs text-secondary">
                      <span className="font-bold text-primary">Monitoring network active</span> — eyewitnesses deploying across Osun State
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* civic strip */}
          <div className="relative border-t border-dim bg-card/80 backdrop-blur">
            <div className="section-wrapper py-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { icon: CalendarDays, top: 'Election Day', bottom: 'Saturday, 15 August 2026' },
                { icon: ShieldCheck, top: 'Your Vote', bottom: 'Your Power' },
                { icon: Users, top: 'Be Informed', bottom: 'Be Involved' },
                { icon: CheckCircle2, top: 'Vote Wisely', bottom: 'Vote Responsibly' },
              ].map(item => (
                <div key={item.top} className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full grid place-items-center shrink-0 bg-glow text-accent">
                    <item.icon size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary truncate">{item.top}</p>
                    <p className="text-[11px] text-muted truncate">{item.bottom}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── breaking ticker ── */}
        <section aria-label="Breaking news" className="border-b border-dim bg-card overflow-hidden">
          <div className="section-wrapper flex items-center gap-3 py-2.5">
            <span className="shrink-0 inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white bg-red-600 rounded-md px-2 py-1">
              <Radio size={11} className="animate-pulse" /> Live
            </span>
            <div className="relative flex-1 overflow-hidden">
              <div className="flex gap-10 whitespace-nowrap animate-[news-ticker_55s_linear_infinite] hover:[animation-play-state:paused]">
                {[...TICKER_ITEMS, ...TICKER_ITEMS].map((t, i) => (
                  <span key={i} className="text-xs text-secondary inline-flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block shrink-0" /> {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <style jsx global>{`
            @keyframes news-ticker {
              0% { transform: translateX(0); }
              100% { transform: translateX(-50%); }
            }
            @media (prefers-reduced-motion: reduce) {
              .animate-\\[news-ticker_55s_linear_infinite\\] { animation: none !important; }
            }
          `}</style>
        </section>

        {/* ── featured stories ── */}
        <section className="section-wrapper py-12 sm:py-16">
          <SectionHeading icon={Newspaper} eyebrow="Top Stories" title="Featured Election Coverage"
            sub="The biggest developments across Nigeria's election calendar, verified by our monitoring desk." />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {featured.map(s => (
              <article key={s.id} className="card overflow-hidden flex flex-col hover:border-accent transition-colors">
                {s.image && (
                  <div className="relative h-44 sm:h-52 shrink-0">
                    <img src={s.image} alt={s.imageAlt ?? s.title}
                      className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" aria-hidden="true" />
                  </div>
                )}
                <div className="p-5 sm:p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <CategoryPill category={s.category} />
                  <span className="text-[11px] text-muted font-data shrink-0 flex items-center gap-1.5">
                    <Clock size={11} /> {s.date}
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-black text-primary leading-snug">{s.title}</h3>
                <p className="text-sm text-secondary leading-relaxed mt-2 flex-1">{s.excerpt}</p>
                <div className="flex items-center justify-between gap-2 flex-wrap mt-4 pt-4 border-t border-dim">
                  <EngagementBar story={s} engagement={engagement[s.id]}
                    onLike={handleLike} onShare={handleShare} justShared={justSharedId === s.id} />
                  <span className="text-[11px] text-muted">{s.readMins} min read · NGelectionpolls Desk</span>
                </div>
                <div className="flex items-center justify-end gap-3 mt-2">
                  {s.href ? (
                    <Link href={s.href} className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
                      Full coverage <ArrowRight size={13} />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted">
                      <BellRing size={13} /> Updates to follow
                    </span>
                  )}
                </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── Ekiti 2026 result update ── */}
        <section className="border-y border-dim bg-card">
          <div className="section-wrapper py-12 sm:py-16">
            <SectionHeading icon={Trophy} eyebrow="Past Election · Result Declared" title="2026 Ekiti State Gubernatorial Election"
              sub="Result declared Saturday, 21 June 2026. Explore the full breakdown — party standings, LGA/ward/polling-unit drilldowns, demographics, upload monitoring and the incident report." />

            {/* result scorecard */}
            <div className="rounded-3xl border border-dim bg-page overflow-hidden shadow-sm">
              {/* card header */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-dim bg-card">
                <span className="inline-flex items-center gap-2.5 rounded-xl border border-dim bg-page px-3 py-1.5">
                  <CalendarDays size={14} className="text-accent" />
                  <span className="leading-tight">
                    <span className="block text-[9px] font-black uppercase tracking-widest text-accent">Election Day</span>
                    <span className="block text-[11px] font-bold text-primary">Saturday, 20 June 2026</span>
                  </span>
                </span>
                <p className="hidden md:block text-[11px] font-black uppercase tracking-[0.25em] text-muted">
                  Ekiti State Governorship · Final Results
                </p>
                <span className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-white">
                    <CheckCircle2 size={12} /> Declared
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-dim bg-page px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-primary">
                    Collation Complete
                  </span>
                </span>
              </div>

              {/* face-off */}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch">
                {/* winner */}
                <div className="relative p-5 sm:p-6 flex items-center gap-4 sm:gap-5">
                  <div className="absolute inset-0 bg-glow opacity-60 pointer-events-none" aria-hidden="true" />
                  <img src={EKITI_SCORE.winner.photo} alt={`${EKITI_SCORE.winner.firstName} ${EKITI_SCORE.winner.lastName}`}
                    className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-accent shrink-0" />
                  <div className="relative min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-white mb-2">
                      <Trophy size={10} /> Winner
                    </span>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{EKITI_SCORE.winner.firstName}</p>
                    <p className="font-display text-xl sm:text-2xl font-black text-primary uppercase leading-tight truncate">
                      {EKITI_SCORE.winner.lastName}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">
                      <span className="font-black text-accent">{EKITI_SCORE.winner.party}</span> · {EKITI_SCORE.winner.votes} votes
                    </p>
                    <p className="font-data text-3xl sm:text-4xl font-black text-accent leading-none mt-2">
                      {EKITI_SCORE.winner.pct}<span className="text-lg">%</span>
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted mt-1">of valid votes</p>
                  </div>
                </div>

                {/* centre — LGAs won */}
                <div className="flex md:flex-col items-center justify-center gap-3 px-6 py-4 md:py-6 border-y md:border-y-0 md:border-x border-dim bg-card">
                  <span className="w-11 h-11 rounded-2xl grid place-items-center bg-accent text-white shrink-0">
                    <Landmark size={18} />
                  </span>
                  <div className="text-center">
                    <p className="font-data text-3xl font-black text-primary leading-none">
                      {EKITI_SCORE.lgasWon}<span className="text-base text-muted">/{EKITI_SCORE.lgasTotal}</span>
                    </p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-muted mt-1.5 max-w-[110px]">
                      LGAs won by the winner
                    </p>
                  </div>
                </div>

                {/* runner-up */}
                <div className="p-5 sm:p-6 flex items-center gap-4 sm:gap-5 md:flex-row-reverse md:text-right">
                  <img src={EKITI_SCORE.runnerUp.photo} alt={`${EKITI_SCORE.runnerUp.firstName} ${EKITI_SCORE.runnerUp.lastName}`}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-dim shrink-0 grayscale-[35%]" />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-dim px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-muted mb-2">
                      Runner-Up
                    </span>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{EKITI_SCORE.runnerUp.firstName}</p>
                    <p className="font-display text-xl sm:text-2xl font-black text-primary uppercase leading-tight truncate">
                      {EKITI_SCORE.runnerUp.lastName}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">
                      <span className="font-black text-red-500">{EKITI_SCORE.runnerUp.party}</span> · {EKITI_SCORE.runnerUp.votes} votes
                    </p>
                    <p className="font-data text-3xl sm:text-4xl font-black text-red-500 leading-none mt-2">
                      {EKITI_SCORE.runnerUp.pct}<span className="text-lg">%</span>
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted mt-1">of valid votes</p>
                  </div>
                </div>
              </div>

              {/* lead bar */}
              <div className="px-4 sm:px-6 py-4 border-t border-dim bg-card">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest mb-2">
                  <span className="text-accent">{EKITI_SCORE.winner.party} {EKITI_SCORE.winner.pct}%</span>
                  <span className="text-muted normal-case tracking-normal font-bold text-[11px]">
                    Lead: <span className="font-data text-primary">{EKITI_SCORE.leadVotes}</span> votes
                  </span>
                  <span className="text-red-500">{EKITI_SCORE.runnerUp.party} {EKITI_SCORE.runnerUp.pct}%</span>
                </div>
                <div className="flex h-2.5 rounded-full overflow-hidden bg-dim">
                  <div className="bg-accent rounded-l-full" style={{ width: `${EKITI_SCORE.winner.pct}%` }} />
                  <div className="flex-1" />
                  <div className="bg-red-500 rounded-r-full" style={{ width: `${EKITI_SCORE.runnerUp.pct}%` }} />
                </div>
              </div>

              {/* stat strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-dim divide-x divide-y lg:divide-y-0 divide-[color:var(--border-dim)]">
                {EKITI_STATS.map(s => (
                  <div key={s.label} className="flex items-center gap-3 px-4 sm:px-6 py-4">
                    <span className="w-9 h-9 rounded-full grid place-items-center shrink-0 bg-glow text-accent">
                      <s.icon size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-widest text-muted">{s.label}</p>
                      <p className="font-data text-lg font-black text-primary leading-tight">{s.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* footer CTA */}
              <Link href="/results/ekiti-2026"
                className="flex items-center justify-center gap-2 px-4 py-3.5 border-t border-dim bg-glow text-xs sm:text-sm font-bold text-accent transition hover:brightness-110">
                View full final results — State <ChevronRight size={13} className="-mx-0.5" /> LGA <ChevronRight size={13} className="-mx-0.5" /> Ward <ChevronRight size={13} className="-mx-0.5" /> Polling Unit
              </Link>
            </div>

            {/* incident report note */}
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-dim bg-page p-4 sm:p-5">
              <Eye size={16} className="text-accent shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-muted leading-relaxed">
                The full results centre also includes EC8A result-sheet uploads, demographics and the
                eyewitness &amp; observer <span className="font-bold text-primary">incident report</span>.
              </p>
            </div>
          </div>
        </section>

        {/* ── Osun 2026 preview ── */}
        <section id="osun-2026" className="section-wrapper py-12 sm:py-16 scroll-mt-24">
          <SectionHeading icon={CalendarDays} eyebrow="Upcoming Election" title="2026 Osun State Gubernatorial Election"
            sub="Everything you need ahead of the off-cycle governorship poll on Saturday, 15 August 2026 — key facts, the road to election day, and how to get involved." />
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-5">
            {/* facts + countdown */}
            <div className="lg:col-span-2 space-y-4">
              <div className="card p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Key Facts</p>
                <div className="grid grid-cols-2 gap-3">
                  {OSUN_FACTS.map(f => (
                    <div key={f.label} className="rounded-xl border border-dim p-3">
                      <f.icon size={14} className="text-accent mb-1.5" />
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{f.label}</p>
                      <p className="text-sm font-black text-primary font-data mt-0.5">{f.value}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card p-5">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted mb-3">
                  <Timer size={12} className="text-accent" /> Time to Election Day
                </p>
                <div className="flex items-center gap-2">
                  <CountdownUnit value={countdown?.days ?? null} label="Days" />
                  <CountdownUnit value={countdown?.hours ?? null} label="Hrs" />
                  <CountdownUnit value={countdown?.minutes ?? null} label="Min" />
                  <CountdownUnit value={countdown?.seconds ?? null} label="Sec" />
                </div>
                <Link href="/role-select"
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dim px-4 py-2.5 text-xs font-bold text-primary transition hover:border-accent">
                  <Megaphone size={14} className="text-accent" /> Become an Election Eyewitness
                </Link>
              </div>
            </div>

            {/* milestones */}
            <div className="lg:col-span-3 card p-5 sm:p-6">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-4">Road to Election Day</p>
              <ol className="relative">
                {OSUN_MILESTONES.map((m, i) => (
                  <li key={m.title} className="relative pl-9 pb-5 last:pb-0">
                    {i < OSUN_MILESTONES.length - 1 && (
                      <span className="absolute left-[13px] top-7 bottom-0 w-px bg-dim" aria-hidden="true" />
                    )}
                    <span className={`absolute left-0 top-0.5 w-[27px] h-[27px] rounded-full grid place-items-center border ${m.done
                      ? 'bg-accent border-accent text-white'
                      : 'bg-card border-dim text-muted'}`}>
                      {m.done ? <CheckCircle2 size={14} /> : <Clock size={13} />}
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-primary">{m.title}</p>
                      <span className="text-[10px] font-bold font-data text-muted bg-dim rounded-full px-2 py-0.5">{m.date}</span>
                      {m.done && <span className="text-[10px] font-bold text-accent">Completed</span>}
                    </div>
                    <p className="text-xs text-muted leading-relaxed mt-1">{m.desc}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── 2027 general elections + PVC registration ── */}
        <section className="border-t border-dim bg-card">
          <div className="section-wrapper py-12 sm:py-16">
            <SectionHeading icon={Landmark} eyebrow="Upcoming · 2027 General Elections" title="The Road to 2027"
              sub="Nigeria's 7th multi-party general election cycle — the Presidential and National Assembly polls hold in January 2027, followed by Governorship and State Assembly elections in February 2027." />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-5">
              {GENERAL_2027.map(e => {
                const cd = countdown2027[e.id];
                return (
                  <div key={e.id} className="rounded-2xl border border-dim bg-page p-5 sm:p-6 flex flex-col hover:border-accent transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <span className="w-11 h-11 rounded-2xl grid place-items-center shrink-0 bg-accent text-white">
                        <e.icon size={18} />
                      </span>
                      <div className="text-right">
                        <p className="font-data text-3xl font-black text-accent leading-none tabular-nums">
                          {cd ? cd.days : '––'}
                        </p>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-muted mt-1">days to go</p>
                      </div>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-black text-primary mt-4 leading-snug">{e.title}</h3>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-accent mt-1">
                      <CalendarDays size={13} /> {e.date}
                    </p>
                    <ul className="mt-4 space-y-2 flex-1">
                      {e.details.map(d => (
                        <li key={d} className="flex items-start gap-2 text-xs text-secondary leading-relaxed">
                          <CheckCircle2 size={13} className="text-accent shrink-0 mt-0.5" /> {d}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 pt-3 border-t border-dim text-[11px] text-muted flex items-center gap-1.5">
                      <MapPin size={12} /> Nationwide · 36 states + FCT
                    </p>
                  </div>
                );
              })}
            </div>

            {/* PVC registration exercise */}
            <div className="rounded-3xl border border-dim bg-page overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-dim bg-card">
                <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-accent">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
                  </span>
                  Ongoing Nationwide
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-dim bg-page px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-primary">
                  <MapPin size={12} className="text-accent" /> 36 States + FCT
                </span>
              </div>
              <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-2">
                  <img src="/news/cvr-registration.jpg" alt="A continuous voter registration session in Nigeria"
                    className="w-full h-36 sm:h-40 object-cover rounded-2xl border border-dim mb-4" loading="lazy" />
                  <h3 className="font-display text-xl sm:text-2xl font-black text-primary leading-snug">
                    INEC PVC Registration Exercise
                  </h3>
                  <p className="text-sm text-secondary leading-relaxed mt-2">
                    The Continuous Voter Registration (CVR) exercise is running across all 36 states and
                    the Federal Capital Territory ahead of the 2027 General Elections. If you turned 18,
                    relocated, or lost your card — now is the time to act.
                  </p>
                  <p className="mt-4 flex items-start gap-2 text-xs text-muted leading-relaxed rounded-xl border border-dim bg-glow p-3">
                    <AlertTriangle size={14} className="text-accent shrink-0 mt-0.5" />
                    Only voters with a valid PVC captured on the register can be accredited on election day.
                  </p>
                </div>
                <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PVC_STEPS.map((s, i) => (
                    <div key={s.title} className="rounded-2xl border border-dim bg-card p-4">
                      <span className="w-8 h-8 rounded-full grid place-items-center bg-accent text-white font-data text-sm font-black mb-3">
                        {i + 1}
                      </span>
                      <p className="text-sm font-black text-primary leading-snug">{s.title}</p>
                      <p className="text-xs text-muted leading-relaxed mt-1.5">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── latest updates feed ── */}
        <section className="border-y border-dim bg-card">
          <div className="section-wrapper py-12 sm:py-16">
            <SectionHeading icon={TrendingUp} eyebrow="Newsroom" title="Latest Updates"
              sub="Rolling coverage from our election desk — past results, live monitoring and what's next on the calendar." />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
              {rest.map(s => (
                <article key={s.id} className="rounded-2xl border border-dim bg-page overflow-hidden flex flex-col hover:border-accent transition-colors">
                  {s.image && (
                    <img src={s.image} alt={s.imageAlt ?? s.title}
                      className="w-full h-36 object-cover shrink-0" loading="lazy" />
                  )}
                  <div className="p-4 sm:p-5 flex flex-col flex-1">
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <CategoryPill category={s.category} />
                    <span className="text-[11px] text-muted font-data shrink-0">{s.date}</span>
                  </div>
                  <h3 className="font-display text-base font-black text-primary leading-snug">{s.title}</h3>
                  <p className="text-xs text-secondary leading-relaxed mt-1.5 flex-1">{s.excerpt}</p>
                  <div className="flex items-center justify-between gap-2 flex-wrap mt-3 pt-3 border-t border-dim">
                    <EngagementBar story={s} engagement={engagement[s.id]}
                      onLike={handleLike} onShare={handleShare} justShared={justSharedId === s.id} />
                    <span className="text-[10px] text-muted">{s.readMins} min read</span>
                  </div>
                  <div className="flex items-center justify-end gap-3 mt-2">
                    {s.href ? (
                      <Link href={s.href} className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline">
                        Read more <ArrowRight size={12} />
                      </Link>
                    ) : (
                      <span className="text-[11px] font-bold text-muted">Story developing</span>
                    )}
                  </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── integrity note + newsletter ── */}
        <section className="section-wrapper py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            <div className="card p-5 sm:p-6">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-3">
                <ShieldCheck size={14} /> How We Report
              </p>
              <h3 className="font-display text-xl font-black text-primary">Verified. Independent. Non-partisan.</h3>
              <ul className="mt-4 space-y-3">
                {[
                  { icon: BadgeCheck, text: 'Results are cross-checked against official polling-unit result sheets before publication.' },
                  { icon: Users, text: 'Incident reports come from accredited observers and trained eyewitnesses on the ground.' },
                  { icon: AlertTriangle, text: 'Developing stories are clearly labelled until independently confirmed.' },
                ].map(li => (
                  <li key={li.text} className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-glow text-accent"><li.icon size={15} /></span>
                    <p className="text-sm text-secondary leading-relaxed">{li.text}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-5 sm:p-6 flex flex-col">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-3">
                <Mail size={14} /> Election Briefing
              </p>
              <h3 className="font-display text-xl font-black text-primary">Get updates before election day</h3>
              <p className="text-sm text-muted mt-2 leading-relaxed">
                One concise briefing per week — key dates, verified results and what to watch next.
                No spam, unsubscribe anytime.
              </p>
              {subscribed ? (
                <div className="mt-5 rounded-xl border border-dim bg-glow p-4 flex items-center gap-3">
                  <CheckCircle2 size={18} className="text-accent shrink-0" />
                  <p className="text-sm font-bold text-primary">You&apos;re subscribed — first briefing lands this week.</p>
                </div>
              ) : (
                <form className="mt-5 flex flex-col sm:flex-row gap-2.5"
                  onSubmit={e => { e.preventDefault(); if (email.trim()) setSubscribed(true); }}>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com" aria-label="Email address"
                    className="input-field flex-1 text-sm py-2.5" />
                  <button type="submit"
                    className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                    <BellRing size={15} /> Subscribe
                  </button>
                </form>
              )}
              <p className="text-[11px] text-muted mt-auto pt-4">
                Demo signup — no emails are sent from this preview environment.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
