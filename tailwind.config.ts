import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eef7f0', 100: '#d7ecdd', 500: '#15803d', 600: '#166534', 700: '#14532d' },
      },
    },
  },
  plugins: [],
};
export default config;
