/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#153F32',
          deep: '#0E2D23',
          secondary: '#29966C',
          emerald: '#34B383',
          tint: '#EAF5F0',
          gold: '#C89236',
          goldTint: '#FEF7E7',
        },
        canvas: '#F6F8F7',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#17251F',
          muted: '#52665D',
          subtle: '#7B8E85',
        },
        line: '#DCE5E0',
        semantic: {
          success: '#1E8E5A',
          warning: '#C77D0A',
          error: '#C93B3B',
          info: '#1D6FA5',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans Telugu',
          'Noto Sans Devanagari',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 3px rgba(21, 63, 50, 0.05), 0 6px 20px -8px rgba(21, 63, 50, 0.08)',
        elevated: '0 4px 12px rgba(21, 63, 50, 0.07), 0 18px 36px -12px rgba(21, 63, 50, 0.14)',
      },
      borderRadius: {
        xl: '0.875rem',
        lg: '0.625rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
    },
  },
  plugins: [],
};
