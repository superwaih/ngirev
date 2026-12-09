'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import NavLink from './NavLink';
import { Sun, Moon, Menu, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const NAV_LINKS = [
  { label: 'Resources', href: '/resources' },
  { label: 'Election Results', href: '/results' },
  { label: 'IReV Comparison', href: '/irev-comparison' },
  { label: 'Donations', href: '/donations' },
  { label: 'Transparency', href: '/transparency' },
  // { label: 'Store', href: '/store' },
  { label: 'Election News & Update', href: '/news' },
  { label: 'Contact Us', href: '/contact' },
];

const Logo = () => (
  <Link href="/" className="flex items-center gap-3 group" aria-label="NGelectionpolls home">
    <div className="relative w-8 h-8 shrink-0">
      <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
        <rect width="32" height="32" rx="8" fill="var(--accent)" />
        <path d="M16 6 L26 11 L26 18 C26 22.4 21.5 26.2 16 28 C10.5 26.2 6 22.4 6 18 L6 11 Z"
              fill="white" fillOpacity="0.18" />
        <path d="M11 16.5 L14.5 20 L21 13"
              stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
    <div className="flex flex-col leading-none gap-[2px]">
      <span className="font-display font-bold text-[14px] tracking-tight text-primary">
        NGelection<span className="text-accent">polls</span>
      </span>
      <span className="font-sans text-[9px] font-medium uppercase tracking-[0.15em] text-muted">
        Election Monitor
      </span>
    </div>
  </Link>
);

export default function Navbar() {
  const { toggleTheme, isDark } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="navbar sticky top-0 z-50 w-full" data-scrolled={scrolled ? 'true' : 'false'}>
      <nav className="section-wrapper flex items-center justify-between h-[64px]">
        <Logo />

        {/* Desktop links */}
        <ul className="hidden md:flex items-center gap-0.5">
          {NAV_LINKS.map(l => (
            <li key={l.href}>
              <NavLink
                to={l.href}
                className={({ isActive }) =>
                  `nav-link px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive ? 'font-semibold text-accent' : 'text-secondary hover:text-primary hover:bg-[var(--border-dim)]'
                  }`
                }
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="nav-icon-btn"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <Link
            href="/signup"
            className="hidden sm:flex btn-primary py-2 px-4 text-xs rounded-lg gap-1.5"
          >
            Get started
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 6h7M6.5 3.5 9 6l-2.5 2.5"
                    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(v => !v)}
            aria-label="Toggle menu"
            className="md:hidden nav-icon-btn"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 top-[64px] bg-surface/95 backdrop-blur-md z-40 animate-in fade-in slide-in-from-top-2 duration-200">
          <ul className="section-wrapper py-6 flex flex-col gap-2">
            {NAV_LINKS.map(l => (
              <li key={l.href}>
                <NavLink
                  to={l.href}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `block px-5 py-4 rounded-xl text-base font-semibold transition-colors ${isActive ? 'text-accent bg-[var(--accent-glow)]' : 'text-secondary hover:bg-[var(--border-dim)]'}`}
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
            <li className="pt-4 pb-1">
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="btn-primary w-full justify-center text-base py-4"
              >
                Get started
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
