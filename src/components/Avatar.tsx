const PALETTE = ['#1D5FD1', '#0B7A3B', '#7C3AED', '#475569', '#C62815', '#0F3F3A'];

function colorFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

interface AvatarProps {
  /** Nome ou e-mail da pessoa — define a inicial mostrada e, por hash, uma cor estável. */
  name: string;
  size?: number;
}

/** Avatar circular com a inicial do nome/e-mail. Sempre usado ao lado do nome por extenso, nunca sozinho. */
export function Avatar({ name, size = 36 }: AvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, backgroundColor: colorFor(name) }}
      className="flex shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
    >
      {initial}
    </span>
  );
}
