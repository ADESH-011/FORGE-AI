/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        clarion: {
          black: '#000000',
          espresso: '#1F150C',
          umber: '#412D15',
          ivory: '#E1DCC9',
          paper: '#F2EDE0',
          indigo: '#2B326B',
          saffron: '#C98427',
        },
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        numeric: ['"Space Grotesk"', '"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
