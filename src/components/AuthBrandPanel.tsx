import Link from 'next/link';
import { Eye, ArrowLeft, Quote, type LucideIcon } from 'lucide-react';
import { AUTH_ROLES, type AuthFeature, type AuthTestimonial } from '../data/authRoles';

const DEFAULT = AUTH_ROLES.eyewitness;

export default function AuthBrandPanel({
  heading,
  highlight,
  subtext,
  badgeLabel = DEFAULT.portalName,
  badgeIcon: BadgeIcon = Eye,
  features = DEFAULT.brand.features,
  testimonial = DEFAULT.brand.testimonial,
}: {
  heading?: string;
  highlight?: string;
  subtext?: string;
  badgeLabel?: string;
  badgeIcon?: LucideIcon;
  features?: AuthFeature[];
  testimonial?: AuthTestimonial;
}) {
  return (
    <div className="hidden lg:flex flex-col justify-between p-12 cta-section grain relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl pointer-events-none bg-green-500/15" />

      {/* Back link */}
      <div className="relative">
        <div className="flex items-center justify-between gap-3 mb-8">
          <span className="cta-badge inline-flex items-center gap-2">
            <BadgeIcon size={12} />
            {badgeLabel}
          </span>

          <Link href="/role-select" className="login-portal-link">
            <ArrowLeft size={14} /> All roles
          </Link>
        </div>

        <h2 className="font-display text-4xl font-bold cta-heading leading-tight mb-4">
          {heading ?? 'Your Election Monitoring'}<br />
          <span className="text-[#4ade80]">{highlight ?? 'Starts Here...'}</span>
        </h2>
        <p className="cta-subtext text-sm leading-relaxed mb-10">
          {subtext ?? 'Sign in to Report Real-time Election Activities at your Polling Unit'}
        </p>

        <ul className="space-y-5">
          {features.map(f => (
            <li key={f.title} className="flex items-start gap-3.5">
              <div className="portal-feature-icon">
                <f.icon size={14} className="text-[#4ade80]" />
              </div>
              <div>
                <div className="text-sm font-semibold cta-heading">{f.title}</div>
                <div className="text-xs mt-0.5 cta-subtext">{f.desc}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Testimonial */}
      <div className="relative rounded-2xl p-5 backdrop-blur-sm"
           style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
        <Quote size={20} className="mb-3" style={{ color: 'rgba(74,222,128,0.4)' }} />
        <p className="text-sm leading-relaxed italic mb-4 cta-subtext">
          &ldquo;{testimonial.quote}&rdquo;
        </p>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-green-700 flex items-center justify-center text-white text-xs font-bold">{testimonial.initials}</div>
          <div>
            <div className="text-xs font-semibold cta-heading">{testimonial.name}</div>
            <div className="text-[10px] cta-subtext">{testimonial.role}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
