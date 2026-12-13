'use client';

interface BrandLogoProps {
  variant?: 'mark' | 'sidebar' | 'lockup';
  className?: string;
}

export function BrandLogo({ variant = 'sidebar', className = '' }: BrandLogoProps) {
  const emblem = (
    <svg
      viewBox="0 0 120 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={
        variant === 'mark'
          ? `h-10 w-10 shrink-0 ${className}`
          : variant === 'sidebar'
            ? `h-9 w-9 shrink-0 ${className}`
            : `h-12 w-12 shrink-0 ${className}`
      }
    >
      <defs>
        <linearGradient id="rolefitGold" x1="16" y1="12" x2="104" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3C669" />
          <stop offset="50%" stopColor="#E2A84B" />
          <stop offset="100%" stopColor="#B8802A" />
        </linearGradient>
      </defs>

      {/* Corner Registration Crosshairs */}
      <g stroke="url(#rolefitGold)" strokeWidth="2.2" strokeLinecap="square">
        {/* Top-left */}
        <path d="M12 20H28M20 12V28" />
        {/* Top-right */}
        <path d="M92 20H108M100 12V28" />
        {/* Bottom-left */}
        <path d="M12 120H28M20 112V128" />
        {/* Bottom-right */}
        <path d="M92 120H108M100 112V128" />

        {/* Mid-edge Alignment Ticks */}
        <path d="M60 8V22M46 15H54M66 15H74" />
        <path d="M60 118V132M46 125H54M66 125H74" />
        <path d="M8 70H22M15 56V64M15 76V84" />
        <path d="M98 70H112M105 56V64M105 76V84" />
      </g>

      {/* Folded Document Frame */}
      <path
        d="M28 24H78L94 40V116H28V24Z"
        stroke="url(#rolefitGold)"
        strokeWidth="3.2"
        strokeLinejoin="miter"
      />
      <path
        d="M78 24V40H94"
        stroke="url(#rolefitGold)"
        strokeWidth="3"
        strokeLinejoin="miter"
      />

      {/* Top 4-Point Atelier Sparkle */}
      <path
        d="M60 32L62.4 37.6L68 40L62.4 42.4L60 48L57.6 42.4L52 40L57.6 37.6L60 32Z"
        fill="url(#rolefitGold)"
      />

      {/* Intertwined RF Monogram */}
      <g stroke="url(#rolefitGold)" strokeWidth="3.4" strokeLinecap="square" strokeLinejoin="miter">
        {/* R stem & bowl */}
        <path d="M40 53V95" />
        <path d="M36 53H57C64.5 53 69 57.5 69 64.5C69 71.5 64.5 76 57 76H40" />
        <path d="M36 95H45" />
        {/* R diagonal leg */}
        <path d="M54 76L72 95H78" />
        {/* F crossbar & top bar */}
        <path d="M65 53H83V59" />
        <path d="M68 74H79M79 69V79" />
        {/* Central vertical accent */}
        <path d="M54 58V99L49 103" />
      </g>
    </svg>
  );

  if (variant === 'mark') {
    return emblem;
  }

  if (variant === 'sidebar') {
    return (
      <div className={`flex items-center gap-2.5 ${className}`}>
        {emblem}
        <div className="min-w-0">
          <div className="font-editorial text-sm font-semibold tracking-wider text-[#E2A84B]">
            ROLEFIT
          </div>
          <div className="truncate text-[10px] font-medium tracking-[0.16em] text-[#F3F4F6] uppercase">
            Atelier Studio
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-4 ${className}`}>
      {emblem}
      <div className="h-12 w-px bg-[#E2A84B]/50" />
      <div className="text-left">
        <div className="font-editorial text-2xl font-semibold tracking-[0.08em] text-[#E2A84B] sm:text-3xl">
          ROLEFIT
        </div>
        <div className="text-xs font-medium tracking-[0.22em] text-[#F3F4F6] uppercase">
          Atelier Studio
        </div>
        <div className="mt-1 text-[10px] tracking-[0.18em] text-[#E2A84B]/85 uppercase">
          Resume Alignment Studio
        </div>
      </div>
    </div>
  );
}