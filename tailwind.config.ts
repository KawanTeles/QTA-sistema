import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: {
        xs: '360px',
      },
      colors: {
        noite: '#0D1C1B',
        sol: '#FCA315',
        brasa: '#C62815',
        fundo: '#F4F5F3',
        linha: '#DDE2E0',
        texto: {
          suave: '#52605E',
          // Era #A9BBB8 (contraste 1,83:1 contra branco — abaixo do mínimo de
          // 4,5:1 exigido para texto legível, não só decorativo). Mesma matiz,
          // escurecida: 5,14:1 contra branco, 4,70:1 contra fundo.
          leve: '#64706E',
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
        220: '220ms',
        250: '250ms',
        350: '350ms',
      },
      transitionTimingFunction: {
        // Mantidos em sincronia com src/lib/motion.ts.
        standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
        enter: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config;
