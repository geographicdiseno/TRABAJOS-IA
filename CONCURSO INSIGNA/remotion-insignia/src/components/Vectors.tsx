import React from 'react';

// Estilo de sombra tipo cómic / imprenta editorial
const INK = '#161816';

export const CampfireSvg: React.FC<{ size?: number; style?: React.CSSProperties }> = ({
  size = 64,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ filter: `drop-shadow(4px 4px 0px ${INK})`, ...style }}
  >
    {/* Leños cruzados con contorno grueso */}
    <rect
      x="16"
      y="74"
      width="68"
      height="14"
      rx="7"
      transform="rotate(-15 50 81)"
      fill="#6B3A1C"
      stroke={INK}
      strokeWidth="4"
    />
    <rect
      x="16"
      y="74"
      width="68"
      height="14"
      rx="7"
      transform="rotate(15 50 81)"
      fill="#8B4A22"
      stroke={INK}
      strokeWidth="4"
    />
    {/* Llama exterior roja/naranja */}
    <path
      d="M50 12C50 12 68 34 68 56C68 70 59.9 80 50 80C40.1 80 32 70 32 56C32 38 42 26 50 12Z"
      fill="#D96B27"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {/* Llama intermedia dorada */}
    <path
      d="M50 28C50 28 62 44 62 60C62 70 56 76 50 76C44 76 38 70 38 60C38 48 45 38 50 28Z"
      fill="#F2A93B"
      stroke={INK}
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    {/* Núcleo amarillo brillante */}
    <path
      d="M50 44C50 44 56 54 56 64C56 69 53 72 50 72C47 72 44 69 44 64C44 56 48 50 50 44Z"
      fill="#FFF385"
    />
  </svg>
);

export const ComicArrowSvg: React.FC<{
  size?: number;
  rotation?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 60, rotation = 0, color = '#D96B27', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{
      transform: `rotate(${rotation}deg)`,
      filter: `drop-shadow(4px 4px 0px ${INK})`,
      ...style,
    }}
  >
    <path
      d="M20 40H52V22L86 50L52 78V60H20V40Z"
      fill={color}
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

export const ScoutStarSvg: React.FC<{
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 36, color = '#F2A93B', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ filter: `drop-shadow(3px 3px 0px ${INK})`, ...style }}
  >
    <path
      d="M50 0L60 38L98 50L60 62L50 100L40 62L2 50L40 38L50 0Z"
      fill={color}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
  </svg>
);

export const PineTreeSvg: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ width = 80, height = 120, color = '#1E3B28', style }) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 100 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ filter: `drop-shadow(4px 4px 0px ${INK})`, ...style }}
  >
    {/* Tronco */}
    <rect x="42" y="120" width="16" height="28" fill="#4A2612" stroke={INK} strokeWidth="3.5" />
    {/* Capa inferior */}
    <path
      d="M10 120L50 78L90 120H10Z"
      fill={color}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {/* Capa media */}
    <path
      d="M20 88L50 50L80 88H20Z"
      fill={color}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {/* Capa superior */}
    <path
      d="M28 58L50 18L72 58H28Z"
      fill={color}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
  </svg>
);

export const ViewfinderCorners: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ size = 32, color = '#A8131A', strokeWidth = 3.5 }) => (
  <>
    {/* Top-Left */}
    <svg
      style={{ position: 'absolute', top: 20, left: 20, pointerEvents: 'none' }}
      width={size}
      height={size}
      viewBox="0 0 40 40"
    >
      <path
        d="M2 38V4C2 2.9 2.9 2 4 2H38"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
    {/* Top-Right */}
    <svg
      style={{ position: 'absolute', top: 20, right: 20, pointerEvents: 'none' }}
      width={size}
      height={size}
      viewBox="0 0 40 40"
    >
      <path
        d="M38 38V4C38 2.9 37.1 2 36 2H2"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
    {/* Bottom-Left */}
    <svg
      style={{ position: 'absolute', bottom: 20, left: 20, pointerEvents: 'none' }}
      width={size}
      height={size}
      viewBox="0 0 40 40"
    >
      <path
        d="M2 2V36C2 37.1 2.9 38 4 38H38"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
    {/* Bottom-Right */}
    <svg
      style={{ position: 'absolute', bottom: 20, right: 20, pointerEvents: 'none' }}
      width={size}
      height={size}
      viewBox="0 0 40 40"
    >
      <path
        d="M38 2V36C38 37.1 37.1 38 36 38H2"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  </>
);

export const HalftoneDots: React.FC<{
  color?: string;
  dotRadius?: number;
  spacing?: number;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({
  color = '#161816',
  dotRadius = 2,
  spacing = 16,
  opacity = 0.12,
  style,
}) => (
  <svg
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      opacity,
      ...style,
    }}
  >
    <defs>
      <pattern
        id="halftone-pattern"
        width={spacing}
        height={spacing}
        patternUnits="userSpaceOnUse"
      >
        <circle cx={spacing / 2} cy={spacing / 2} r={dotRadius} fill={color} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#halftone-pattern)" />
  </svg>
);
