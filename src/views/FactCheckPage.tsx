'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { ComponentType } from 'react';
import {
  ShieldCheck, BarChart3, Users, Vote, Send, Sparkles, ArrowLeft,
  Plus, Landmark, Scale, FileText, AlertCircle, Clock, Trash2, MessageSquare,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

// ─── Config ───────────────────────────────────────────────────────────────────
type Role = 'user' | 'assistant';
interface Msg { role: Role; content: string; }

interface Conversation {
  id: string;
  title: string;
  sectionId: string;
  messages: Msg[];
  createdAt: number;
  updatedAt: number;
}

const HISTORY_KEY = 'ng-factcheck-history';
const MAX_HISTORY = 50;

function genId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function deriveTitle(msgs: Msg[]): string {
  const firstUser = msgs.find((m) => m.role === 'user')?.content.trim() ?? 'New conversation';
  const clean = firstUser.replace(/\s+/g, ' ');
  return clean.length > 48 ? `${clean.slice(0, 48)}\u2026` : clean;
}

interface SectionDef {
  id: string;
  label: string;
  tagline: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  blurb: string;
  suggestions: string[];
}

const SECTIONS: SectionDef[] = [
  {
    id: 'fact-check', label: 'Election Fact Check', tagline: 'Verify claims & news', icon: ShieldCheck,
    blurb: 'Verify claims, headlines and viral messages about Nigerian elections against official records.',
    suggestions: [
      'Is it true that INEC postponed the 2027 general election?',
      'Fact-check: "Over 90 million PVCs were collected nationwide."',
      'A WhatsApp message says results can be changed after BVAS upload — true?',
    ],
  },
  {
    id: 'data-check', label: 'Election Data Check', tagline: 'Results & statistics', icon: BarChart3,
    blurb: 'Look up and cross-check official election data — results, turnout and registered voters.',
    suggestions: [
      'How many registered voters were in Lagos State in 2023?',
      'What was the voter turnout in the 2023 presidential election?',
      'Break down registered voters by geopolitical zone.',
    ],
  },
  {
    id: 'officials', label: 'Know Your Elected Officials', tagline: 'Who represents you', icon: Users,
    blurb: 'Understand the offices that govern you — their roles, terms and how they are elected.',
    suggestions: [
      'What are the responsibilities of a Senator in Nigeria?',
      'How long is a Governor\u2019s term and what are the limits?',
      'What is the difference between a Senator and a Rep member?',
    ],
  },
  {
    id: 'pvc', label: 'My PVC! My Voice', tagline: 'Your vote, your rights', icon: Vote,
    blurb: 'Everything about your Permanent Voter Card, registration and your rights on election day.',
    suggestions: [
      'How do I register for my PVC as a first-time voter?',
      'What can I do if my name is missing from the voter register?',
      'What are my rights at the polling unit on election day?',
    ],
  },
];

const SOURCES: { label: string; icon: ComponentType<{ size?: number; className?: string }> }[] = [
  { label: 'INEC', icon: Landmark },
  { label: 'National Assembly', icon: Landmark },
  { label: 'Electoral Act 2026', icon: Scale },
  { label: '1999 Constitution', icon: Scale },
  { label: 'ICPC & EFCC', icon: ShieldCheck },
  { label: 'NBS Statistics', icon: FileText },
];

// ─── Lightweight markdown rendering ───────────────────────────────────────────
function renderInline(text: string, kp: string) {
  const out: React.ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|`([^`]+)`)/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[2] !== undefined) out.push(<strong key={`${kp}-b${i}`} className="font-semibold text-primary">{m[2]}</strong>);
    else if (m[3] !== undefined) out.push(<code key={`${kp}-c${i}`} className="px-1.5 py-0.5 rounded-md bg-dim font-data text-[0.85em]">{m[3]}</code>);
    last = m.index + m[0].length; i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function RichText({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let key = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    const line = raw.trimEnd();
    if (line.trim() === '') { blocks.push(<div key={`sp${key++}`} className="h-2" />); continue; }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      blocks.push(<p key={`h${key++}`} className="font-display font-semibold text-primary mt-1 mb-0.5 text-[0.95rem]">{renderInline(heading[2], `h${idx}`)}</p>);
      continue;
    }
    const bullet = line.match(/^\s*[-*\u2022]\s+(.*)$/);
    if (bullet) {
      blocks.push(
        <div key={`b${key++}`} className="flex gap-2.5 my-1">
          <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
          <span className="flex-1">{renderInline(bullet[1], `b${idx}`)}</span>
        </div>,
      );
      continue;
    }
    const numbered = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (numbered) {
      blocks.push(
        <div key={`n${key++}`} className="flex gap-2.5 my-1">
          <span className="font-data text-accent text-xs font-medium mt-0.5 shrink-0 w-4 text-right">{numbered[1]}.</span>
          <span className="flex-1">{renderInline(numbered[2], `n${idx}`)}</span>
        </div>,
      );
      continue;
    }
    blocks.push(<p key={`p${key++}`} className="my-1 leading-relaxed">{renderInline(line, `p${idx}`)}</p>);
  }
  return <div className="text-sm text-secondary">{blocks}</div>;
}

// ─── Typing indicator ─────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 py-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-accent/70 animate-bounce"
          style={{ animationDelay: `${i * 140}ms`, animationDuration: '900ms' }}
        />
      ))}
    </div>
  );
}

// ─── Glowing orb (empty-state hero) ───────────────────────────────────────────
function Orb() {
  return (
    <div className="relative w-24 h-24 mx-auto mb-6">
      <div className="absolute inset-0 rounded-full blur-2xl opacity-60 bg-glow animate-pulse-soft" />
      <div className="absolute inset-2 rounded-full bg-gradient-to-br from-[var(--accent-hi)] to-[var(--accent)] shadow-glow-sm" />
      <div className="absolute inset-0 flex items-center justify-center">
        <ShieldCheck size={34} className="text-white drop-shadow" />
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function FactCheckPage() {
  const [sectionId, setSectionId] = useState('fact-check');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/fact-check')
      .then((r) => (r.ok ? r.json() : { live: false }))
      .then((d) => { if (active) setLive(!!d.live); })
      .catch(() => { if (active) setLive(false); });
    return () => { active = false; };
  }, []);

  // Load saved conversations once on mount (client-only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Conversation[];
        if (Array.isArray(parsed)) setConversations(parsed);
      }
    } catch { /* ignore corrupt storage */ }
    setHydrated(true);
  }, []);

  // Persist whenever the saved list changes.
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(conversations)); } catch { /* quota */ }
  }, [conversations, hydrated]);

  const section = SECTIONS.find((s) => s.id === sectionId) ?? SECTIONS[0];

  const searchParams = useSearchParams();
  const fromParam = searchParams.get('from');
  const backHref = fromParam && fromParam.startsWith('/') ? fromParam : '/';

  const scrollRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  // Save the active conversation once a turn completes (not on every streamed token).
  useEffect(() => {
    if (!hydrated || busy || !activeId || messages.length === 0) return;
    setConversations((prev) => {
      const existing = prev.find((c) => c.id === activeId);
      const entry: Conversation = {
        id: activeId,
        title: deriveTitle(messages),
        sectionId,
        messages,
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      return [entry, ...prev.filter((c) => c.id !== activeId)].slice(0, MAX_HISTORY);
    });
  }, [messages, sectionId, activeId, hydrated, busy]);

  const resetTextarea = () => {
    if (textRef.current) textRef.current.style.height = 'auto';
  };

  const send = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setError(null);
    if (!activeId) setActiveId(genId());
    const next: Msg[] = [...messages, { role: 'user', content: trimmed }];
    setMessages([...next, { role: 'assistant', content: '' }]);
    setInput('');
    resetTextarea();
    setBusy(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch('/api/fact-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next, section: sectionId }),
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) {
        let msg = 'Something went wrong. Please try again.';
        try { const j = await res.json(); if (j?.error) msg = j.error; } catch { /* noop */ }
        setMessages((m) => m.slice(0, -1));
        setError(msg);
        setBusy(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = m.slice();
          copy[copy.length - 1] = { role: 'assistant', content: acc };
          return copy;
        });
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setMessages((m) => m.slice(0, -1));
        setError('Connection interrupted. Please try again.');
      }
    } finally {
      // Only tear down if this request still owns the active controller —
      // a newer send() (e.g. after opening a saved chat) may have replaced it.
      if (abortRef.current === ctrl) {
        setBusy(false);
        abortRef.current = null;
      }
    }
  }, [busy, messages, sectionId, activeId]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const switchSection = (id: string) => {
    if (id === sectionId) return;
    abortRef.current?.abort();
    setSectionId(id);
    setMessages([]);
    setActiveId(null);
    setError(null);
    setInput('');
  };

  const newChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setActiveId(null);
    setError(null);
    setInput('');
  };

  const openConversation = (id: string) => {
    const c = conversations.find((x) => x.id === id);
    if (!c) return;
    abortRef.current?.abort();
    setBusy(false);
    setActiveId(c.id);
    setSectionId(c.sectionId);
    setMessages(c.messages);
    setError(null);
    setInput('');
  };

  const deleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (id === activeId) {
      abortRef.current?.abort();
      setActiveId(null);
      setMessages([]);
    }
  };

  const autoGrow = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const hasChat = messages.length > 0;

  return (
    <div className="h-[100svh] flex flex-col bg-page overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-3 px-4 sm:px-6 h-16 border-b border-default bg-surface/80 backdrop-blur-xl shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 shrink-0 pl-2.5 pr-3 py-2 rounded-xl border border-default bg-card hover:border-accent/50 hover:text-primary transition-colors text-sm font-semibold text-secondary"
            aria-label="Back"
          >
            <ArrowLeft size={16} /> Back
          </Link>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[var(--accent-hi)] to-[var(--accent)] flex items-center justify-center shrink-0 shadow-glow-sm">
              <ShieldCheck size={18} className="text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-primary text-[0.95rem] leading-tight truncate">Fact-Check AI</h1>
              <p className="text-[11px] text-muted leading-tight truncate">Nigerian elections, verified</p>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={newChat} className="nav-icon-btn lg:hidden" aria-label="New conversation">
            <Plus size={18} />
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-default bg-card text-[12px] font-semibold text-secondary">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse-soft" />
            <span className="hidden sm:inline">{live ? 'Live' : 'Demo mode'}</span>
            <span className="sm:hidden">{live ? 'Live' : 'Demo'}</span>
          </span>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Sidebar (desktop) */}
        <aside className="hidden lg:flex flex-col w-72 border-r border-default bg-surface/50 shrink-0">
          <div className="p-4 pb-3">
            <button type="button" onClick={newChat} className="btn-primary w-full justify-center text-sm">
              <Plus size={16} /> New conversation
            </button>
          </div>

          {/* Conversation history */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2 px-1 flex items-center gap-1.5">
              <Clock size={12} className="text-accent" /> Recent chats
            </p>
            {conversations.length === 0 ? (
              <div className="flex flex-col items-center text-center gap-2 px-3 py-10 text-muted">
                <MessageSquare size={22} className="opacity-50" />
                <p className="text-xs leading-relaxed">Your conversations will appear here.</p>
              </div>
            ) : (
              <ul className="space-y-1 pb-2">
                {conversations.map((c) => {
                  const meta = SECTIONS.find((s) => s.id === c.sectionId);
                  const Icon = meta?.icon ?? ShieldCheck;
                  const active = c.id === activeId;
                  return (
                    <li key={c.id}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => openConversation(c.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openConversation(c.id); } }}
                        className={`group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer border transition-colors ${active ? 'border-accent/50 bg-glow' : 'border-transparent hover:bg-dim'}`}
                      >
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${active ? 'bg-accent text-white' : 'bg-dim text-accent'}`}>
                          <Icon size={14} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] font-medium text-primary truncate">{c.title}</span>
                          <span className="block text-[10px] text-muted truncate">{meta?.label ?? 'Fact check'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => deleteConversation(c.id, e)}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-1 rounded-md text-muted hover:text-red-500 shrink-0"
                          aria-label="Delete conversation"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="p-4 pt-3 border-t border-default">
            <div className="card rounded-2xl p-4 bg-card">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3 flex items-center gap-1.5">
                <Sparkles size={12} className="text-accent" /> Grounded in
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SOURCES.map((src) => (
                  <span key={src.label} className="inline-flex items-center gap-1 text-[11px] font-medium text-secondary px-2 py-1 rounded-lg bg-dim">
                    <src.icon size={11} className="text-accent" /> {src.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Chat column */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            {!hasChat ? (
              <div className="min-h-full flex flex-col items-center px-5 py-10 sm:py-14 max-w-3xl mx-auto text-center">
                <Orb />
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary mb-3">
                  Ask me to <span className="gradient-text">fact-check</span> anything
                  <br className="hidden sm:block" /> about Nigerian elections
                </h2>
                <p className="text-secondary text-sm max-w-md mb-9 leading-relaxed">
                  Pick a topic to get started — every answer is grounded in INEC, the National Assembly, the Electoral Act and more.
                </p>

                {/* Choose a topic — relocated to main page */}
                <div className="w-full text-left mb-8">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3 px-1 flex items-center gap-1.5">
                    <Sparkles size={12} className="text-accent" /> Choose a topic
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {SECTIONS.map((s) => {
                      const active = s.id === sectionId;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => switchSection(s.id)}
                          className={`group text-left p-4 rounded-2xl flex items-start gap-3 border transition-all duration-200 ${active ? 'border-accent bg-glow shadow-glow-sm' : 'border-default bg-card hover:border-accent/40 hover:-translate-y-0.5'}`}
                        >
                          <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${active ? 'bg-accent text-white' : 'bg-glow text-accent'}`}>
                            <s.icon size={19} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold text-primary text-[0.92rem] leading-snug">{s.label}</span>
                            <span className="block text-[12px] text-muted leading-snug mt-1">{s.blurb}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Suggestions for the active topic */}
                <div className="w-full text-left">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3 px-1 flex items-center gap-1.5">
                    <section.icon size={12} className="text-accent" /> Try asking · {section.label}
                  </p>
                  <div className="grid gap-2.5">
                    {section.suggestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => send(q)}
                        className="group card card-hover text-left p-3.5 rounded-xl flex items-center gap-3"
                      >
                        <span className="w-8 h-8 rounded-lg bg-glow flex items-center justify-center shrink-0">
                          <Sparkles size={15} className="text-accent" />
                        </span>
                        <span className="text-sm text-secondary group-hover:text-primary transition-colors">{q}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-up`}>
                    {m.role === 'assistant' && (
                      <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--accent-hi)] to-[var(--accent)] flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck size={15} className="text-white" />
                      </span>
                    )}
                    <div
                      className={
                        m.role === 'user'
                          ? 'bg-accent text-white rounded-2xl rounded-br-md px-4 py-2.5 max-w-[82%] text-sm leading-relaxed shadow-glow-sm'
                          : 'bg-card border border-default rounded-2xl rounded-bl-md px-4 py-3 max-w-[88%]'
                      }
                    >
                      {m.role === 'user'
                        ? <span className="whitespace-pre-wrap">{m.content}</span>
                        : m.content === ''
                          ? <TypingDots />
                          : <RichText content={m.content} />}
                    </div>
                  </div>
                ))}
                {error && (
                  <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                    <AlertCircle size={16} className="shrink-0" /> {error}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="shrink-0 border-t border-default bg-surface/70 backdrop-blur-xl px-3 sm:px-6 py-3">
            <form onSubmit={onSubmit} className="max-w-3xl mx-auto">
              {error && !hasChat && (
                <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 mb-2.5">
                  <AlertCircle size={16} className="shrink-0" /> {error}
                </div>
              )}
              <div className="flex items-end gap-2 bg-card border border-default rounded-3xl px-3 py-1.5 focus-within:border-accent/60 transition-colors shadow-sm">
                <textarea
                  ref={textRef}
                  value={input}
                  onChange={autoGrow}
                  onKeyDown={onKeyDown}
                  rows={1}
                  placeholder={`Ask about ${section.label.toLowerCase()}…`}
                  className="flex-1 bg-transparent resize-none py-2.5 px-1 text-sm text-primary placeholder:text-muted outline-none max-h-40 scrollbar-hide"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || busy}
                  className="w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center shrink-0 mb-0.5 transition-all hover:bg-[var(--accent-hi)] disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Send"
                >
                  <Send size={17} />
                </button>
              </div>
              <p className="text-[11px] text-muted text-center mt-2 px-2">
                {live
                  ? 'AI-generated answers. Always verify critical facts with official INEC channels.'
                  : 'Demo responses shown — connect an AI key to go live. Always verify critical facts with official INEC channels.'}
              </p>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
