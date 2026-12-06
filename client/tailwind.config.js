/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'], display: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'sans-serif'] },
      colors: {
        brand: { 50: '#eef0ff', 100: '#e0e4ff', 200: '#c7cdfe', 500: '#5b50e6', 600: '#4640de', 700: '#3a34bd', 800: '#2f2a96' },
        ink: { 900: '#14112b', 800: '#1d1a3a', 700: '#2b2750', 500: '#6b6a85', 400: '#9b9ab3', 200: '#e6e6f0', 100: '#f1f1f8', 50: '#f7f7fc' },
        sun: '#ffc83d',
      },
      boxShadow: { card: '0 1px 2px rgba(20,17,43,.04), 0 6px 24px -8px rgba(20,17,43,.08)' },
    },
  },
  plugins: [],
};
