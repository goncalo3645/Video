import React from 'react';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

/**
 * ArenaDebate channel emblem: concentric oval arena rings framing
 * opposing white (left) and crimson (right) speech bubbles with "VS".
 */
export const ArenaDebateLogo: React.FC<LogoProps> = ({
  className = 'w-12 h-12',
  showWordmark = false,
}) => {
  return (
    <div className="inline-flex flex-col items-center gap-1.5 select-none">
      <svg
        viewBox="0 0 120 84"
        fill="none"
        className={className}
        aria-label="ArenaDebate"
      >
        <ellipse cx="60" cy="44" rx="54" ry="28" stroke="#52525B" strokeWidth="2.5" />
        <ellipse cx="60" cy="44" rx="44" ry="21" stroke="#3F3F46" strokeWidth="1.5" />
        <path
          d="M16 44V54C16 66 35.7 75 60 75C84.3 75 104 66 104 54V44"
          stroke="#3F3F46"
          strokeWidth="2"
        />

        {/* Right crimson speech bubble */}
        <path
          d="M57 23C57 17.5 61.5 13 67 13H83C88.5 13 93 17.5 93 23V35C93 40.5 88.5 45 83 45H79L81 53L72 45H67C61.5 45 57 40.5 57 35V23Z"
          fill="#B91C3C"
        />

        {/* Left white-outlined speech bubble */}
        <path
          d="M27 23C27 17.5 31.5 13 37 13H53C58.5 13 63 17.5 63 23V35C63 40.5 58.5 45 53 45H48L39 53L41 45H37C31.5 45 27 40.5 27 35V23Z"
          fill="#050505"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />

        <text
          x="60"
          y="34"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Barlow Condensed, sans-serif"
          fontWeight="800"
          fontSize="15"
          letterSpacing="0.04em"
        >
          VS
        </text>
      </svg>
      {showWordmark && (
        <span className="font-display font-extrabold uppercase tracking-[0.14em] text-white text-[clamp(11px,1.2vw,16px)] leading-none">
          ARENADEBATE
        </span>
      )}
    </div>
  );
};

/**
 * Minimalist white wireframe crown hovering above the leading club.
 */
export const ArenaCrown: React.FC<{ className?: string }> = ({ className = 'w-6 h-5' }) => (
  <svg viewBox="0 0 32 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 18L2 6L10 12L16 4L22 12L30 6L28 18H4Z"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <line x1="5" y1="21.5" x2="27" y2="21.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/**
 * UEFA Champions League official Starball emblem.
 */
export const ChampionsStarballIcon: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8',
}) => (
  <img
    src="/assets/logos/ucl.svg"
    alt="UEFA Champions League"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`${className} object-contain select-none`}
  />
);

/**
 * Official UEFA European Champion Clubs' Cup ("Orelhuda") trophy.
 */
export const EuropeanCupIcon: React.FC<{
  crossed?: boolean;
  className?: string;
}> = ({ crossed = false, className = 'w-8 h-8' }) => (
  <span
    className={`relative inline-flex items-center justify-center select-none ${className}`}
    aria-label="Taça dos Campeões Europeus"
  >
    <img
      src="/assets/logos/european_cup.svg"
      alt="Taça dos Campeões Europeus"
      draggable={false}
      referrerPolicy="no-referrer"
      className={`w-full h-full object-contain ${
        crossed
          ? 'grayscale opacity-45 contrast-125'
          : 'drop-shadow-[0_0_4px_rgba(255,255,255,0.2)]'
      }`}
    />
    {crossed && (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <line
          x1="8"
          y1="8"
          x2="40"
          y2="40"
          stroke="#E11D48"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <line
          x1="40"
          y1="8"
          x2="8"
          y2="40"
          stroke="#E11D48"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    )}
  </span>
);

/**
 * Official UEFA Europa League / Taça UEFA emblem.
 */
export const EuropaLeagueIcon: React.FC<{
  crossed?: boolean;
  className?: string;
}> = ({ crossed = false, className = 'w-8 h-8' }) => (
  <span
    className={`relative inline-flex items-center justify-center select-none ${className}`}
    aria-label="Liga Europa / Taça UEFA"
  >
    <img
      src="/assets/logos/uel.svg"
      alt="UEFA Europa League"
      draggable={false}
      referrerPolicy="no-referrer"
      className={`w-full h-full object-contain ${
        crossed ? 'grayscale opacity-45' : ''
      }`}
    />
    {crossed && (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <line
          x1="8"
          y1="8"
          x2="40"
          y2="40"
          stroke="#E11D48"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <line
          x1="40"
          y1="8"
          x2="8"
          y2="40"
          stroke="#E11D48"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    )}
  </span>
);

/**
 * Ballon d'Or (Golden Ball on crystalline base).
 */
export const BallonDorIcon: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8',
}) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-label="Bola de Ouro">
    <circle cx="24" cy="18" r="11.5" fill="#F59E0B" fillOpacity="0.22" stroke="#FBBF24" strokeWidth="2" />
    <path
      d="M24 12L28 15L26.5 20H21.5L20 15L24 12Z"
      fill="#FBBF24"
    />
    <path
      d="M24 7V12M28 15L34 14M26.5 20L30 26M21.5 20L18 26M20 15L14 14"
      stroke="#FBBF24"
      strokeWidth="1.4"
    />
    <path d="M16 40L19 31H29L32 40H16Z" stroke="#A1A1AA" strokeWidth="1.8" fill="rgba(255,255,255,0.08)" />
    <line x1="13" y1="42" x2="35" y2="42" stroke="#E4E4E7" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/**
 * Official Liga Portugal emblem.
 */
export const LigaTrophyIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <img
    src="/assets/logos/liga_portugal.svg"
    alt="Liga Portugal"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`${className} object-contain select-none`}
  />
);

/**
 * Minimalist trophy with optional crimson cross-out for lost finals.
 */
export const ArenaTrophyIcon: React.FC<{
  crossed?: boolean;
  className?: string;
}> = ({ crossed = false, className = 'w-8 h-8' }) => (
  <EuropaLeagueIcon crossed={crossed} className={className} />
);

/**
 * Technical viewfinder corner brackets [ ] around focal match-ups or verdicts.
 */
export const ArenaCornerBrackets: React.FC<{
  children: React.ReactNode;
  className?: string;
  accent?: 'white' | 'crimson';
}> = ({ children, className = '', accent = 'white' }) => {
  const borderCol = accent === 'crimson' ? 'border-[#B91C3C]' : 'border-white/55';
  return (
    <div className={`relative ${className}`}>
      <span className={`pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 ${borderCol}`} />
      <span className={`pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 ${borderCol}`} />
      <span className={`pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 ${borderCol}`} />
      <span className={`pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 ${borderCol}`} />
      {children}
    </div>
  );
};
