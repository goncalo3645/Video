import React, { useState } from 'react';
import { ClubId } from '../data/videoScript';

interface CrestProps {
  club: ClubId | 'boavista';
  className?: string;
}

const CLUB_ASSETS: Record<
  ClubId | 'boavista',
  { src: string; alt: string; abbr: string }
> = {
  benfica: {
    src: '/assets/logos/benfica.svg',
    alt: 'SL Benfica',
    abbr: 'SLB',
  },
  porto: {
    src: '/assets/logos/porto.svg',
    alt: 'FC Porto',
    abbr: 'FCP',
  },
  sporting: {
    src: '/assets/logos/sporting.svg',
    alt: 'Sporting CP',
    abbr: 'SCP',
  },
  boavista: {
    src: '/assets/logos/boavista.svg',
    alt: 'Boavista FC',
    abbr: 'BFC',
  },
};

export const ClubCrest: React.FC<CrestProps> = ({
  club,
  className = 'w-12 h-12',
}) => {
  const [hasError, setHasError] = useState(false);
  const asset = CLUB_ASSETS[club];

  if (hasError) {
    return (
      <span
        className={`inline-flex items-center justify-center border border-white/30 bg-zinc-900 font-display font-extrabold text-[10px] tracking-wider text-white select-none ${className}`}
        aria-label={asset.alt}
      >
        {asset.abbr}
      </span>
    );
  }

  return (
    <img
      src={asset.src}
      alt={asset.alt}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${className} object-contain select-none drop-shadow-[0_0_1px_rgba(255,255,255,0.28)]`}
    />
  );
};
