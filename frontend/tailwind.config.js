/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#173F35',
          deep: '#102F28',
          light: '#235A4D',
          muted: '#2E6759',
          border: '#1A4A3F',
        },
        sand: {
          DEFAULT: '#E8DDC7',
          light: '#F5F0E6',
          warm: '#FCFAF5',
          dark: '#D8CCA8',
          border: '#DDD8CC',
        },
        accent: {
          green: '#78947B',
          soft: '#9EB5A1',
        },
        ink: {
          DEFAULT: '#202923',
          muted: '#777C74',
          light: '#949992',
        },
        border: {
          DEFAULT: '#DDD8CC',
          light: '#ECE7DC',
          dark: '#BDB7A8',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 2px 10px rgba(16, 47, 40, 0.04), 0 1px 3px rgba(16, 47, 40, 0.02)',
        card: '0 4px 20px -2px rgba(16, 47, 40, 0.06), 0 2px 6px -1px rgba(16, 47, 40, 0.04)',
        elevated: '0 12px 32px -4px rgba(16, 47, 40, 0.12), 0 4px 12px -2px rgba(16, 47, 40, 0.06)',
      },
    },
  },
  plugins: [],
}
