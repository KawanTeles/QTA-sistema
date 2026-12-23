/**
 * Fonte única das durações e curvas de animação do app. Os valores aqui
 * espelham as classes Tailwind (ver tailwind.config.ts e index.css) — quando
 * mudar um, mude o outro junto. Usado nos poucos lugares que precisam do
 * número em JS (setTimeout de fechamento de modal, delay de stagger);
 * o resto vem só de classes utilitárias.
 */
export const MOTION = {
  /** Abertura de modal/diálogo: subida de 12px + escala 0,98→1 + opacidade. */
  durationOpen: 200,
  /** Fechamento de modal/diálogo, invertendo a entrada. */
  durationClose: 150,
  durationToastEnter: 200,
  durationToastExit: 150,
  /** Troca de mês/visão: deslocamento horizontal + opacidade. */
  durationView: 220,
  /** Feedback de toque (escala + fundo) em botões, chips e linhas. */
  durationPress: 100,
  /** Pílula da navegação inferior deslizando entre itens. */
  durationNavPill: 200,
  /** Entrada escalonada da lista: no máximo 6 itens, intervalo e teto abaixo de 250ms. */
  staggerInterval: 30,
  staggerMaxItems: 6,

  /** Curva para entradas (modal, toast, troca de visão, stagger de lista). */
  easeEnter: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  /** Curva padrão para o restante (saídas, hover, estados). */
  easeStandard: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const;
