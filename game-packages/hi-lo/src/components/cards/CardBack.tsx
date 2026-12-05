interface CardBackProps {
  className?: string;
}

/**
 * Luxury Theory11-inspired casino card back with ivory printed edge,
 * deep sapphire-obsidian guilloché lattice, and gold/emerald/crimson compass crest.
 */
export function CardBack({ className = "" }: CardBackProps) {
  return (
    <div className={`hl-card-back-surface overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 160 224" className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <radialGradient id="hl-back-navy" cx="50%" cy="46%" r="72%">
            <stop offset="0%" stopColor="#162244" />
            <stop offset="62%" stopColor="#0b1227" />
            <stop offset="100%" stopColor="#060a16" />
          </radialGradient>
          <linearGradient id="hl-back-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff4cf" />
            <stop offset="45%" stopColor="#e2c47a" />
            <stop offset="100%" stopColor="#94691d" />
          </linearGradient>
          <pattern id="hl-guilloche" width="14" height="14" patternUnits="userSpaceOnUse">
            <path d="M7 0 L14 7 L7 14 L0 7 Z" fill="none" stroke="#e2c47a" strokeOpacity="0.16" strokeWidth="0.7" />
            <circle cx="7" cy="7" r="1.1" fill="#e2c47a" fillOpacity="0.22" />
            <circle cx="0" cy="0" r="0.7" fill="#e2c47a" fillOpacity="0.14" />
          </pattern>
        </defs>

        <rect width="160" height="224" rx="14" fill="#f3ebd9" />
        <rect x="6" y="6" width="148" height="212" rx="10" fill="url(#hl-back-navy)" />
        <rect x="10" y="10" width="140" height="204" rx="8" fill="url(#hl-guilloche)" stroke="url(#hl-back-gold)" strokeWidth="1.2" strokeOpacity="0.72" />
        <rect x="15" y="15" width="130" height="194" rx="5" fill="none" stroke="#e2c47a" strokeWidth="0.65" strokeOpacity="0.35" />

        {[
          [24, 24],
          [136, 24],
          [24, 200],
          [136, 200],
        ].map(([cx, cy], idx) => (
          <g key={idx} transform={`translate(${cx} ${cy})`}>
            <polygon points="0,-5 5,0 0,5 -5,0" fill="#0b1227" stroke="url(#hl-back-gold)" strokeWidth="0.9" />
            <circle r="1.4" fill="#e2c47a" />
          </g>
        ))}

        <line x1="80" y1="24" x2="80" y2="200" stroke="url(#hl-back-gold)" strokeWidth="0.6" strokeOpacity="0.3" />
        <line x1="28" y1="112" x2="132" y2="112" stroke="url(#hl-back-gold)" strokeWidth="0.6" strokeOpacity="0.3" />

        <g transform="translate(80 112)">
          <polygon points="0,-42 30,0 0,42 -30,0" fill="#080e1f" stroke="url(#hl-back-gold)" strokeWidth="1.1" strokeOpacity="0.7" />
          <circle r="24" fill="#080d1c" stroke="url(#hl-back-gold)" strokeWidth="1.5" />
          <circle r="19" fill="none" stroke="#e2c47a" strokeWidth="0.6" strokeOpacity="0.45" strokeDasharray="2 2" />
          <path d="M0 -13 L8 -3 L-8 -3 Z" fill="#34d399" />
          <rect x="-10" y="-0.9" width="20" height="1.8" rx="0.9" fill="url(#hl-back-gold)" />
          <path d="M0 13 L8 3 L-8 3 Z" fill="#fb7185" />
        </g>
      </svg>
    </div>
  );
}
