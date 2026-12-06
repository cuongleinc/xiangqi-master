import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0E0D0B',
        'ink-elevated': '#171512',
        'ink-card': '#1E1B17',
        'ink-hover': '#28241E',
        'ink-border': '#302A22',
        brass: '#D4AF6A',
        'brass-light': '#ECD095',
        'brass-dim': '#8C7040',
        cinnabar: '#C83E37',
        'cinnabar-bright': '#E05248',
        'cinnabar-deep': '#8E241E',
        jade: '#4E9F76',
        amber: '#D99B38',
        ivory: '#F4ECE0',
        'ivory-muted': '#A69B8A',
        'ivory-subtle': '#6D6457',
        ebony: '#0E0D0B',
        lacquer: '#171512',
        gold: '#D4AF6A',
        'gold-light': '#ECD095',
        'gold-dim': '#8C7040',
        cream: '#F4ECE0',
        'cream-dim': '#A69B8A',
        'red-chinese': '#C83E37',
      },
      fontFamily: {
        sans: ['Be Vietnam Pro', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Cormorant Garamond', 'Noto Serif SC', 'serif'],
        serif: ['Noto Serif SC', 'Cormorant Garamond', 'serif'],
        brush: ['Ma Shan Zheng', 'Noto Serif SC', 'serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
