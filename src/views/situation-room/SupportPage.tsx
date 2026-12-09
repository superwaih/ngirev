'use client';

import { useState } from 'react';
import { LifeBuoy, FileText, Send, MessageCircle, ChevronDown, ChevronUp, BookOpen, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

const FAQS = [
  {
    q: "How do I reassign a ward coordinator who is unresponsive?",
    a: "Go to your Settings > Agent Management. Select the LGA, find the unresponsive ward coordinator, and click 'Reassign'. You will need to select a replacement from the verified reserve list."
  },
  {
    q: "What is the protocol for BVAS malfunctions?",
    a: "Instruct the PU Agent to officially report it via the Incident Report tab selecting 'Technical Failure'. This automatically escalates to the State INEC Liaison. If unresolved for 2 hours, flag it directly to the National Legal Team."
  },
  {
    q: "A state command is offline. What should I do?",
    a: "If a state coordinator is offline for more than 45 minutes, a critical alert is triggered. Use the emergency backup contact numbers listed in the National Directory. If unreachable, command defaults to the Deputy State Coordinator."
  },
  {
    q: "How are Form EC8A uploads verified?",
    a: "PU Agents photograph and submit Form EC8A. The AI initially scans for legibility and tampering. Then, it enters a queue where human operators at the National Verification Desk confirm the tallies match the typed input."
  }
];

export default function SupportPage() {
  const [activeTab, setActiveTab] = useState<'faq' | 'ticket' | 'mytickets'>('faq');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [ticketState, setTicketState] = useState<'idle' | 'submitting' | 'success'>('idle');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTicketState('submitting');
    setTimeout(() => {
      setTicketState('success');
      setTimeout(() => setTicketState('idle'), 3000);
    }, 1500);
  };

  return (
    <div className="bg-page min-h-screen">
      <main className="section-wrapper py-6 sm:py-8 space-y-6 sm:space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight">
              Support Center
            </h1>
            <p className="text-sm text-secondary mt-1.5">Assistance, guides, and technical support for coordinators &amp; agents.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 px-4 py-2 text-sm font-bold">
            <LifeBuoy size={16} /> 24/7 Tech Desk Active
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Tabs */}
            <div className="flex overflow-x-auto hide-scrollbar gap-2 border-b border-default pb-px">
              {[
                { id: 'faq', label: 'Help & FAQ', icon: BookOpen },
                { id: 'ticket', label: 'Submit Ticket', icon: Send },
                { id: 'mytickets', label: 'My Tickets', icon: FileText },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === t.id 
                      ? 'border-primary text-primary' 
                      : 'border-transparent text-secondary hover:text-primary hover:bg-dim/50 rounded-t-xl'
                  }`}>
                  <t.icon size={16} /> {t.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="card rounded-2xl p-6 min-h-[400px]">
              
              {activeTab === 'faq' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-primary mb-1">Frequently Asked Questions</h2>
                    <p className="text-sm text-secondary">Quick answers to common operational issues.</p>
                  </div>
                  <div className="divide-y divide-dim border-t border-b border-dim">
                    {FAQS.map((faq, i) => (
                      <div key={i} className="py-4">
                        <button 
                          onClick={() => setOpenFaq(openFaq === i ? null : i)}
                          className="w-full flex items-center justify-between text-left group">
                          <span className="text-sm font-bold text-primary group-hover:text-blue-500 transition-colors pr-4">{faq.q}</span>
                          {openFaq === i ? <ChevronUp size={16} className="text-muted shrink-0" /> : <ChevronDown size={16} className="text-muted shrink-0" />}
                        </button>
                        {openFaq === i && (
                          <div className="mt-3 text-sm text-secondary leading-relaxed bg-surface p-4 rounded-xl border border-default">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'ticket' && (
                <div className="space-y-6 max-w-xl">
                  <div>
                    <h2 className="text-lg font-bold text-primary mb-1">Submit a Technical Ticket</h2>
                    <p className="text-sm text-secondary">Report software bugs or request data corrections.</p>
                  </div>
                  
                  {ticketState === 'success' ? (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-6 rounded-xl text-center">
                      <CheckCircle2 size={32} className="mx-auto mb-3" />
                      <p className="font-bold text-lg mb-1">Ticket Submitted Successfully</p>
                      <p className="text-sm">Ticket ID: #TK-8892. Support will respond shortly.</p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-primary mb-1.5 block">Issue Category</label>
                        <select className="w-full rounded-xl bg-surface border border-default text-sm text-primary p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/40">
                          <option>Data Discrepancy</option>
                          <option>App Performance/Crash</option>
                          <option>Account Access</option>
                          <option>Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-primary mb-1.5 block">Subject</label>
                        <input type="text" required placeholder="Brief summary of the issue" className="w-full rounded-xl bg-surface border border-default text-sm text-primary p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/40" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-primary mb-1.5 block">Description</label>
                        <textarea required rows={5} placeholder="Provide as much detail as possible..." className="w-full rounded-xl bg-surface border border-default text-sm text-primary p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none" />
                      </div>
                      <button type="submit" disabled={ticketState === 'submitting'} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-70">
                        {ticketState === 'submitting' ? 'Submitting...' : 'Submit Ticket'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {activeTab === 'mytickets' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-primary mb-1">My Support Tickets</h2>
                    <p className="text-sm text-secondary">Track the status of your reported issues.</p>
                  </div>
                  
                  <div className="space-y-3">
                    {[
                      { id: 'TK-8401', subj: 'Kano state agent numbers not updating', status: 'Resolved', date: 'Yesterday' },
                      { id: 'TK-8422', subj: 'Dashboard failing to load map view', status: 'In Progress', date: 'Today, 8:00 AM' },
                    ].map(tk => (
                      <div key={tk.id} className="p-4 border border-default rounded-xl bg-surface flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold text-muted font-data">{tk.id}</span>
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              tk.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-blue-500/10 text-blue-600'
                            }`}>{tk.status}</span>
                          </div>
                          <p className="text-sm font-bold text-primary">{tk.subj}</p>
                        </div>
                        <p className="text-xs text-muted flex items-center gap-1"><Clock size={12}/> {tk.date}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Right Column: Quick Guide & Contact */}
          <div className="space-y-6">
            <section className="card rounded-2xl p-5 bg-blue-500 text-white border-none relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                <LifeBuoy size={120} />
              </div>
              <div className="relative z-10">
                <h2 className="text-lg font-black mb-2">Emergency Contact</h2>
                <p className="text-sm text-blue-100 mb-6 leading-relaxed">For critical system outages during election hours, call the hotline directly.</p>
                <div className="space-y-3">
                  <div className="bg-black/20 p-3 rounded-xl backdrop-blur-sm">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200 mb-1">Tech Command Desk</p>
                    <p className="font-data text-xl font-bold tracking-wider">+234 800 TECH HQ</p>
                  </div>
                  <button className="w-full flex items-center justify-center gap-2 bg-white text-blue-600 rounded-xl px-4 py-2.5 text-sm font-bold hover:bg-blue-50 transition-colors">
                    <MessageCircle size={16} /> Live Chat Support
                  </button>
                </div>
              </div>
            </section>

            <section className="card rounded-2xl p-5">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <FileText size={15} className="text-muted" /> Quick Reference Guide
              </h2>
              <ul className="space-y-3 text-sm text-secondary">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold mt-0.5">•</span>
                  <span><strong>Monitoring:</strong> Watch state-by-state check-ins.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold mt-0.5">•</span>
                  <span><strong>Incidents:</strong> Review escalations from State Coordinators.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 font-bold mt-0.5">•</span>
                  <span><strong>Messages:</strong> Secure comms with regional teams.</span>
                </li>
              </ul>
              <button className="mt-5 w-full text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 py-2 rounded-lg transition-colors">
                Download Full Manual (PDF)
              </button>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
