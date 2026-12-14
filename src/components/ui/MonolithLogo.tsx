interface MonolithLogoProps {
  size?: number
  withWordmark?: boolean
  className?: string
}

/**
 * The MONOLITH emblem: a stepped Art Deco M built from two fluted towers and a
 * chevron valley. Metallic champagne gold on alabaster hairlines.
 */
export function MonolithLogo({ size = 26, withWordmark = false, className = '' }: MonolithLogoProps) {
  return (
    <span className={`brand ${className}`}>
      <svg
        className="brand-mark"
        width={size * 0.86}
        height={size}
        viewBox="0 0 48 56"
        fill="none"
        role="img"
        aria-label="MONOLITH"
      >
        <defs>
          <linearGradient id="monolith-gold" x1="4" y1="6" x2="44" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#EBD198" />
            <stop offset="0.48" stopColor="#D8B46A" />
            <stop offset="1" stopColor="#B08E4F" />
          </linearGradient>
        </defs>
        <g strokeLinejoin="miter" strokeLinecap="butt">
          <path
            d="M9.5 45V13.5L24 32.5L38.5 13.5V45"
            stroke="url(#monolith-gold)"
            strokeWidth="8.5"
          />
          <path d="M9.5 17V42" stroke="#F4EFE6" strokeWidth="1.1" opacity="0.4" />
          <path d="M38.5 17V42" stroke="#F4EFE6" strokeWidth="1.1" opacity="0.4" />
          <path d="M14.5 20.5L24 33L33.5 20.5" stroke="#F4EFE6" strokeWidth="0.9" opacity="0.32" />
          <path d="M4 48.5H15M33 48.5H44" stroke="url(#monolith-gold)" strokeWidth="3" />
          <path d="M6.5 52H15M33 52H41.5" stroke="url(#monolith-gold)" strokeWidth="1.6" opacity="0.7" />
        </g>
      </svg>
      {withWordmark && <span className="brand-word">MONOLITH</span>}
    </span>
  )
}
