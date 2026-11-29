import React, { useState } from 'react';
import { Img, staticFile } from 'remotion';
import { COLORS } from '../config/projectConfig';

export type AssetFallbackType =
  | 'bus-top'
  | 'bus-front'
  | 'bus-side'
  | 'bus-34-front'
  | 'bus-34-rear'
  | 'bus-rear'
  | 'logo-scout';

export interface SmartAssetProps {
  src: string;
  fallbackType: AssetFallbackType;
  flipX?: boolean;
  scale?: number;
  offsetX?: number;
  offsetY?: number;
  alt?: string;
  width?: number | string;
  height?: number | string;
  style?: React.CSSProperties;
}

const FallbackAssetSvg: React.FC<{ type: AssetFallbackType }> = ({ type }) => {
  if (type === 'logo-scout') {
    return (
      <svg viewBox="0 0 240 240" style={{ width: '100%', height: '100%' }}>
        <circle
          cx={120}
          cy={120}
          r={104}
          fill={COLORS.black}
          stroke={COLORS.scoutAccent}
          strokeWidth={8}
        />
        <circle
          cx={120}
          cy={120}
          r={84}
          fill="none"
          stroke={COLORS.heroYellow}
          strokeWidth={4}
          strokeDasharray="10 8"
        />
        <path
          d="M120 42 C106 72, 102 98, 114 118 C92 104, 68 106, 62 126 C82 128, 100 134, 110 144 L94 174 L120 162 L146 174 L130 144 C140 134, 158 128, 178 126 C172 106, 148 104, 126 118 C138 98, 134 72, 120 42 Z"
          fill={COLORS.heroYellow}
        />
      </svg>
    );
  }

  if (type === 'bus-top') {
    return (
      <svg viewBox="0 0 900 260" style={{ width: '100%', height: '100%' }}>
        <rect
          x={30}
          y={40}
          width={840}
          height={180}
          rx={36}
          fill="#F5F5F5"
          stroke={COLORS.black}
          strokeWidth={10}
        />
        <rect x={320} y={70} width={220} height={120} rx={22} fill="#D8D8D8" stroke={COLORS.black} strokeWidth={6} />
        <circle cx={365} cy={130} r={22} fill="#222222" />
        <circle cx={415} cy={130} r={22} fill="#222222" />
        <circle cx={465} cy={130} r={22} fill="#222222" />
        <path d="M55 48 L120 48 L95 212 L55 212 Z" fill="#1A1A1A" />
        <rect x={42} y={18} width={38} height={20} rx={6} fill={COLORS.heroYellow} stroke={COLORS.black} strokeWidth={4} />
        <rect x={42} y={222} width={38} height={20} rx={6} fill={COLORS.heroYellow} stroke={COLORS.black} strokeWidth={4} />
      </svg>
    );
  }

  if (type === 'bus-side') {
    return (
      <svg viewBox="0 0 960 320" style={{ width: '100%', height: '100%' }}>
        <rect x={40} y={40} width={880} height={210} rx={28} fill="#F5F5F5" stroke={COLORS.black} strokeWidth={10} />
        <rect x={70} y={65} width={780} height={80} rx={12} fill="#1E1E1E" />
        <path d="M740 58 C820 58, 875 88, 905 130 L850 130 C820 96, 780 82, 740 82 Z" fill={COLORS.heroYellow} />
        <circle cx={210} cy={250} r={38} fill="#181818" stroke="#555" strokeWidth={8} />
        <circle cx={310} cy={250} r={38} fill="#181818" stroke="#555" strokeWidth={8} />
        <circle cx={750} cy={250} r={38} fill="#181818" stroke="#555" strokeWidth={8} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 640 360" style={{ width: '100%', height: '100%' }}>
      <path d="M70 80 L250 55 L580 95 L580 250 L250 290 L70 265 Z" fill="#F5F5F5" stroke={COLORS.black} strokeWidth={10} />
      <polygon points="82,92 238,72 238,195 82,195" fill="#1C1C1C" />
      <polygon points="256,82 560,110 560,165 256,165" fill="#262626" />
      <path d="M225 75 L310 75 L270 112 L225 102 Z" fill={COLORS.heroYellow} />
      <circle cx={295} cy={275} r={32} fill="#151515" />
      <circle cx={495} cy={252} r={26} fill="#151515" />
    </svg>
  );
};

export const SmartAsset: React.FC<SmartAssetProps> = ({
  src,
  fallbackType,
  flipX = false,
  scale = 1,
  offsetX = 0,
  offsetY = 0,
  alt = '',
  width = '100%',
  height = 'auto',
  style,
}) => {
  const [hasError, setHasError] = useState(false);

  const transformParts = [
    `translate(${offsetX}px, ${offsetY}px)`,
    `scale(${flipX ? -scale : scale}, ${scale})`,
  ];

  const mergedStyle: React.CSSProperties = {
    width,
    height,
    display: 'block',
    objectFit: 'contain',
    transform: transformParts.join(' '),
    transformOrigin: 'center center',
    ...style,
  };

  if (hasError) {
    return (
      <div style={mergedStyle}>
        <FallbackAssetSvg type={fallbackType} />
      </div>
    );
  }

  return (
    <Img
      src={staticFile(src)}
      alt={alt}
      onError={() => setHasError(true)}
      style={mergedStyle}
    />
  );
};
