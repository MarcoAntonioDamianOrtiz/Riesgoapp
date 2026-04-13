/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        risk: {
          low: '#1D9E75',
          medium: '#EF9F27',
          high: '#E24B4A'
        }
      }
    }
  },
  plugins: []
}
