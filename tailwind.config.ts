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
        'noite-2': '#0F3F3A',
        sol: '#FCA315',
        brasa: '#C62815',
        fundo: '#F1F4F2',
        linha: '#DDE2E0',
        azul: '#1D5FD1',
        campo: {
          DEFAULT: '#F7F9F8',
          borda: '#B9C3C0',
        },
        aviso: {
          fundo: '#EEF4FF',
          texto: '#143F8F',
        },
        texto: {
          suave: '#52605E',
          // Era #A9BBB8 (contraste 1,83:1 contra branco — abaixo do mínimo de
          // 4,5:1 exigido para texto legível, não só decorativo). Mesma matiz,
          // escurecida: 5,14:1 contra branco, 4,70:1 contra fundo.
          leve: '#64706E',
        },
        // Para texto sobre fundo escuro (menu lateral, topo mobile) — não
        // usar texto.suave/leve aqui, que foram calibrados contra fundo claro.
        sobre: {
          forte: '#C9D6D3',
          suave: '#A9BBB8',
        },
      },
      fontFamily: {
        sans: ['"Barlow Semi Condensed"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        // Campos e botões (12-16px) usam sm/md; cartões e painéis (16-28px)
        // usam md/lg/xl. Mudar aqui já ajusta o app inteiro, sem tocar componentes.
        sm: '12px',
        md: '16px',
        lg: '20px',
        xl: '28px',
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
