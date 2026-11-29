import React from 'react';
import { useCurrentFrame } from 'remotion';

export const UrbanHudOverlay: React.FC<{
  isVertical: boolean;
  sceneLabel: string;
  accentColor?: string;
}> = ({ isVertical, sceneLabel, accentColor = '#B4F556' }) => {
  const frame = useCurrentFrame();

  // Simulación determinista de espectro de frecuencias Hip-Hop (94 BPM -> ~19 frames por pulso)
  const bars = Array.from({ length: isVertical ? 18 : 24 }, (_, idx) => {
    const wave1 = Math.sin(frame * 0.33 + idx * 0.65);
    const wave2 = Math.cos(frame * 0.19 - idx * 0.4);
    const kickHit = Math.pow(Math.max(0, Math.sin((frame / 19) * Math.PI * 2)), 4);
    const heightPct = Math.min(
      100,
      Math.max(15, 28 + (wave1 * 0.5 + 0.5) * 42 + (wave2 * 0.5 + 0.5) * 18 + kickHit * 32)
    );
    return heightPct;
  });

  const sec = Math.floor(frame / 30)
    .toString()
    .padStart(2, '0');
  const frm = (frame % 30).toString().padStart(2, '0');

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      {/* Marco perimetral técnico sutil */}
      <div
        style={{
          position: 'absolute',
          inset: isVertical ? 22 : 20,
          border: '1.5px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 18,
        }}
      />

      {/* Esquinas de visor urbano */}
      {[
        { top: isVertical ? 18 : 16, left: isVertical ? 18 : 16, borderTop: `4px solid ${accentColor}`, borderLeft: `4px solid ${accentColor}` },
        { top: isVertical ? 18 : 16, right: isVertical ? 18 : 16, borderTop: `4px solid ${accentColor}`, borderRight: `4px solid ${accentColor}` },
        { bottom: isVertical ? 18 : 16, left: isVertical ? 18 : 16, borderBottom: `4px solid ${accentColor}`, borderLeft: `4px solid ${accentColor}` },
        { bottom: isVertical ? 18 : 16, right: isVertical ? 18 : 16, borderBottom: `4px solid ${accentColor}`, borderRight: `4px solid ${accentColor}` },
      ].map((pos, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: 28,
            height: 28,
            ...pos,
          }}
        />
      ))}

      {/* Barra superior de telemetría Streetwear */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 34 : 28,
          left: isVertical ? 42 : 44,
          right: isVertical ? 42 : 44,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: 'var(--font-mono)',
          fontSize: isVertical ? 15 : 13,
          fontWeight: 800,
          color: 'rgba(247, 248, 249, 0.72)',
          letterSpacing: '0.12em',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: frame % 20 < 12 ? '#FF4D2A' : '#441810',
              boxShadow: frame % 20 < 12 ? '0 0 10px #FF4D2A' : 'none',
            }}
          />
          <span>REC // CAMVER.2027</span>
          <span
            style={{
              backgroundColor: 'rgba(180, 245, 86, 0.14)',
              color: accentColor,
              padding: '2px 8px',
              borderRadius: 4,
              border: `1px solid ${accentColor}`,
            }}
          >
            {sceneLabel}
          </span>
        </div>

        {/* Equalizador Hip-Hop Reactivo + Timecode */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 3,
              height: isVertical ? 22 : 18,
            }}
          >
            {bars.map((h, i) => (
              <div
                key={i}
                style={{
                  width: 3,
                  height: `${h}%`,
                  backgroundColor: i % 3 === 0 ? accentColor : i % 3 === 1 ? '#00E5FF' : '#FFFFFF',
                  borderRadius: 2,
                }}
              />
            ))}
          </div>
          <span>00:{sec}:{frm}</span>
        </div>
      </div>
    </div>
  );
};

export const UrbanTickerTape: React.FC<{
  text?: string;
  bgColor?: string;
  textColor?: string;
  rotate?: number;
  top?: string | number;
  bottom?: string | number;
  speed?: number;
  zIndex?: number;
}> = ({
  text = '★ CONCURSO OFICIAL DE INSIGNIA // CAMVER 2027 // DEJA TU HUELLA // GRUPO SANTA ISABEL DE HUNGRÍA ',
  bgColor = '#B4F556',
  textColor = '#070809',
  rotate = -2.5,
  top,
  bottom,
  speed = 3.2,
  zIndex = 5,
}) => {
  const frame = useCurrentFrame();
  const offset = (frame * speed) % 900;

  return (
    <div
      style={{
        position: 'absolute',
        left: '-15%',
        width: '130%',
        top,
        bottom,
        transform: `rotate(${rotate}deg)`,
        backgroundColor: bgColor,
        borderTop: '4px solid #070809',
        borderBottom: '4px solid #070809',
        boxShadow: '0 8px 0px #070809',
        padding: '8px 0',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        zIndex,
      }}
    >
      <div
        style={{
          display: 'inline-block',
          transform: `translateX(-${offset}px)`,
          fontFamily: 'var(--font-mono)',
          fontSize: 20,
          fontWeight: 800,
          color: textColor,
          letterSpacing: '0.14em',
        }}
      >
        {text.repeat(6)}
      </div>
    </div>
  );
};

export const GraffitiCrownSvg: React.FC<{
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 64, color = '#FFC700', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    style={{ filter: 'drop-shadow(5px 5px 0px #070809)', ...style }}
  >
    <path
      d="M12 76L8 28L34 52L50 18L66 52L92 28L88 76H12Z"
      fill={color}
      stroke="#070809"
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <rect
      x="12"
      y="80"
      width="76"
      height="10"
      rx="3"
      fill="#B4F556"
      stroke="#070809"
      strokeWidth="5"
    />
    <circle cx="8" cy="22" r="6" fill="#FF4D2A" stroke="#070809" strokeWidth="4" />
    <circle cx="50" cy="12" r="7" fill="#00E5FF" stroke="#070809" strokeWidth="4" />
    <circle cx="92" cy="22" r="6" fill="#FF4D2A" stroke="#070809" strokeWidth="4" />
  </svg>
);

export const StreetBurstSvg: React.FC<{
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ size = 56, color = '#B4F556', style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    style={{ filter: 'drop-shadow(4px 4px 0px #070809)', ...style }}
  >
    <path
      d="M50 4L61 34L92 22L72 48L96 70L64 68L56 96L42 68L10 76L32 50L12 24L42 34L50 4Z"
      fill={color}
      stroke="#070809"
      strokeWidth="5"
      strokeLinejoin="round"
    />
  </svg>
);

