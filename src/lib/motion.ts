/** Única fonte de durações e easing de transição do app (classes `duration-*`/`ease-standard` do Tailwind usam os mesmos valores). */
export const DURATIONS = {
  fast: 150,
  base: 200,
  slow: 250,
  slower: 350,
} as const;

export const EASING_STANDARD = 'cubic-bezier(0.4, 0, 0.2, 1)';
