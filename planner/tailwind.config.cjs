/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        clarion: {
          black: '#141310',
          espresso: '#1F1E1A',
          umber: '#6B6458',
          taupe: '#B6AE9F',
          sage: '#C5C7BC',
          ivory: '#C5C7BC',
          paper: '#DEDED1',
          cream: '#FBF3D1',
          indigo: '#233B57',
          saffron: '#9E471E',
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
