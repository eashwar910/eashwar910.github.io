/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // The dyed yarns (src/cloth/yarn.ts), as CSS variables from index.css.
      colors: Object.fromEntries(
        ['rice', 'husk', 'turmeric', 'straw', 'madder', 'wine', 'coral', 'lotus', 'indigo', 'ink', 'sky', 'mist', 'paddy', 'leaf', 'forest', 'soil'].map((y) => [y, `rgb(var(--${y}) / <alpha-value>)`]),
      ),
    },
  },
  plugins: [],
};
