import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CamverPatch } from '../components/CamverPatch';
import { CampfireSvg, HalftoneDots, PineTreeSvg, ScoutStarSvg } from '../components/Vectors';
import { VideoProps } from '../types';

export const Scene3Badge: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  // Resorte con rotación y zoom elástico para la Insignia (Storyboard 00:03)
  const badgeSpring = spring({
    frame,
    fps,
    config: { damping: 11, mass: 0.8, stiffness: 125 },
  });

  const badgeRotation = interpolate(badgeSpring, [0, 1], [-18, 0]);

  // Rotación continua de los rayos de sol cómic
  const sunburstRotate = frame * 0.7;

  // Explosión radial de estrellas scout
  const star1 = spring({ frame: frame - 6, fps, config: { damping: 9, stiffness: 140 } });
  const star2 = spring({ frame: frame - 12, fps, config: { damping: 9, stiffness: 140 } });
  const star3 = spring({ frame: frame - 18, fps, config: { damping: 9, stiffness: 140 } });
  const star4 = spring({ frame: frame - 24, fps, config: { damping: 9, stiffness: 140 } });

  // Píldora de fecha
  const pillSpring = spring({ frame: frame - 14, fps, config: { damping: 12 } });

  // Salida hacia Escena 4 (a los 150 frames // 5 segundos)
  const exitOpacity = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#1E3B28',
        overflow: 'hidden',
        opacity: exitOpacity,
      }}
    >
      {/* FONDO: RAYOS CÓMICOS GIRATORIOS (SUNBURST / SPEED LINES) */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '280%',
          height: '280%',
          transform: `translate(-50%, -50%) rotate(${sunburstRotate}deg)`,
          background:
            'repeating-conic-gradient(from 0deg, #EAE3D2 0deg 15deg, #7A9A76 15deg 30deg)',
          zIndex: 1,
        }}
      />

      {/* Trama de medios tonos retro */}
      <HalftoneDots opacity={0.16} dotRadius={2.5} spacing={16} style={{ zIndex: 2 }} />

      {/* SILUETAS DE BOSQUE DE PINOS A LOS COSTADOS */}
      <div
        style={{
          position: 'absolute',
          bottom: -10,
          left: isVertical ? -30 : 60,
          zIndex: 3,
          display: 'flex',
          gap: 12,
        }}
      >
        <PineTreeSvg width={isVertical ? 130 : 140} height={isVertical ? 200 : 210} color="#1E3B28" />
        <PineTreeSvg width={isVertical ? 95 : 110} height={isVertical ? 150 : 165} color="#161816" />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: -10,
          right: isVertical ? -30 : 60,
          zIndex: 3,
          display: 'flex',
          gap: 12,
        }}
      >
        <PineTreeSvg width={isVertical ? 100 : 120} height={isVertical ? 160 : 180} color="#161816" />
        <PineTreeSvg width={isVertical ? 140 : 150} height={isVertical ? 210 : 220} color="#1E3B28" />
      </div>

      {/* FOGATA SCOUT EN LA ESQUINA INFERIOR */}
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 45 : 30,
          left: isVertical ? 40 : 80,
          zIndex: 8,
        }}
      >
        <CampfireSvg size={isVertical ? 110 : 85} />
      </div>

      {/* EXPLOSIÓN RADIAL DE ESTRELLAS SCOUT */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '18%' : '16%',
          left: isVertical ? '14%' : '24%',
          transform: `scale(${star1}) translate(${(1 - star1) * -90}px, ${(1 - star1) * -90}px)`,
          zIndex: 12,
        }}
      >
        <ScoutStarSvg size={isVertical ? 70 : 55} color="#F2A93B" />
      </div>

      <div
        style={{
          position: 'absolute',
          top: isVertical ? '15%' : '14%',
          right: isVertical ? '14%' : '24%',
          transform: `scale(${star2}) translate(${(1 - star2) * 90}px, ${(1 - star2) * -90}px)`,
          zIndex: 12,
        }}
      >
        <ScoutStarSvg size={isVertical ? 80 : 60} color="#D96B27" />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? '24%' : '20%',
          right: isVertical ? '12%' : '22%',
          transform: `scale(${star3}) translate(${(1 - star3) * 90}px, ${(1 - star3) * 90}px)`,
          zIndex: 12,
        }}
      >
        <ScoutStarSvg size={isVertical ? 65 : 50} color="#FFFFFF" />
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? '28%' : '22%',
          left: isVertical ? '10%' : '20%',
          transform: `scale(${star4}) translate(${(1 - star4) * -90}px, ${(1 - star4) * 90}px)`,
          zIndex: 12,
        }}
      >
        <ScoutStarSvg size={isVertical ? 68 : 52} color="#F2A93B" />
      </div>

      {/* BANNER SUPERIOR OFICIAL: CONCURSO DE DISEÑO (MÁXIMA LEGIBILIDAD Y TAMAÑO) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 65 : 28,
          left: '50%',
          transform: `translateX(-50%) scale(${badgeSpring})`,
          opacity: Math.max(0, badgeSpring),
          zIndex: 15,
          background: 'linear-gradient(135deg, #FFC107 0%, #FF9800 100%)',
          color: '#141714',
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: isVertical ? 38 : 28,
          fontWeight: 900,
          letterSpacing: '0.12em',
          padding: isVertical ? '20px 54px' : '13px 40px',
          border: `${isVertical ? 6 : 4.5}px solid #141714`,
          boxShadow: `${isVertical ? 10 : 7}px ${isVertical ? 10 : 7}px 0px #141714`,
          borderRadius: isVertical ? 20 : 14,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        CONCURSO OFICIAL // DISEÑO DE INSIGNIA
      </div>

      {/* CENTRO: LA INSIGNIA VECTORIAL LIMPIA (IMAGEN 2) SIN ESCUDO ARTIFICIAL NI ETIQUETAS */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '52%' : '51%',
          left: '50%',
          transform: `translate(-50%, -50%) scale(${badgeSpring}) rotate(${badgeRotation}deg)`,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Componente del parche vectorial oficial limpio ampliado */}
        <CamverPatch size={isVertical ? 680 : 430} />

        {/* Píldora inferior ampliada de Alta Legibilidad y Color Vivo */}
        <div
          style={{
            marginTop: isVertical ? 26 : 16,
            transform: `scale(${pillSpring})`,
            opacity: Math.max(0, pillSpring),
            background: 'linear-gradient(135deg, #D93829 0%, #B71C1C 100%)',
            color: '#FFFFFF',
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: isVertical ? 42 : 28,
            fontWeight: 900,
            letterSpacing: '0.1em',
            padding: isVertical ? '20px 58px' : '14px 42px',
            border: `${isVertical ? 6 : 4.5}px solid #141714`,
            boxShadow: `${isVertical ? 10 : 7}px ${isVertical ? 10 : 7}px 0px #141714`,
            borderRadius: isVertical ? 20 : 14,
            whiteSpace: 'nowrap',
          }}
        >
          INSIGNIA OFICIAL // CAMVER 2027
        </div>
      </div>
    </div>
  );
};
