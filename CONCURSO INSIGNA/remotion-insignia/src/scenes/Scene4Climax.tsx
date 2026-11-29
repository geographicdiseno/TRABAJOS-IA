import React from 'react';
import { Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProps } from '../types';

export const Scene4Climax: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 13, mass: 0.8, stiffness: 120 },
  });

  const subSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 100 },
  });

  const ctaSpring = spring({
    frame: frame - 16,
    fps,
    config: { damping: 11, mass: 0.7, stiffness: 130 },
  });

  const footSpring = spring({
    frame: frame - 24,
    fps,
    config: { damping: 15, mass: 0.9, stiffness: 90 },
  });

  const ctaPulse = 1 + 0.035 * Math.sin((frame / 16) * Math.PI * 2);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: isVertical ? '0 36px' : '0 100px',
        textAlign: 'center',
        width: '100%',
      }}
    >
      {/* Kicker */}
      <div
        style={{
          opacity: Math.max(0, titleSpring),
          transform: `translateY(${(1 - titleSpring) * 15}px)`,
          fontFamily: "'Space Grotesk', monospace",
          fontSize: isVertical ? 24 : 20,
          fontWeight: 800,
          letterSpacing: '0.14em',
          color: '#B4F556',
          backgroundColor: 'rgba(180, 245, 86, 0.14)',
          border: '2px solid rgba(180, 245, 86, 0.45)',
          padding: isVertical ? '10px 28px' : '8px 22px',
          borderRadius: 30,
          marginBottom: isVertical ? 28 : 20,
          textTransform: 'uppercase',
        }}
      >
        CONVOCATORIA OFICIAL // VERANO 2027
      </div>

      {/* Main Title */}
      <div
        style={{
          opacity: Math.max(0, titleSpring),
          transform: `translateY(${(1 - titleSpring) * 30}px) scale(${0.92 + titleSpring * 0.08})`,
          fontFamily: "'Syne', sans-serif",
          fontSize: isVertical ? 92 : 82,
          fontWeight: 900,
          lineHeight: 1.08,
          letterSpacing: '-0.03em',
          color: '#FFFFFF',
          maxWidth: isVertical ? 980 : 1400,
          marginBottom: isVertical ? 28 : 22,
        }}
      >
        Haz que las{' '}
        <span
          style={{
            color: '#B4F556',
            fontStyle: 'italic',
            textShadow: '0 0 50px rgba(180, 245, 86, 0.6)',
          }}
        >
          cosas sucedan
        </span>
      </div>

      {/* Subtitle */}
      <div
        style={{
          opacity: Math.max(0, subSpring),
          transform: `translateY(${(1 - subSpring) * 20}px)`,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontSize: isVertical ? 34 : 28,
          fontWeight: 600,
          lineHeight: 1.35,
          color: '#E0E3EC',
          maxWidth: isVertical ? 940 : 1100,
          marginBottom: isVertical ? 56 : 42,
          textShadow: '0 2px 12px rgba(0,0,0,0.8)',
        }}
      >
        ¿Tienes tu propuesta lista? Sube tu diseño hoy y sé parte de la insignia oficial del verano 2027.
      </div>

      {/* High-Impact CTA Button - Unmissable on Mobile */}
      <div
        style={{
          opacity: Math.max(0, ctaSpring),
          transform: `scale(${ctaSpring * ctaPulse})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 20,
          backgroundColor: '#B4F556',
          color: '#08090C',
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: isVertical ? 34 : 28,
          fontWeight: 900,
          letterSpacing: '0.04em',
          padding: isVertical ? '26px 48px' : '22px 48px',
          borderRadius: 20,
          boxShadow: '0 0 65px rgba(180, 245, 86, 0.55), 0 20px 45px rgba(0,0,0,0.7)',
          cursor: 'pointer',
          marginBottom: isVertical ? 48 : 34,
          width: isVertical ? '94%' : 'auto',
          maxWidth: 960,
        }}
      >
        <span>SUBE TU DISEÑO AHORA</span>
        <span style={{ fontSize: isVertical ? 40 : 34, transform: 'translateY(-2px)' }}>↗</span>
      </div>

      {/* Footer Signature */}
      <div
        style={{
          opacity: Math.max(0, footSpring),
          transform: `translateY(${(1 - footSpring) * 15}px)`,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <Img
          src={staticFile('logo/LOGO_SANTA.png')}
          style={{ width: isVertical ? 52 : 40, height: isVertical ? 52 : 40, objectFit: 'contain' }}
        />
        <span
          style={{
            fontFamily: "'Space Grotesk', monospace",
            fontSize: isVertical ? 22 : 17,
            fontWeight: 800,
            letterSpacing: '0.1em',
            color: '#9FA4B2',
          }}
        >
          GRUPO GUÍAS Y SCOUTS SANTA ISABEL DE HUNGRÍA
        </span>
      </div>
    </div>
  );
};
