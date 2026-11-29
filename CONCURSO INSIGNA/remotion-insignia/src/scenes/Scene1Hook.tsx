import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProps } from '../types';

export const Scene1Hook: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const logoScale = spring({
    frame,
    fps,
    config: { damping: 12, mass: 0.7, stiffness: 120 },
  });

  const kickerSlide = spring({
    frame: frame - 8,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 100 },
  });

  const titleSlide = spring({
    frame: frame - 15,
    fps,
    config: { damping: 13, mass: 0.9, stiffness: 110 },
  });

  const subSlide = spring({
    frame: frame - 24,
    fps,
    config: { damping: 15, mass: 0.9, stiffness: 90 },
  });

  const exitOpacity = interpolate(frame, [135, 148], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitSlide = interpolate(frame, [135, 148], [0, -35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const beatPulse = 1 + 0.045 * Math.sin((frame / 21.4) * Math.PI * 2);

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
        opacity: exitOpacity,
        transform: `translateY(${exitSlide}px)`,
        width: '100%',
      }}
    >
      {/* Emblem Ring & Logo */}
      <div
        style={{
          width: isVertical ? 250 : 210,
          height: isVertical ? 250 : 210,
          borderRadius: '50%',
          border: '3px solid rgba(180, 245, 86, 0.45)',
          boxShadow: '0 0 60px rgba(180, 245, 86, 0.35), inset 0 0 35px rgba(180, 245, 86, 0.2)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: isVertical ? 44 : 32,
          transform: `scale(${logoScale * beatPulse})`,
          background: 'radial-gradient(circle, rgba(20,24,32,0.95) 0%, rgba(8,9,12,0.98) 100%)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: -12,
            borderRadius: '50%',
            border: '2px dashed rgba(255, 255, 255, 0.22)',
            transform: `rotate(${frame * 0.75}deg)`,
          }}
        />

        <Img
          src={staticFile('logo/LOGO_SANTA.png')}
          style={{
            width: isVertical ? 165 : 140,
            height: isVertical ? 165 : 140,
            objectFit: 'contain',
            filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.9))',
          }}
        />
      </div>

      {/* Streetwear Pill Kicker */}
      <div
        style={{
          opacity: Math.max(0, kickerSlide),
          transform: `translateY(${(1 - kickerSlide) * 20}px)`,
          fontFamily: "'Space Grotesk', monospace",
          fontSize: isVertical ? 24 : 20,
          fontWeight: 800,
          letterSpacing: '0.14em',
          color: '#B4F556',
          backgroundColor: 'rgba(180, 245, 86, 0.14)',
          border: '2px solid rgba(180, 245, 86, 0.45)',
          padding: isVertical ? '12px 32px' : '10px 24px',
          borderRadius: 40,
          marginBottom: isVertical ? 34 : 24,
          textTransform: 'uppercase',
          boxShadow: '0 6px 25px rgba(0,0,0,0.5)',
        }}
      >
        CAMPAMENTO DE VERANO 2027
      </div>

      {/* Main Kinetic Title - Ultra Legible on Mobile */}
      <div
        style={{
          opacity: Math.max(0, titleSlide),
          transform: `translateY(${(1 - titleSlide) * 35}px) scale(${0.92 + titleSlide * 0.08})`,
          fontFamily: "'Syne', sans-serif",
          fontSize: isVertical ? 92 : 82,
          fontWeight: 900,
          lineHeight: 1.06,
          letterSpacing: '-0.03em',
          color: '#FFFFFF',
          maxWidth: isVertical ? 1000 : 1500,
          marginBottom: isVertical ? 32 : 24,
        }}
      >
        <span
          style={{
            color: '#B4F556',
            fontStyle: 'italic',
            textShadow: '0 0 45px rgba(180, 245, 86, 0.55)',
          }}
        >
          Diseña
        </span>{' '}
        la insignia <br />
        de campamento
      </div>

      {/* Subtitle - Large and Clear */}
      <div
        style={{
          opacity: Math.max(0, subSlide),
          transform: `translateY(${(1 - subSlide) * 20}px)`,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontSize: isVertical ? 34 : 28,
          fontWeight: 600,
          lineHeight: 1.35,
          color: '#E0E3EC',
          maxWidth: isVertical ? 960 : 1100,
          textShadow: '0 2px 12px rgba(0,0,0,0.8)',
        }}
      >
        Sé parte de la historia scout. Tu diseño bordado en el pecho de toda la comunidad.
      </div>
    </div>
  );
};
