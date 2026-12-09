import {
  Eye, Users, HandHeart,
  Wifi, Shield, BarChart3, AlertTriangle,
  CheckCircle2, Flag, Heart,
  BookOpen, GraduationCap, CalendarCheck, Megaphone,
  type LucideIcon,
} from 'lucide-react';

export type AuthRoleId = 'eyewitness' | 'subscriber' | 'volunteer';

export interface AuthFeature {
  icon: LucideIcon;
  title: string;
  desc: string;
}

export interface AuthTestimonial {
  quote: string;
  initials: string;
  name: string;
  role: string;
}

export interface AuthRoleConfig {
  id: AuthRoleId;
  label: string;
  icon: LucideIcon;
  portalName: string;
  accountNoun: string;
  signInCta: string;
  brand: {
    heading: string;
    highlight: string;
    subtext: string;
    features: AuthFeature[];
    testimonial: AuthTestimonial;
  };
}

export const AUTH_ROLES: Record<AuthRoleId, AuthRoleConfig> = {
  eyewitness: {
    id: 'eyewitness',
    label: 'Eyewitness Reporter',
    icon: Eye,
    portalName: 'Eyewitness Portal',
    accountNoun: 'eyewitness account',
    signInCta: 'Sign in to Eyewitness Portal',
    brand: {
      heading: 'Your Election Monitoring',
      highlight: 'Starts Here...',
      subtext: 'Sign in to report real-time election activities at your polling unit.',
      features: [
        { icon: Wifi, title: 'Live Election Updates from Polling Units', desc: 'Real-time reports for every polling unit you track' },
        { icon: Shield, title: 'Confirm BVAS Accreditation', desc: 'Captures BVAS Accreditation Process' },
        { icon: BarChart3, title: 'Report Election Result Irregularity', desc: 'Reports on Over-voting at Polling Units' },
        { icon: AlertTriangle, title: 'Election Violence and Vote Buying', desc: 'Report Violence and Vote Buying at Polling Units' },
      ],
      testimonial: {
        quote: "I am tired of complaining about election rigging in our local election, it's time I become the change my community needs to see a free and fair election.",
        initials: 'BM',
        name: 'Bello M.',
        role: 'Eyewitness Reporter, Kano State',
      },
    },
  },
  subscriber: {
    id: 'subscriber',
    label: 'Subscriber',
    icon: Users,
    portalName: 'Subscriber Portal',
    accountNoun: 'subscriber account',
    signInCta: 'Sign in to Subscriber Portal',
    brand: {
      heading: 'Stay Informed on',
      highlight: 'Every Result.',
      subtext: 'Sign in to follow verified results and support the reporters keeping our elections honest.',
      features: [
        { icon: Wifi, title: 'View Real-time Polling Unit Results', desc: 'Live updates from the polling units you track' },
        { icon: CheckCircle2, title: 'Review, Confirm & Share Results', desc: 'Verify outcomes and share them with your community' },
        { icon: Flag, title: 'Flag Collation Inconsistencies', desc: 'Raise a flag on any irregularity you spot' },
        { icon: Heart, title: 'Support an Eyewitness Reporter', desc: 'Donate to keep reporters on the ground' },
      ],
      testimonial: {
        quote: 'For the first time I can follow my polling unit results as they come in and actually trust the numbers I am seeing.',
        initials: 'AO',
        name: 'Amaka O.',
        role: 'Subscriber, Lagos State',
      },
    },
  },
  volunteer: {
    id: 'volunteer',
    label: 'Volunteer',
    icon: HandHeart,
    portalName: 'Volunteer Portal',
    accountNoun: 'volunteer account',
    signInCta: 'Sign in to Volunteer Portal',
    brand: {
      heading: 'Power the Movement',
      highlight: 'On the Ground.',
      subtext: 'Sign in to coordinate, train and mobilise for a free and fair election.',
      features: [
        { icon: BookOpen, title: 'Guide New Sign-ups', desc: 'Assist eyewitnesses with account setup' },
        { icon: Megaphone, title: 'Grassroots Mobilisation', desc: 'Be part of our grassroot mobilisers' },
        { icon: GraduationCap, title: 'Join the Training Team', desc: 'Train others to use the Eyewitness app' },
        { icon: CalendarCheck, title: 'Election Day Coordination', desc: 'Get involved in election day coordination' },
      ],
      testimonial: {
        quote: 'Training my community to monitor their own votes is the most important work I have ever been part of.',
        initials: 'TA',
        name: 'Tunde A.',
        role: 'Volunteer, Oyo State',
      },
    },
  },
};

export function getAuthRole(id?: string | null): AuthRoleConfig {
  if (id && id in AUTH_ROLES) return AUTH_ROLES[id as AuthRoleId];
  return AUTH_ROLES.eyewitness;
}
