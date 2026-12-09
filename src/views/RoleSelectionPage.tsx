'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, Users, HandHeart, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';

interface Role {
  id: string;
  icon: typeof Eye;
  label: string;
  tagline: string;
  description: string;
  features: string[];
  ctaLabel: string;
}

const ROLES: Role[] = [
  {
    id: 'eyewitness',
    icon: Eye,
    label: 'Eyewitness Reporter',
    tagline: 'Here to Monitor Election Activities',
    description: 'Be the eyes and ears at your polling unit. Report real-time activities and help ensure a free and fair election.',
    features: [
      'Real-time Election Result Collation',
      'Captures BVAS Accreditation Process',
      'Reports on Over-voting at Polling Units',
      'Confirm Time of Election',
    ],
    ctaLabel: 'Continue as Eyewitness',
  },
  {
    id: 'subscriber',
    icon: Users,
    label: 'Subscriber',
    tagline: 'Stay informed on election activities',
    description: 'Follow verified election updates, review results, and support eyewitness reporters in your community.',
    features: [
      'View Real-time Result Polling Units',
      'Review, Confirm and Share Results',
      'Flag any Inconsistency in Collation',
      'Donate to Support an Eyewitness Reporter',
    ],
    ctaLabel: 'Continue as Subscriber',
  },
  {
    id: 'volunteer',
    icon: HandHeart,
    label: 'Volunteer',
    tagline: "Supporting the movement",
    description: 'Join our grassroots mobilisation effort. Train eyewitnesses, assist with onboarding, and coordinate on election day.',
    features: [
      'Assist with Account Setup Guide',
      'Be part of our Grassroot Mobilisers',
      'Join the Eyewitness App Training Team',
      'Get Involved in Election Day Coordination',
    ],
    ctaLabel: 'Continue as Volunteer',
  },
];

export default function RoleSelectionPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<string>('eyewitness');

  const handleContinue = (roleId: string) => {
    setSelected(roleId);
    router.push(`/login?role=${roleId}`);
  };

  return (
    <div className="min-h-screen bg-page flex flex-col">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-16">
        {/* Back */}
        <div className="w-full max-w-5xl mb-6 sm:mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-secondary hover:text-accent transition-colors"
          >
            <ArrowLeft size={15} />
            Back to home
          </Link>
        </div>

        {/* Heading */}
        <div className="text-center mb-8 sm:mb-12 max-w-2xl">
          <span className="section-label text-[10px] sm:text-xs">Welcome Back</span>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold text-primary mb-3 sm:mb-4">
            Who are you <span className="gradient-text">signing in as?</span>
          </h1>
          <p className="text-secondary text-sm sm:text-base px-2">
            Choose your role to get started. You can switch between linked accounts at any time.
          </p>
        </div>

        {/* Role cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5 w-full max-w-5xl">
          {ROLES.map(role => {
            const isSelected = selected === role.id;
            return (
              <div
                key={role.id}
                onClick={() => setSelected(role.id)}
                className={`role-card${isSelected ? ' selected' : ''}`}
              >
                {/* Selected badge */}
                {isSelected && (
                  <div className="absolute top-4 right-4 text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-[var(--accent)] text-white">
                    Selected
                  </div>
                )}

                {/* Icon */}
                <div className="w-11 h-11 rounded-2xl bg-glow flex items-center justify-center mb-5">
                  <role.icon size={22} className="text-accent" />
                </div>

                <h3 className="font-display text-lg font-bold text-primary mb-1">{role.label}</h3>
                <p className="text-xs text-muted mb-2">{role.tagline}</p>
                <p className="text-xs text-secondary leading-relaxed mb-5">{role.description}</p>

                {/* Features */}
                <ul className="space-y-2.5 mb-7 flex-1">
                  {role.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs text-secondary">
                      <CheckCircle2 size={13} className="text-accent mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                {isSelected ? (
                  <button
                    type="button"
                    onClick={() => handleContinue(role.id)}
                    className="btn-primary w-full justify-center py-3 text-sm"
                  >
                    {role.ctaLabel} <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleContinue(role.id)}
                    className="btn-ghost w-full justify-center py-3 text-sm border border-default rounded-xl"
                  >
                    {role.ctaLabel}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-10 text-sm text-muted">
          New to NGelectionpolls?{' '}
          <Link href="/signup" className="text-accent font-semibold hover:underline">
            Create a free account →
          </Link>
        </p>
      </main>
    </div>
  );
}