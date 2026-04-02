const { createGlobPatternsForDependencies } = require('@nx/angular/tailwind');
const { join } = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    join(__dirname, 'src/**/!(*.stories|*.spec).{ts,html}'),
    ...createGlobPatternsForDependencies(__dirname),
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
      },
      fontSize: {
        overline: ['10px', { lineHeight: '1rem', letterSpacing: '0.14em' }],
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      colors: {
        pearl: {
          50: '#fdfcfa',
          100: '#faf8f5',
          200: '#f0ebe3',
        },
        slate: {
          deep: '#0a0c10',
          850: '#12151c',
        },
        electric: {
          DEFAULT: '#7c3aed',
          bright: '#a78bfa',
          glow: '#8b5cf6',
        },
        mint: {
          DEFAULT: '#34d399',
          soft: '#6ee7b7',
          glow: '#10b981',
        },
      },
      boxShadow: {
        glass: '0 8px 32px rgba(124, 58, 237, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04)',
        'glass-dark':
          '0 8px 40px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
        card: '0 4px 24px -4px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.04)',
        'lift-soft':
          '0 24px 48px -16px rgba(15, 23, 42, 0.12), 0 8px 24px -8px rgba(124, 58, 237, 0.08), 0 0 0 1px rgba(255, 255, 255, 0.65)',
        'lift-soft-dark':
          '0 24px 48px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.06)',
        'card-float':
          '0 12px 40px -12px rgba(124, 58, 237, 0.12), 0 4px 16px -4px rgba(0, 0, 0, 0.06)',
        'card-float-dark':
          '0 12px 40px -8px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.05)',
        'neon-ring':
          '0 0 0 1px rgba(255,255,255,0.4), 0 0 40px rgba(167, 139, 250, 0.45), 0 0 80px rgba(52, 211, 153, 0.2)',
      },
      backdropBlur: {
        frost: '20px',
        glass: '25px',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'mesh-drift': 'meshDrift 22s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        meshDrift: {
          '0%, 100%': { transform: 'scale(1) translate(0, 0)', opacity: '0.95' },
          '33%': { transform: 'scale(1.03) translate(1%, -1%)', opacity: '1' },
          '66%': { transform: 'scale(1.02) translate(-1%, 1%)', opacity: '0.98' },
        },
      },
    },
  },
  plugins: [],
};
