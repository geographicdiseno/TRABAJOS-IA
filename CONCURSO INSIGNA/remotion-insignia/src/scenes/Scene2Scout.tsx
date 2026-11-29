import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { ComicArrowSvg, HalftoneDots, ViewfinderCorners } from '../components/Vectors';
import { VideoProps } from '../types';

export const Scene2Scout: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  // Despliegue con desfase de las capas de papel
  const paperSlide = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 110 },
  });

  const ochreSlide = spring({
    frame: frame - 4,
    fps,
    config: { damping: 13, mass: 0.8, stiffness: 105 },
  });

  const scoutSlide = spring({
    frame: frame - 8,
    fps,
    config: { damping: 12, mass: 0.9, stiffness: 95 },
  });


  const arrowSpring = spring({
    frame: frame - 18,
    fps,
    config: { damping: 11, mass: 0.7, stiffness: 130 },
  });

  // Banner de ubicación del campamento
  const locationSpring = spring({
    frame: frame - 22,
    fps,
    config: { damping: 12, mass: 0.8, stiffness: 115 },
  });

  // Scroll vertical cinético del texto "CAMVER" (150 frames)
  const verticalScroll = interpolate(frame, [0, 150], [0, 140], {
    extrapolateRight: 'clamp',
  });

  // Salida hacia Escena 3 (a los 150 frames // 5 segundos)
  const exitOpacity = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#161816',
        overflow: 'hidden',
        opacity: exitOpacity,
      }}
    >
      {/* CAPA 1: FOTOGRAFÍA VERTICAL LIMPIA DEL EXPLORADOR (IMAGEN 3 SUBIDA POR EL USUARIO) */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: isVertical ? '75%' : '60%',
          height: '100%',
          overflow: 'hidden',
          transform: `translateX(${(1 - scoutSlide) * 140}px)`,
          zIndex: 1,
        }}
      >
        <Img
          src={staticFile('camver/scout_clean_portrait.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: isVertical ? 'center 16%' : 'center 20%',
            transform: `scale(${1 + frame * 0.0008})`,
            scale: 1.078,
            translate: '74.9px 0px'
          }}
        />

      </div>

      {/* CAPA 2 (INTERMEDIA): FRANJA DE CORTE DE PAPEL RASGADO OCRE */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#D96B27',
          clipPath: isVertical
            ? 'polygon(0 0, 46% 0, 32% 100%, 0 100%)'
            : 'polygon(0 0, 50% 0, 38% 100%, 0 100%)',
          transform: `translateX(${(1 - ochreSlide) * -120}px)`,
          zIndex: 2,
          boxShadow: '10px 0 30px rgba(0,0,0,0.6)',
        }}
      />

      {/* CAPA 3 (IZQUIERDA): CORTE DE PAPEL CREMA CON MEDIOS TONOS */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#EAE3D2',
          clipPath: isVertical
            ? 'polygon(0 0, 40% 0, 26% 100%, 0 100%)'
            : 'polygon(0 0, 44% 0, 32% 100%, 0 100%)',
          transform: `translateX(${(1 - paperSlide) * -140}px)`,
          zIndex: 3,
          borderRight: '6px solid #161816',
        }}
      >
        <HalftoneDots opacity={0.16} dotRadius={2.2} spacing={15} />

        {/* Texto en scroll vertical "CAMVER" con tipografía editorial */}
        <div
          style={{
            position: 'absolute',
            left: isVertical ? 32 : 55,
            top: '50%',
            transform: `translateY(calc(-50% - ${verticalScroll}px))`,
            display: 'flex',
            flexDirection: 'column',
            gap: isVertical ? 16 : 12,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 104 : 96,
            fontWeight: 900,
            lineHeight: 0.88,
            letterSpacing: '-0.02em',
          }}
        >
          <span style={{ color: '#7A9A76', WebkitTextStroke: '4px #161816', textShadow: '6px 6px 0px #161816' }}>C</span>
          <span style={{ color: '#FFFFFF', WebkitTextStroke: '4px #161816', textShadow: '6px 6px 0px #161816' }}>A</span>
          <span style={{ color: '#D96B27', WebkitTextStroke: '4px #161816', textShadow: '6px 6px 0px #161816' }}>M</span>
          <span style={{ color: '#7A9A76', WebkitTextStroke: '4px #161816', textShadow: '6px 6px 0px #161816' }}>V</span>
          <span style={{ color: '#FFFFFF', WebkitTextStroke: '4px #161816', textShadow: '6px 6px 0px #161816' }}>E</span>
          <span style={{ color: '#7A9A76', WebkitTextStroke: '4px #161816', textShadow: '6px 6px 0px #161816' }}>R</span>
        </div>
      </div>

      {/* BANNER SUPERIOR DE ESCENA: EL EXPLORADOR */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 90 : 45,
          left: isVertical ? 50 : 60,
          zIndex: 15,
          backgroundColor: '#161816',
          color: '#FFFFFF',
          fontFamily: "'Space Grotesk', monospace",
          fontSize: isVertical ? 24 : 18,
          fontWeight: 800,
          letterSpacing: '0.14em',
          padding: isVertical ? '12px 28px' : '8px 20px',
          border: '4px solid #EAE3D2',
          boxShadow: '6px 6px 0px #161816',
          borderRadius: 10,
          textTransform: 'uppercase',
        }}
      >
        ¡SE ACERCA! // CAMVER 2027
      </div>

      {/* BANNER OFICIAL DE UBICACIÓN DEL CAMVER (MÁS GRANDE, LEGIBLE Y COLORIDO) */}
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 65 : 40,
          left: '50%',
          transform: `translateX(-50%) translateY(${(1 - locationSpring) * 40}px)`,
          opacity: Math.max(0, locationSpring),
          zIndex: 15,
          width: isVertical ? '92%' : 'auto',
          maxWidth: isVertical ? 1000 : 1300,
          background: 'linear-gradient(135deg, #FFC107 0%, #FF9800 100%)',
          border: `${isVertical ? 6 : 5}px solid #141714`,
          boxShadow: `${isVertical ? 10 : 8}px ${isVertical ? 10 : 8}px 0px #141714`,
          borderRadius: isVertical ? 22 : 18,
          padding: isVertical ? '22px 28px' : '14px 32px',
          display: 'flex',
          alignItems: 'center',
          gap: isVertical ? 22 : 18,
        }}
      >
        <div
          style={{
            width: isVertical ? 72 : 54,
            height: isVertical ? 72 : 54,
            borderRadius: '50%',
            backgroundColor: '#D93829',
            border: '3px solid #141714',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: isVertical ? 38 : 28,
            flexShrink: 0,
            boxShadow: '3px 3px 0px #141714',
          }}
        >
          📍
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#141714',
                color: '#FFE082',
                fontFamily: "'Space Grotesk', monospace",
                fontSize: isVertical ? 20 : 14,
                fontWeight: 900,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                padding: isVertical ? '4px 14px' : '3px 10px',
                borderRadius: 6,
              }}
            >
              LUGAR OFICIAL // CAMVER 2027
            </span>
          </div>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: isVertical ? 46 : 34,
              fontWeight: 900,
              color: '#141714',
              letterSpacing: '-0.02em',
              lineHeight: 1.08,
            }}
          >
            Camping Don Memo
          </span>
          <span
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: isVertical ? 28 : 22,
              fontWeight: 800,
              color: '#3E2723',
              letterSpacing: '-0.01em',
              lineHeight: 1.15,
            }}
          >
            San Fabián de Alico – Región del Maule
          </span>
        </div>
      </div>

      {/* Corchetes esquineros de visor de cámara (Viewfinder UI) */}
      <ViewfinderCorners size={isVertical ? 50 : 52} color="#D96B27" strokeWidth={4.5} />

      {/* Flecha blanca superior apuntando diagonal */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '7%' : '6%',
          left: isVertical ? '30%' : '36%',
          zIndex: 8,
          transform: `scale(${arrowSpring})`,
        }}
      >
        <ComicArrowSvg size={isVertical ? 75 : 55} rotation={-45} color="#FFFFFF" />
      </div>
    </div>
  );
};
