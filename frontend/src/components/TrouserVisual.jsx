import { COLOR_PALETTE } from '../utils/trouserColors';

export function TrouserVisual({ kategori = 'Chino', warna = 'Hitam', className = 'h-36 w-32' }) {
  const palette = COLOR_PALETTE[warna] || COLOR_PALETTE.Hitam;
  const cat = String(kategori || 'Chino').toLowerCase();

  const isWide = cat === 'kulot';
  const isJogger = cat === 'jogger';
  const isCargo = cat === 'cargo';
  const isJeans = cat === 'jeans';
  const isFormal = cat === 'formal';
  const isSport = cat === 'sport';

  const leftLegOuter = isWide ? 24 : 30;
  const leftAnkleOuter = isWide ? 18 : isJogger ? 35 : 32;
  const leftAnkleInner = isWide ? 47 : isJogger ? 46 : 46;
  const rightAnkleInner = isWide ? 53 : isJogger ? 54 : 54;
  const rightAnkleOuter = isWide ? 82 : isJogger ? 65 : 68;
  const rightLegOuter = isWide ? 76 : 70;

  return (
    <svg
      viewBox="0 0 100 120"
      className={className}
      role="img"
      aria-label={`Gambar celana ${kategori} ${warna}`}
    >
      <path
        d={`M29 12 H71 L${rightLegOuter} 40 L${rightAnkleOuter} 106 H${rightAnkleInner} L50 48 L${leftAnkleInner} 106 H${leftAnkleOuter} L${leftLegOuter} 40 Z`}
        fill={palette.main}
        stroke={palette.shade}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={`M50 18 L50 48 L${rightAnkleInner} 106 H${rightAnkleOuter} L${rightLegOuter} 40 L71 12 H50 Z`}
        fill={palette.shade}
        opacity="0.2"
      />
      <rect x="29" y="10" width="42" height="8" rx="1.5" fill={palette.shade} />

      {isJogger || isSport ? (
        <>
          <path
            d="M47 14 Q45 24 43 28 M53 14 Q55 24 57 28"
            stroke="#f8fafc"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <rect
            x={leftAnkleOuter}
            y="101"
            width={leftAnkleInner - leftAnkleOuter}
            height="6"
            rx="2"
            fill={palette.shade}
          />
          <rect
            x={rightAnkleInner}
            y="101"
            width={rightAnkleOuter - rightAnkleInner}
            height="6"
            rx="2"
            fill={palette.shade}
          />
        </>
      ) : (
        <>
          <rect x="35" y="10" width="3" height="8" rx="0.8" fill={palette.accent} />
          <rect x="48.5" y="10" width="3" height="8" rx="0.8" fill={palette.accent} />
          <rect x="62" y="10" width="3" height="8" rx="0.8" fill={palette.accent} />
          <circle cx="50" cy="14" r="1.6" fill="#e2e8f0" />
        </>
      )}

      <path
        d="M50 18 V36 Q50 40 46 40"
        stroke={isJeans ? '#fbbf24' : palette.accent}
        strokeWidth="1.3"
        fill="none"
        opacity="0.85"
      />
      <path
        d="M31 20 Q36 27 31 33"
        stroke={isJeans ? '#fbbf24' : palette.accent}
        strokeWidth="1.3"
        fill="none"
        opacity="0.8"
      />
      <path
        d="M69 20 Q64 27 69 33"
        stroke={isJeans ? '#fbbf24' : palette.accent}
        strokeWidth="1.3"
        fill="none"
        opacity="0.8"
      />

      {isCargo && (
        <>
          <rect
            x="25"
            y="47"
            width="11"
            height="17"
            rx="1.5"
            fill={palette.shade}
            stroke={palette.accent}
            strokeWidth="1.1"
          />
          <path d="M25 51 H36" stroke={palette.accent} strokeWidth="1.1" />
          <rect
            x="64"
            y="47"
            width="11"
            height="17"
            rx="1.5"
            fill={palette.shade}
            stroke={palette.accent}
            strokeWidth="1.1"
          />
          <path d="M64 51 H75" stroke={palette.accent} strokeWidth="1.1" />
        </>
      )}

      {isJeans && (
        <>
          <path
            d={`M${leftLegOuter + 2} 42 L${leftAnkleOuter + 2} 102`}
            stroke="#f59e0b"
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity="0.7"
          />
          <path
            d={`M${rightLegOuter - 2} 42 L${rightAnkleOuter - 2} 102`}
            stroke="#f59e0b"
            strokeWidth="1"
            strokeDasharray="3 2"
            opacity="0.7"
          />
        </>
      )}

      {isFormal && (
        <>
          <path d="M39 24 L39 102" stroke={palette.accent} strokeWidth="1.1" opacity="0.65" />
          <path d="M61 24 L61 102" stroke={palette.accent} strokeWidth="1.1" opacity="0.65" />
        </>
      )}

      {isSport && (
        <>
          <path
            d={`M${leftLegOuter + 1} 22 L${leftAnkleOuter + 1} 102`}
            stroke="#f97316"
            strokeWidth="2.2"
            opacity="0.9"
          />
          <path
            d={`M${rightLegOuter - 1} 22 L${rightAnkleOuter - 1} 102`}
            stroke="#f97316"
            strokeWidth="2.2"
            opacity="0.9"
          />
        </>
      )}

      {isWide && (
        <>
          <path d="M40 20 L34 102" stroke={palette.accent} strokeWidth="1" opacity="0.45" />
          <path d="M60 20 L66 102" stroke={palette.accent} strokeWidth="1" opacity="0.45" />
        </>
      )}
    </svg>
  );
}
