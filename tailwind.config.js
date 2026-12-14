/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['Poppins', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f4f6fa',
          100: '#e6ebf3',
          200: '#c9d4e6',
          300: '#9db4d2',
          400: '#6b8db8',
          500: '#4870a0',
          600: '#385884',
          700: '#2e476b',
          800: '#283c59',
          900: '#1b2a44',
          950: '#0f1a2e',
        },
      },
    },
  },
  plugins: [],
};
