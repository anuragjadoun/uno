import React, { useId } from 'react';

interface SpiralLogoProps {
  size?: number;
  className?: string;
}

export const SpiralLogo: React.FC<SpiralLogoProps> = React.memo(({
  size = 64,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const coreId = `spiral-core-${uid}`;
  const bladePath = 'M 256 62 C 378 88 396 220 302 266 C 340 230 338 140 256 62 Z';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="45%" stopColor="#FDE68A" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="256" cy="256" r="174" fill="#FFFFFF" fillOpacity="0.03" />

      <g>
        <path d={bladePath} fill="#EF4444" />
        <path d={bladePath} fill="#F59E0B" transform="rotate(90 256 256)" />
        <path d={bladePath} fill="#10B981" transform="rotate(180 256 256)" />
        <path d={bladePath} fill="#3B82F6" transform="rotate(270 256 256)" />
      </g>

      <circle cx="256" cy="256" r="54" fill={`url(#${coreId})`} />
      <circle
        cx="256"
        cy="256"
        r="26"
        fill="#09090B"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="3"
      />
      <circle cx="256" cy="256" r="12" fill="#FAFAFA" />
    </svg>
  );
});
SpiralLogo.displayName = 'SpiralLogo';
