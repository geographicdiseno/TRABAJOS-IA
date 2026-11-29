import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProps } from '../types';

export const Scene3Rules: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 110 },
  });

  const dateSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 12, mass: 0.7, stiffness: 120 },
  });

  const rules = [
    {
      num: '01',
      label: 'GAMA CROMÁTICA',
      text: 'Máximo 5 colores para un bordado nítido.',
      delay: 15,
    },
    {
      num: '02',
      label: 'ESTRUCTURA Y FORMA',
      text: 'Forma libre: circular, escudo, silueta o geométrica.',
      delay: 23,
    },
    {
      num: '03',
      label: 'ELECCIÓN COMUNITARIA',
      text: 'Votación 100% democrática de toda la comunidad scout.',
      delay: 31,
    },
  ];

  const exitOpacity = interpolate(frame, [135, 148], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitSlide = interpolate(frame, [135, 148], [0, -30], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
        opacity: exitOpacity,
        transform: `translateY(${exitSlide}px)`,
        width: '100%',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: isVertical ? 48 : 36,
          opacity: Math.max(0, headerSpring),
          transform: `translateY(${(1 - headerSpring) * 20}px)`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: "'Space Grotesk', monospace",
            fontSize: isVertical ? 24 : 20,
            fontWeight: 800,
            letterSpacing: '0.14em',
            color: '#B4F556',
            backgroundColor: 'rgba(180, 245, 86, 0.14)',
            border: '2px solid rgba(180, 245, 86, 0.45)',
            padding: isVertical ? '10px 28px' : '8px 22px',
            borderRadius: 30,
            marginBottom: 16,
            textTransform: 'uppercase',
          }}
        >
          BASES Y CALENDARIO
        </div>
        <div
          style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: isVertical ? 76 : 64,
            fontWeight: 900,
            color: '#FFFFFF',
            letterSpacing: '-0.02em',
          }}
        >
          Requisitos de Producción
        </div>
      </div>

      {/* Main Container: Date Capsule + Rules Grid */}
      <div
        style={{
          width: '100%',
          maxWidth: isVertical ? 1000 : 1500,
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          gap: isVertical ? 32 : 44,
          alignItems: 'center',
        }}
      >
        {/* Mega Date Capsule */}
        <div
          style={{
            opacity: Math.max(0, dateSpring),
            transform: `scale(${0.88 + dateSpring * 0.12})`,
            backgroundColor: '#12151E',
            border: '3px solid rgba(180, 245, 86, 0.5)',
            borderRadius: 28,
            padding: isVertical ? '38px 48px' : '44px 56px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 60px rgba(180, 245, 86, 0.25), 0 25px 50px rgba(0,0,0,0.7)',
            flexShrink: 0,
            width: isVertical ? '100%' : 420,
          }}
        >
          <div
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: isVertical ? 112 : 92,
              fontWeight: 900,
              color: '#B4F556',
              lineHeight: 1,
              letterSpacing: '-0.03em',
              textShadow: '0 0 45px rgba(180, 245, 86, 0.6)',
              marginBottom: 12,
            }}
          >
            18 DIC
          </div>
          <div
            style={{
              fontFamily: "'Space Grotesk', monospace",
              fontSize: isVertical ? 24 : 18,
              fontWeight: 800,
              letterSpacing: '0.18em',
              color: '#FFFFFF',
              background: 'rgba(255, 255, 255, 0.1)',
              padding: isVertical ? '8px 24px' : '6px 18px',
              borderRadius: 8,
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            PLAZO MÁXIMO
          </div>
        </div>

        {/* Rules List - Big and readable on any screen */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: isVertical ? 22 : 18,
            flex: 1,
            width: '100%',
          }}
        >
          {rules.map((rule, idx) => {
            const ruleSpring = spring({
              frame: frame - rule.delay,
              fps,
              config: { damping: 13, mass: 0.8, stiffness: 110 },
            });

            return (
              <div
                key={idx}
                style={{
                  opacity: Math.max(0, ruleSpring),
                  transform: `translateX(${(1 - ruleSpring) * 35}px)`,
                  backgroundColor: '#12151E',
                  border: '2px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 20,
                  padding: isVertical ? '26px 32px' : '24px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: isVertical ? 26 : 22,
                  boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                }}
              >
                <div
                  style={{
                    fontFamily: "'Space Grotesk', monospace",
                    fontSize: isVertical ? 28 : 24,
                    fontWeight: 900,
                    color: '#B4F556',
                    background: 'rgba(180, 245, 86, 0.14)',
                    width: isVertical ? 64 : 52,
                    height: isVertical ? 64 : 52,
                    borderRadius: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    border: '2px solid rgba(180, 245, 86, 0.35)',
                  }}
                >
                  {rule.num}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span
                    style={{
                      fontFamily: "'Space Grotesk', monospace",
                      fontSize: isVertical ? 17 : 14,
                      fontWeight: 800,
                      color: '#B4F556',
                      letterSpacing: '0.1em',
                    }}
                  >
                    {rule.label}
                  </span>
                  <span
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: isVertical ? 28 : 22,
                      fontWeight: 700,
                      color: '#FFFFFF',
                      lineHeight: 1.3,
                    }}
                  >
                    {rule.text}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
