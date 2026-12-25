/** Ilustração decorativa do calendário colorido usada no painel de login. Puramente ornamental. */
export function CalendarIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 260" className={className} aria-hidden="true">
      <circle cx="233" cy="62" r="46" fill="#C62815" opacity="0.85" />
      <circle cx="64" cy="196" r="36" fill="#7A5B12" opacity="0.5" />
      <clipPath id="qta-card-clip">
        <rect x="56" y="50" width="188" height="172" rx="18" />
      </clipPath>
      <g clipPath="url(#qta-card-clip)">
        <rect x="56" y="50" width="188" height="172" fill="#FFFFFF" />
        <rect x="56" y="50" width="188" height="42" fill="#FCA315" />
      </g>
      <rect x="102" y="36" width="10" height="24" rx="5" fill="#0D1C1B" />
      <rect x="188" y="36" width="10" height="24" rx="5" fill="#0D1C1B" />

      {[
        ['#1D5FD1', '#FCA315', '#0B7A3B', '#7C3AED'],
        ['#FCA315', '#1D5FD1', '#C62815', '#0B7A3B'],
        ['#7C3AED', '#C62815', '#FCA315', '#1D5FD1'],
      ].map((row, rowIdx) =>
        row.map((color, colIdx) => (
          <circle
            key={`${rowIdx}-${colIdx}`}
            cx={92 + colIdx * 42}
            cy={112 + rowIdx * 28}
            r="7"
            fill={color}
          />
        )),
      )}

      <rect x="76" y="196" width="86" height="12" rx="6" fill="#1D5FD1" />
      <rect x="170" y="196" width="48" height="12" rx="6" fill="#E9DDFD" />
    </svg>
  );
}
