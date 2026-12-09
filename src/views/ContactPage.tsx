'use client';

import { useState } from 'react';
import {
  MessageSquare, HeadphonesIcon, BookOpen,
  Mail, ChevronDown, ChevronUp, ArrowRight,
  Zap,
  Eye, Users, HandHeart, Handshake,
  Send, Phone,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { CONTACT_FAQ_ITEMS, CONTACT_FAQ_TABS } from '@/data/publicFaq';

// ─── FAQ ──────────────────────────────────────────────────────────────────────
const FAQ_TABS = [...CONTACT_FAQ_TABS];
const FAQ_ITEMS = CONTACT_FAQ_ITEMS;

function FAQAccordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-2xl border border-default bg-card overflow-hidden">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between px-6 py-4 text-left"
          >
            <span className="text-sm font-semibold text-primary">{item.q}</span>
            {open === i
              ? <ChevronUp size={16} className="text-accent shrink-0" />
              : <ChevronDown size={16} className="text-accent opacity-50 shrink-0" />
            }
          </button>
          {open === i && (
            <div className="px-6 pb-5 text-sm text-secondary leading-relaxed border-t border-dim pt-3">
              {item.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Quick actions ─────────────────────────────────────────────────────────────
const QUICK_ACTIONS = [
  { icon: BookOpen, color: 'text-brand-500', bg: 'bg-brand-500/10', title: 'Book a User Guide', desc: 'See NGelectionpolls in action with a specialist — 30 min.' },
  { icon: MessageSquare, color: 'text-blue-500', bg: 'bg-blue-500/10', title: 'Share Feedback', desc: 'Help us build the best Election Monitoring tool in Nigeria.' },
  { icon: Zap, color: 'text-purple-500', bg: 'bg-purple-500/10', title: 'Technical Support', desc: "Something not working? Our engineers are standing by." },
  { icon: Handshake, color: 'text-amber-500', bg: 'bg-amber-500/10', title: 'Become A Partnership', desc: 'Become a part of the revolution on Election Integrity and Transparency in Nigeria.' },
];

const ENQUIRY_ROLES = [
  { id: 'eyewitness', label: 'Eyewitness', icon: Eye },
  { id: 'subscriber', label: 'Subscriber', icon: Users },
  { id: 'volunteer', label: 'Volunteer', icon: HandHeart },
  { id: 'partner', label: 'Partner', icon: Handshake },
];

const CONTACT_SIDEBAR = [
  { icon: Mail, label: 'Email Support', value: 'support@ngelectionpolls.org', sub: 'Mon–Fri, 9 am–6 pm ET' },
  { icon: MessageSquare, label: 'Live Chat', value: 'In-app chat widget', sub: 'Available inside your dashboard' },
  { icon: HeadphonesIcon, label: 'Training Centre', value: 'Book a 30-min session', sub: 'Get a setup guide session with our trainer' },
  { icon: BookOpen, label: 'Help Centre', value: 'help@ngelectionpolls.org', sub: '10+ Resources & Guides' },
];

const SocialX = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.259 5.627 5.905-5.627Zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>;
const SocialIG = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>;
const SocialYT = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>;

const SOCIALS = [
  { icon: SocialX, label: 'X', handle: '@ngelectionpolls', href: 'https://x.com/ngelectionpolls' },
  { icon: SocialIG, label: 'Instagram', handle: '@ngelectionpolls', href: 'https://www.instagram.com/ngelectionpolls/' },
  { icon: SocialYT, label: 'YouTube', handle: '@NgelectionPolls', href: 'https://www.youtube.com/@NgelectionPolls' },
];

// ─── Hero stats ────────────────────────────────────────────────────────────────
const SUPPORT_STATS = [
  { value: '< 3 hr', label: 'Avg. first response' },
  { value: '97%', label: 'Satisfaction rate' },
  { value: '24 / 7', label: 'Help centre access' },
  { value: '10 000+', label: 'Issues resolved' },
];

export default function ContactPage() {
  const [activeRole, setActiveRole] = useState('eyewitness');
  const [activeFaqTab, setActiveFaqTab] = useState('General');
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', enquiry: '', message: '' });
  const [charCount, setCharCount] = useState(0);

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* ── Hero — layered newsroom-style composition ── */}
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
          <div className="absolute top-0 inset-x-0 h-1 flex">
            <span className="flex-1 bg-accent" /><span className="flex-1 bg-transparent" /><span className="flex-1 bg-accent" />
          </div>
        </div>

        <div className="section-wrapper relative py-14 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* left — headline + CTAs */}
            <div className="lg:col-span-7">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-4">
                <span className="w-8 h-px bg-accent inline-block" /> Support &amp; Enquiries
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-primary leading-[1.05]">
                How can we
                <span className="block text-accent">help you today?</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                Whether you have a question, need a demo, or want to share feedback —{' '}
                <span className="font-bold text-primary">our team is ready to help.</span> Reach out any time.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-glow border border-dim px-3.5 py-1.5 text-[11px] font-bold text-accent">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                Support team online · avg. response &lt; 3 hrs
              </div>

              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <a href="#contact-form"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                  <Send size={16} /> Send us a message
                </a>
                <a href="#faq"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-dim bg-card px-5 py-3 text-sm font-bold text-primary transition hover:border-accent">
                  <BookOpen size={16} /> Browse the FAQ
                </a>
              </div>
            </div>

            {/* right — support snapshot card cluster */}
            <div className="lg:col-span-5 relative">
              <div className="absolute -inset-6 rounded-[32px] opacity-70 pointer-events-none" aria-hidden="true"
                style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--accent-glow) 0%, transparent 70%)' }} />

              <div className="relative space-y-4">
                {/* stats card */}
                <div className="card p-5 shadow-lg">
                  <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-accent mb-4">
                    <HeadphonesIcon size={13} /> Support at a Glance
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {SUPPORT_STATS.map(s => (
                      <div key={s.label} className="rounded-xl border border-dim p-3.5">
                        <p className="font-data text-xl font-black text-primary leading-none">{s.value}</p>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* channels card */}
                <div className="card p-5 shadow-lg sm:ml-8">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl grid place-items-center bg-accent text-white shrink-0"><Mail size={16} /></span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Email</p>
                      <p className="text-sm font-bold text-primary truncate">support@ngelectionpolls.ng</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Contact area ── */}
      <section id="contact-form" className="py-16 lg:py-24 scroll-mt-24">
        <div className="section-wrapper">
          <div className="grid lg:grid-cols-[1fr_360px] gap-8">
            {/* Left — Form */}
            <div className="bg-card rounded-3xl p-8 lg:p-10 border border-default shadow-sm">
              <h2 className="text-xl font-black text-primary mb-1.5">Send us a message</h2>
              <p className="text-sm text-muted mb-7">Fill out the form and we'll get back to you as soon as possible.</p>

              {/* Role selector */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-3">I am a…</label>
                <div className="grid grid-cols-4 gap-2">
                  {ENQUIRY_ROLES.map(r => (
                    <button
                      key={r.id}
                      onClick={() => setActiveRole(r.id)}
                      className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl text-xs font-semibold transition-all duration-200 border ${
                        activeRole === r.id
                          ? 'border-accent bg-[color:var(--accent-glow)] text-accent'
                          : 'border-default text-muted hover:border-accent/40'
                      }`}
                    >
                      <r.icon size={16} />
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Enquiry type */}
              <div className="mb-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                  Enquiry Type <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={formData.enquiry}
                    onChange={e => setFormData(v => ({ ...v, enquiry: e.target.value }))}
                    className="input-field appearance-none pr-10"
                  >
                    <option value="">Select enquiry type…</option>
                    <option>Account Support</option>
                    <option>Technical Issue</option>
                    <option>Partnership Enquiry</option>
                    <option>Training Request</option>
                    <option>General Feedback</option>
                    <option>Press &amp; Media</option>
                  </select>
                  <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-accent opacity-50 pointer-events-none" />
                </div>
              </div>

              {/* Name + Email */}
              <div className="grid sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Muhammad Bello"
                    value={formData.name}
                    onChange={e => setFormData(v => ({ ...v, name: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="muhammad.bello@email.com"
                    value={formData.email}
                    onChange={e => setFormData(v => ({ ...v, email: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="mb-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                  Phone Number <span className="text-xs font-normal text-accent opacity-50 normal-case tracking-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-accent opacity-50" />
                  <input
                    type="tel"
                    placeholder="+234 807 385 4599"
                    value={formData.phone}
                    onChange={e => setFormData(v => ({ ...v, phone: e.target.value }))}
                    className="input-field pl-9"
                  />
                </div>
              </div>

              {/* Message */}
              <div className="mb-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-muted mb-2">
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={5}
                  placeholder="Tell us what's on your mind — be as detailed as you like…"
                  value={formData.message}
                  onChange={e => { setFormData(v => ({ ...v, message: e.target.value })); setCharCount(e.target.value.length); }}
                  maxLength={5000}
                  className="input-field resize-none"
                />
                <div className="text-right text-[10px] text-accent opacity-40 mt-1">{charCount} / 5000</div>
              </div>

              <button type="submit" className="btn-primary w-full justify-center py-3.5 text-sm">
                <Send size={15} /> Send message
              </button>
              <p className="text-center text-[10px] text-muted opacity-60 mt-3">
                By submitting, you consent to us using these details to respond to your enquiry.
                We never share your data.
              </p>
            </div>

            {/* Right — Sidebar */}
            <div className="space-y-5">
              {/* Other ways */}
              <div className="bg-card rounded-3xl p-6 border border-default shadow-sm">
                <h3 className="text-sm font-black text-primary mb-5">Other ways to reach us</h3>
                <div className="space-y-4">
                  {CONTACT_SIDEBAR.map(item => (
                    <div key={item.label} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-[color:var(--accent-glow)] flex items-center justify-center shrink-0">
                        <item.icon size={14} className="text-accent" />
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-muted">{item.label}</div>
                        <div className="text-xs font-semibold text-primary">{item.value}</div>
                        <div className="text-[10px] text-muted opacity-80">{item.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Follow us */}
              <div className="bg-card rounded-3xl p-6 border border-default shadow-sm">
                <h3 className="text-sm font-black text-primary mb-4">Follow us</h3>
                <div className="space-y-2">
                  {SOCIALS.map(s => (
                    <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-dim transition-colors group">
                      <div className="flex items-center gap-2.5">
                        <span className="text-secondary"><s.icon /></span>
                        <div>
                          <div className="text-xs font-bold text-primary">{s.label}</div>
                          <div className="text-[10px] text-muted">{s.handle}</div>
                        </div>
                      </div>
                      <ArrowRight size={12} className="text-accent opacity-40 group-hover:opacity-100 transition-opacity" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick Actions ── */}
      <section className="py-16 lg:py-20 bg-card border-y border-default">
        <div className="section-wrapper">
          <div className="text-center mb-10">
            <span className="badge-green text-[10px] uppercase tracking-widest mb-3 inline-block">Quick Actions</span>
            <h2 className="text-2xl lg:text-3xl font-black text-primary tracking-tight">
              Not sure where to start?
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {QUICK_ACTIONS.map(a => (
              <div key={a.title} className="p-6 rounded-2xl bg-page border border-default hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
                <div className={`w-10 h-10 rounded-xl ${a.bg} flex items-center justify-center mb-4`}>
                  <a.icon size={19} className={a.color} />
                </div>
                <h4 className="text-sm font-bold text-primary mb-1.5">{a.title}</h4>
                <p className="text-xs text-muted leading-relaxed mb-4">{a.desc}</p>
                <button className="text-xs font-bold text-accent flex items-center gap-1 group-hover:gap-2 transition-all duration-200">
                  Get in touch <ArrowRight size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="py-16 lg:py-24 scroll-mt-24">
        <div className="section-wrapper">
          <div className="text-center mb-10">
            <span className="badge-green text-[10px] uppercase tracking-widest mb-3 inline-block">FAQ</span>
            <h2 className="text-2xl lg:text-3xl font-black text-primary mb-2 tracking-tight">
              Frequently asked questions
            </h2>
            <p className="text-sm text-muted">
              Can't find what you're looking for?{' '}
              <a href="/resources#faq" className="text-accent font-semibold hover:underline">Search our resource centre →</a>
            </p>
          </div>

          {/* FAQ Tabs */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex gap-1 p-1 rounded-2xl bg-[color:var(--border-dim)] border border-default flex-wrap">
              {FAQ_TABS.map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveFaqTab(tab)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    activeFaqTab === tab
                      ? 'bg-accent text-white shadow-md shadow-accent/25'
                      : 'text-secondary hover:bg-dim'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="max-w-3xl mx-auto">
            <FAQAccordion items={FAQ_ITEMS[activeFaqTab] ?? []} />
          </div>
        </div>
      </section>

      {/* ── Still have questions CTA — always dark in both modes ── */}
      <section className="py-16 bg-[#07100a] relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-dark opacity-100 pointer-events-none" />
        <div className="relative section-wrapper text-center">
          <h2 className="text-2xl lg:text-3xl font-black text-white mb-3 tracking-tight">Still have questions?</h2>
          <p className="text-brand-300/60 text-sm mb-8 max-w-md mx-auto">
            Our support team is happy to walk you through anything, no question is too small.
          </p>
          <button className="btn-primary text-sm px-8 py-3.5">
            <Send size={15} /> Contact support
          </button>
        </div>
      </section>

      <Footer />
    </div>
  );
}