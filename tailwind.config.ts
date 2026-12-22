import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        noite: '#0D1C1B',
        sol: '#FCA315',
        brasa: '#C62815',
        fundo: '#F4F5F3',
        linha: '#DDE2E0',
        texto: {
          suave: '#52605E',
          leve: '#A9BBB8',
        },
      },
      fontFamily: {
        sans: ['"Barlow Semi Condensed"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
      },
      spacing: {
        safe: 'env(safe-area-inset-bottom)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
        250: '250ms',
        350: '350ms',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config;
