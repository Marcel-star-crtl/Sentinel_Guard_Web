/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        grantsman: {
          50: '#FBF8F3',
          100: '#F5EFE7',
          200: '#EBE0D0',
          300: '#DCC9B0',
          400: '#D4AF37',
          500: '#C9A227',
          600: '#B8941E',
          700: '#967518',
          800: '#6B5411',
          900: '#3E300A',
        },
      },
    },
  },
  plugins: [],
}