/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#153F32',
          secondary: '#29966C',
          tint: '#EAF5F0',
        },
        canvas: '#F6F8F7',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#17251F',
          muted: '#52665D',
          subtle: '#7B8E85',
        },
        line: '#E1E8E4',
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
      borderRadius: {
        lg: '0.625rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
    },
  },
  plugins: [],
};
