/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./index.dev.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        clarion: {
          navy: '#141B2D',
          'navy-elevated': '#192238',
          'navy-card': '#1D2740',
          'navy-deep': '#0E1321',
          pearl: '#F4F1EA',
          'pearl-soft': '#FAF8F3',
          coral: '#FF5A4E',
          'coral-hover': '#FF4436',
          'coral-soft': '#FF7B71',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Montserrat"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        '3d-light': '0 20px 40px -15px rgba(20, 27, 45, 0.12), 0 0 0 1px rgba(20, 27, 45, 0.06), 0 2px 4px rgba(20, 27, 45, 0.04)',
        '3d-dark': '0 25px 50px -12px rgba(6, 9, 18, 0.75), 0 0 0 1px rgba(244, 241, 234, 0.08), 0 0 36px rgba(255, 90, 78, 0.14)',
        'glass-glow': '0 0 30px rgba(255, 90, 78, 0.28)',
        'coral-cta': '0 14px 34px -10px rgba(255, 90, 78, 0.6)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        }
      }
    },
  },
  plugins: [],
}
