import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#060a12',
        surface: '#0f172a',
        surfaceAlt: '#162033',
      },
    },
  },
  plugins: [],
};
export default config;