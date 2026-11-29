import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CampfireSvg, ComicArrowSvg, HalftoneDots } from '../components/Vectors';
import { VideoProps } from '../types';

export const Scene1Intro: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  // Resorte elástico para CAMVER (Overshoot)
  const camverSpring = spring({
    frame,
    fps,
    config: { damping: 11, mass: 0.8, stiffness: 120 },
  });

  // Resorte elástico para 2027
  const yearSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 9, mass: 0.7, stiffness: 130 },
  });

  // Resorte elástico para el Logo Oficial Santa Isabel de Hungría
  const logoSpring = spring({
    frame: frame - 14,
    fps,
    config: { damping: 10, mass: 0.8, stiffness: 120 },
  });

  // Flechas dinámicas convergentes
  const arrow1Spring = spring({ frame: frame - 4, fps, config: { damping: 12 } });
  const arrow2Spring = spring({ frame: frame - 10, fps, config: { damping: 12 } });
  const arrow3Spring = spring({ frame: frame - 16, fps, config: { damping: 12 } });

  // Animación de fogatas
  const campfireSpring = spring({ frame: frame - 12, fps, config: { damping: 10 } });

  // Transición de salida hacia Escena 2 (a los 150 frames // 5 segundos)
  const exitOpacity = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitScale = interpolate(frame, [136, 150], [1, 1.06], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Latido rítmico sutil
  const beat = 1 + 0.025 * Math.sin((frame / 12) * Math.PI * 2);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#EAE3D2',
        overflow: 'hidden',
        opacity: exitOpacity,
        transform: `scale(${exitScale})`,
      }}
    >
      {/* Retícula de papel milimetrado técnico */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(22, 24, 22, 0.08) 2px, transparent 2px), linear-gradient(to bottom, rgba(22, 24, 22, 0.08) 2px, transparent 2px)',
          backgroundSize: isVertical ? '48px 48px' : '40px 40px',
        }}
      />

      {/* Trama de medios tonos (Halftone) */}
      <HalftoneDots opacity={0.15} dotRadius={2.5} spacing={16} />

      {/* Flechas dinámicas convergentes de impacto (Storyboard 00:01) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '14%' : '10%',
          left: isVertical ? '6%' : '14%',
          transform: `scale(${arrow1Spring}) translate(${(1 - arrow1Spring) * -70}px, ${(1 - arrow1Spring) * -70}px)`,
        }}
      >
        <ComicArrowSvg size={isVertical ? 110 : 85} rotation={42} color="#D96B27" />
      </div>

      <div
        style={{
          position: 'absolute',
          top: isVertical ? '13%' : '8%',
          right: isVertical ? '10%' : '18%',
          transform: `scale(${arrow2Spring}) translate(${(1 - arrow2Spring) * 70}px, ${(1 - arrow2Spring) * -70}px)`,
        }}
      >
        <ComicArrowSvg size={isVertical ? 100 : 75} rotation={135} color="#F2A93B" />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? '18%' : '12%',
          right: isVertical ? '8%' : '15%',
          transform: `scale(${arrow3Spring}) translate(${(1 - arrow3Spring) * 70}px, ${(1 - arrow3Spring) * 70}px)`,
        }}
      >
        <ComicArrowSvg size={isVertical ? 120 : 90} rotation={220} color="#D96B27" />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? '22%' : '14%',
          left: isVertical ? '8%' : '16%',
          transform: `scale(${arrow1Spring}) translate(${(1 - arrow1Spring) * -70}px, ${(1 - arrow1Spring) * 70}px)`,
        }}
      >
        <ComicArrowSvg size={isVertical ? 95 : 70} rotation={315} color="#FFFFFF" />
      </div>

      {/* Fogatas de campamento estilizadas */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '22%' : '15%',
          right: isVertical ? '18%' : '24%',
          transform: `scale(${campfireSpring * beat})`,
        }}
      >
        <CampfireSvg size={isVertical ? 100 : 80} />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? '20%' : '14%',
          left: isVertical ? '6%' : '12%',
          transform: `scale(${campfireSpring * beat}) rotate(-8deg)`,
        }}
      >
        <CampfireSvg size={isVertical ? 105 : 80} />
      </div>

      {/* BANNER SUPERIOR OFICIAL: GRUPO SCOUT */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 80 : 36,
          left: '50%',
          transform: `translateX(-50%) translateY(${(1 - camverSpring) * -25}px)`,
          opacity: Math.max(0, camverSpring),
          backgroundColor: '#161816',
          color: '#F4CEB3',
          fontFamily: "'Space Grotesk', monospace",
          fontSize: isVertical ? 24 : 17,
          fontWeight: 800,
          letterSpacing: '0.14em',
          padding: isVertical ? '12px 34px' : '8px 22px',
          border: '4px solid #F2A93B',
          boxShadow: '8px 8px 0px #161816',
          borderRadius: 12,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          zIndex: 10,
        }}
      >
        GRUPO GUÍAS Y SCOUTS SANTA ISABEL DE HUNGRÍA
      </div>

      {/* Píldora tipo Sticker: CAMPAMENTO DE VERANO */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '18%' : '14%',
          left: '50%',
          transform: `translateX(-50%) translateY(${(1 - camverSpring) * -20}px)`,
          opacity: Math.max(0, camverSpring),
          backgroundColor: '#A8131A',
          color: '#FFFFFF',
          fontFamily: "'Space Grotesk', monospace",
          fontSize: isVertical ? 30 : 20,
          fontWeight: 900,
          letterSpacing: '0.16em',
          padding: isVertical ? '12px 36px' : '8px 24px',
          border: '4.5px solid #161816',
          boxShadow: '7px 7px 0px #161816',
          borderRadius: 12,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          zIndex: 10,
        }}
      >
        CAMPAMENTO DE VERANO
      </div>

      {/* CENTRO: CAMVER 2027 IMPACTO TIPOGRÁFICO */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '39%' : '38%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 15,
          width: '100%',
        }}
      >
        {/* Titular "CAMVER" con sombra dura editorial y alto contraste */}
        <div
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 210 : 160,
            fontWeight: 900,
            color: '#FFFFFF',
            WebkitTextStroke: isVertical ? '8px #161816' : '6px #161816',
            letterSpacing: '-0.03em',
            lineHeight: 0.88,
            textShadow: isVertical ? '12px 12px 0px #161816' : '9px 9px 0px #161816',
            transform: `scale(${camverSpring * beat}) rotate(-2.5deg)`,
            opacity: Math.max(0, camverSpring),
          }}
        >
          CAMVER
        </div>

        {/* Año "2027" Oro Cálido con Rebote Elástico y Legibilidad Extrema */}
        <div
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 190 : 145,
            fontWeight: 900,
            color: '#F2A93B',
            WebkitTextStroke: isVertical ? '8px #161816' : '6px #161816',
            letterSpacing: '-0.02em',
            lineHeight: 0.92,
            textShadow: isVertical ? '12px 12px 0px #161816' : '9px 9px 0px #161816',
            transform: `scale(${yearSpring * beat}) rotate(2deg) translateY(${(1 - yearSpring) * 40}px)`,
            opacity: Math.max(0, yearSpring),
            marginTop: isVertical ? -8 : -6,
          }}
        >
          2027
        </div>
      </div>

      {/* LOGO OFICIAL SANTA ISABEL DE HUNGRÍA (OCUPANDO UN BUEN ESPACIO BAJO CAMVER 2027) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '66%' : '67%',
          left: '50%',
          transform: `translate(-50%, -50%) scale(${logoSpring * beat}) translateY(${(1 - logoSpring) * 60}px)`,
          opacity: Math.max(0, logoSpring),
          zIndex: 14,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: isVertical ? 340 : 190,
            height: isVertical ? 340 : 190,
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            border: `${isVertical ? 6 : 4}px solid #161816`,
            boxShadow: `${isVertical ? 12 : 8}px ${isVertical ? 12 : 8}px 0px #161816`,
            padding: isVertical ? 14 : 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Img
            src={staticFile('logo/LOGO_SANTA.png')}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        </div>
      </div>

      {/* BANNER INFERIOR OFICIAL: FECHAS Y CONVOCATORIA (LLENA EL ESPACIO INFERIOR) */}
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 80 : 36,
          left: '50%',
          transform: `translateX(-50%) translateY(${(1 - yearSpring) * 25}px)`,
          opacity: Math.max(0, yearSpring),
          backgroundColor: '#1E3B28',
          color: '#FFFFFF',
          fontFamily: "'Space Grotesk', monospace",
          fontSize: isVertical ? 24 : 17,
          fontWeight: 800,
          letterSpacing: '0.12em',
          padding: isVertical ? '14px 34px' : '9px 24px',
          border: '4px solid #161816',
          boxShadow: '8px 8px 0px #161816',
          borderRadius: 12,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          zIndex: 10,
        }}
      >
        30 ENERO — 06 FEBRERO 2027 // ¡VIVE LA AVENTURA!
      </div>
    </div>
  );
};
