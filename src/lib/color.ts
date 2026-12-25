/** Utilidades de cor para exibir a cor salva de uma categoria como fundo suave + texto com contraste garantido. */

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const hn = h / 360;
  return {
    r: hue2rgb(hn + 1 / 3) * 255,
    g: hue2rgb(hn) * 255,
    b: hue2rgb(hn - 1 / 3) * 255,
  };
}

function relativeLuminance({ r, g, b }: RGB): number {
  const channel = (c: number) => {
    const cn = c / 255;
    return cn <= 0.03928 ? cn / 12.92 : Math.pow((cn + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a: RGB, b: RGB): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

const TINT_ALPHA = 0.14;
const MIN_CONTRAST = 4.5;
// Fundo "suave" é renderizado sobre o branco dos cards/listas; aproxima isso
// para medir o contraste do texto escurecido contra o fundo real.
const ASSUMED_BG: RGB = { r: 253, g: 253, b: 252 };

/** Cor salva da categoria -> {bg: fundo suave (~14%), text: versão escura com contraste >= 4.5:1, dot: cor original}. */
export function categoryTint(hex: string): { bg: string; text: string; dot: string } {
  const rgb = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(rgb);

  let textRgb = rgb;
  let lightness = l;
  // Escurece em passos até atingir contraste mínimo, sem passar de quase-preto.
  for (let i = 0; i < 20 && lightness > 0.08; i++) {
    if (contrastRatio(textRgb, ASSUMED_BG) >= MIN_CONTRAST) break;
    lightness = Math.max(0.08, lightness - 0.05);
    textRgb = hslToRgb(h, Math.max(s, 0.35), lightness);
  }

  return {
    bg: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${TINT_ALPHA})`,
    text: rgbToHex(textRgb),
    dot: hex,
  };
}

const WHITE: RGB = { r: 255, g: 255, b: 255 };

/** Cor sólida da categoria (chip selecionado, faixa de feriado) -> branco ou noite, o que garantir contraste >= 4.5:1. */
export function onSolidText(hex: string): string {
  const rgb = hexToRgb(hex);
  return contrastRatio(WHITE, rgb) >= MIN_CONTRAST ? '#FFFFFF' : '#0D1C1B';
}
