import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VideoProps } from '../types';

export const Scene2Categories: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const headerSpring = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 110 },
  });

  const card1Spring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 12, mass: 0.7, stiffness: 110 },
  });

  const card2Spring = spring({
    frame: frame - 16,
    fps,
    config: { damping: 12, mass: 0.7, stiffness: 110 },
  });

  const card3Spring = spring({
    frame: frame - 24,
    fps,
    config: { damping: 12, mass: 0.7, stiffness: 110 },
  });

  const exitOpacity = interpolate(frame, [135, 148], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitSlide = interpolate(frame, [135, 148], [0, -30], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const categories = [
    {
      tag: 'TRADICIONAL',
      title: 'Innato',
      desc: 'Lápiz, tinta o pintura tradicional con foto nítida.',
      img: 'categorias/cat_innato.jpg',
      springVal: card1Spring,
      accent: '#B4F556',
    },
    {
      tag: 'VECTORIAL',
      title: 'Digital',
      desc: 'Ilustración digital en tableta o software de diseño.',
      img: 'categorias/cat_digital.jpg',
      springVal: card2Spring,
      accent: '#56E6F5',
    },
    {
      tag: 'SINTÉTICA',
      title: 'Asistida IA',
      desc: 'Prompting creativo y conceptualización asistida.',
      img: 'categorias/cat_ia.jpg',
      springVal: card3Spring,
      accent: '#F5A956',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: isVertical ? '0 36px' : '0 80px',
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
          marginBottom: isVertical ? 44 : 36,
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
          ELIGE TU TÉCNICA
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
          Tres Categorías Oficiales
        </div>
      </div>

      {/* Cards Grid - Maximizing vertical/horizontal canvas */}
      <div
        style={{
          width: '100%',
          maxWidth: isVertical ? 1000 : 1600,
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          gap: isVertical ? 28 : 32,
          justifyContent: 'center',
          alignItems: 'stretch',
        }}
      >
        {categories.map((cat, idx) => {
          const s = cat.springVal;
          const cardScale = 0.9 + s * 0.1;
          const cardOpacity = Math.max(0, s);
          const cardY = (1 - s) * 35;

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                opacity: cardOpacity,
                transform: `translateY(${cardY}px) scale(${cardScale})`,
                backgroundColor: '#12151E',
                border: '2px solid rgba(255, 255, 255, 0.15)',
                borderRadius: 24,
                overflow: 'hidden',
                boxShadow: '0 16px 45px rgba(0,0,0,0.6)',
                display: 'flex',
                flexDirection: isVertical ? 'row' : 'column',
                height: isVertical ? 300 : 430,
              }}
            >
              {/* Thumbnail */}
              <div
                style={{
                  width: isVertical ? 280 : '100%',
                  height: isVertical ? '100%' : 240,
                  position: 'relative',
                  overflow: 'hidden',
                  backgroundColor: '#0A0C10',
                  flexShrink: 0,
                }}
              >
                <Img
                  src={staticFile(cat.img)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'contrast(1.1) brightness(0.95)',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: isVertical
                      ? 'linear-gradient(to right, transparent 55%, #12151E 100%)'
                      : 'linear-gradient(to bottom, transparent 50%, #12151E 100%)',
                  }}
                />
              </div>

              {/* Body */}
              <div
                style={{
                  padding: isVertical ? '28px 36px' : '26px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  flex: 1,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 10,
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Space Grotesk', monospace",
                      fontSize: isVertical ? 18 : 15,
                      fontWeight: 800,
                      color: cat.accent,
                      background: 'rgba(255,255,255,0.08)',
                      padding: isVertical ? '6px 14px' : '4px 10px',
                      borderRadius: 6,
                      border: `1.5px solid ${cat.accent}66`,
                      letterSpacing: '0.08em',
                    }}
                  >
                    {cat.tag}
                  </span>
                </div>

                <div
                  style={{
                    fontFamily: "'Syne', sans-serif",
                    fontSize: isVertical ? 48 : 38,
                    fontWeight: 900,
                    color: '#FFFFFF',
                    marginBottom: 10,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {cat.title}
                </div>

                <div
                  style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: isVertical ? 26 : 21,
                    fontWeight: 600,
                    color: '#D8DBE5',
                    lineHeight: 1.35,
                  }}
                >
                  {cat.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
