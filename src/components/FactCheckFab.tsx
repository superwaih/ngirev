'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Sparkles } from 'lucide-react';

export default function FactCheckFab() {
  const pathname = usePathname();
  const href =
    pathname && pathname !== '/' && pathname !== '/fact-check'
      ? `/fact-check?from=${encodeURIComponent(pathname)}`
      : '/fact-check';

  return (
    <Link
      href={href}
      aria-label="Open the Fact-Check AI assistant"
      className="group fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-50 flex items-center"
    >
      {/* Expanding label */}
      <span className="hidden sm:flex items-center overflow-hidden max-w-0 group-hover:max-w-[220px] transition-all duration-300 ease-out">
        <span className="card rounded-full pl-4 pr-5 py-2.5 mr-[-18px] shadow-card-lg whitespace-nowrap">
          <span className="block text-[13px] font-bold text-primary leading-tight">Fact-Check AI</span>
          <span className="block text-[11px] text-muted leading-tight">Verify election news</span>
        </span>
      </span>

      {/* Pulsing button */}
      <span className="relative flex items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-accent/40 animate-ping-slow" />
        <span className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[var(--accent-hi)] to-[var(--accent)] flex items-center justify-center shadow-glow-md transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
          <ShieldCheck size={24} className="text-white" />
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-sm">
            <Sparkles size={11} className="text-accent" />
          </span>
        </span>
      </span>
    </Link>
  );
}
