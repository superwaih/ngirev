/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hi:      'rgb(var(--accent-hi-rgb) / <alpha-value>)',
        },
        brand: {
          50:  '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        ink: {
          950: '#06080a',
          900: '#0d1014',
          800: '#141820',
          700: '#1c2230',
          600: '#242b3a',
          500: '#2e3847',
          border: '#232c3a',
          muted:  '#3a4556',
        },
      },
      fontFamily: {
        sans:    ['Outfit', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
        mono:    ['DM Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.65rem', { lineHeight: '1rem' }],
      },
      letterSpacing: {
        'display': '-0.02em',
        'tight-2': '-0.015em',
      },
      animation: {
        'float':        'float 7s ease-in-out infinite',
        'fade-up':      'fadeUp 0.6s ease-out both',
        'fade-in':      'fadeIn 0.5s ease-out both',
        'slide-right':  'slideRight 0.5s ease-out both',
        'marquee':      'marquee 28s linear infinite',
        'pulse-soft':   'pulseSoft 3s ease-in-out infinite',
        'shimmer':      'shimmer 2.2s ease-in-out infinite',
        'ping-slow':    'ping 2.5s cubic-bezier(0,0,0.2,1) infinite',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%':     { transform: 'translateY(-14px) rotate(0.5deg)' },
        },
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideRight: {
          '0%':   { opacity: '0', transform: 'translateX(-16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        marquee: {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        pulseSoft: {
          '0%,100%': { opacity: '1' },
          '50%':     { opacity: '0.5' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
      },
      boxShadow: {
        'card':     '0 1px 3px rgba(0,0,0,0.07), 0 4px 12px rgba(0,0,0,0.05)',
        'card-md':  '0 2px 8px rgba(0,0,0,0.08), 0 8px 28px rgba(0,0,0,0.08)',
        'card-lg':  '0 4px 16px rgba(0,0,0,0.10), 0 16px 48px rgba(0,0,0,0.10)',
        'glow-sm':  '0 0 20px rgba(34,197,94,0.18)',
        'glow-md':  '0 0 40px rgba(34,197,94,0.22)',
        'glow-lg':  '0 0 80px rgba(34,197,94,0.18)',
        'ink':      '0 2px 8px rgba(0,0,0,0.35), 0 8px 32px rgba(0,0,0,0.25)',
      },
    },
  },
  plugins: [],
}
