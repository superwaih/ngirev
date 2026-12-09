import Link from 'next/link';
import SocialActionPanel from './SocialActionPanel';

const IconX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.23H2.744l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);
const IconInstagram = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
    <circle cx="12" cy="12" r="4"/>
    <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
  </svg>
);
const IconYoutube = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

const LINKS = {
  Platform: [
    { label: 'Live Results', href: '/results' },
    { label: 'Polling Units Map', href: '/results' },
    { label: 'Incident Reports', href: '/results/osun-2026' },
    { label: 'Donations', href: '/donations' },
    { label: 'Transparency Ledger', href: '/transparency' },
  ],
  Community: [
    { label: 'Become an Eyewitness', href: '/role-select' },
    { label: 'Volunteer Program', href: '/role-select' },
    { label: 'Diaspora: Secure 2027', href: '/diaspora' },
    { label: 'Platform Comparison', href: '/compare' },
    { label: 'Partner With Us', href: '/contact' },
    { label: 'Press & Media', href: '/contact#contact-form' },
  ],
  Support: [
    { label: 'Help Center', href: '/contact#faq' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'Resource Center', href: '/resources' },
    { label: 'Voter Registration', href: '/register' },
    { label: 'Know Your Rights', href: '/rights' },
  ],
};

const SOCIALS = [
  { label: 'X / Twitter', Icon: IconX, href: 'https://x.com/ngelectionpolls' },
  { label: 'Instagram', Icon: IconInstagram, href: 'https://www.instagram.com/ngelectionpolls/' },
  { label: 'YouTube', Icon: IconYoutube, href: 'https://www.youtube.com/@NgelectionPolls' },
];

export default function Footer() {
  return (
    <footer className="border-t border-default bg-surface pb-safe">

      {/* ── Social Action Panel (client component) — above link columns ── */}
      <SocialActionPanel />

      <div className="section-wrapper py-8 sm:py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 sm:gap-12">
        {/* Brand column */}
        <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-6 items-center text-center md:items-start md:text-left">
          <Link href="/" className="inline-flex items-center gap-3 w-fit">
            <div className="w-8 h-8 shrink-0">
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
              <span className="text-[9px] font-medium uppercase tracking-[0.15em] text-muted">
                Election Monitor
              </span>
            </div>
          </Link>

          <p className="text-sm leading-relaxed text-secondary max-w-xs">
            Nigeria's citizen-powered, non-partisan platform delivering real-time,
            verified visibility into elections across 176,000+ polling units.
          </p>

          <div className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 w-fit border border-default">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500" />
            </span>
            <span className="text-xs font-medium text-accent">Live monitoring active</span>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-2 mt-1">
            {SOCIALS.map(({ label, Icon, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="w-9 h-9 rounded-lg border border-default flex items-center justify-center
                           text-muted transition-all duration-200
                           hover:text-accent hover:border-[var(--accent)]"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>

        {/* Link columns */}
        {Object.entries(LINKS).map(([title, items]) => (
          <div key={title} className="flex flex-col gap-4 items-center text-center md:items-start md:text-left">
            <h6 className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-primary">
              {title}
            </h6>
            <ul className="flex flex-col gap-3">
              {items.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="text-sm text-secondary hover:text-accent transition-colors duration-150"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-default">
        <div className="section-wrapper py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} NGelectionpolls. Independent. Non-partisan. Citizen-powered.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/contact#faq" className="text-xs text-muted hover:text-accent transition-colors">
              Privacy &amp; Data FAQ
            </Link>
            <Link href="/resources" className="text-xs text-muted hover:text-accent transition-colors">
              Resource Center
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
