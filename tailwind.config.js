/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        solcan: {
          crimson: '#8B0D14',
          crimsonDark: '#5E070C',
          ribbon: '#C8161D',
          pine: '#1E3F20',
          gold: '#D4A843',
          goldLight: '#F8E8B8',
          navy: '#0F256E',
          ivory: '#FCF6F5'
        }
      },
      fontFamily: {
        script: ['"Playfair Display"', 'Georgia', '"Times New Roman"', 'serif'],
        calligraphy: ['"Great Vibes"', '"Playfair Display"', 'cursive'],
        hand: ['Caveat', '"Segoe Print"', 'cursive'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif']
      }
    }
  },
  plugins: []
};
