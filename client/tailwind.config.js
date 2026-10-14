export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      colors: {
        industrial: {
          950: '#09111f',
          900: '#111827',
          800: '#1f2937',
          700: '#374151',
          600: '#4b5563'
        },
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af'
        },
        accent: {
          500: '#f59e0b',
          600: '#d97706'
        }
      },
      boxShadow: {
        premium: '0 18px 55px rgba(15, 23, 42, 0.08)',
        soft: '0 10px 30px rgba(15, 23, 42, 0.06)'
      }
    }
  },
  plugins: []
};
