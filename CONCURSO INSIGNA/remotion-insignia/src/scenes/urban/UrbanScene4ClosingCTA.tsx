import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { HalftoneDots } from '../../components/Vectors';
import { UrbanHudOverlay } from '../../components/UrbanElements';
import { VideoProps } from '../../types';

export const UrbanScene4ClosingCTA: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const bassPulse = 1 + 0.028 * Math.pow(Math.max(0, Math.sin((frame / 19) * Math.PI * 2)), 3);

  // Secuencia Patrón Z
  const z1Spring = spring({ frame, fps, config: { damping: 11, mass: 0.75, stiffness: 135 } });
  const z2Spring = spring({ frame: frame - 6, fps, config: { damping: 12, mass: 0.8, stiffness: 120 } });
  const z3Spring = spring({ frame: frame - 12, fps, config: { damping: 12, mass: 0.8, stiffness: 115 } });
  const scoutSpring = spring({ frame: frame - 8, fps, config: { damping: 13, mass: 0.9, stiffness: 105 } });
  const z4Spring = spring({ frame: frame - 18, fps, config: { damping: 10, mass: 0.8, stiffness: 130 } });

  // Fade out final a negro (150 frames // 5.0s)
  const fadeOut = interpolate(frame, [135, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#070809',
        overflow: 'hidden',
        opacity: fadeOut,
      }}
    >
      {/* Fondo Split Urbano: Carbón Profundo + Verde Ácido / Cian */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isVertical
            ? 'linear-gradient(165deg, #0D0F10 0%, #141A1C 56%, #1D2B12 100%)'
            : 'linear-gradient(105deg, #0D0F10 0%, #13181B 58%, #1E2E12 100%)',
          zIndex: 1,
        }}
      />

      <HalftoneDots color="#B4F556" opacity={0.12} dotRadius={2} spacing={16} style={{ zIndex: 2 }} />

      <UrbanHudOverlay isVertical={isVertical} sceneLabel="DROP 04 // PARTICIPA YA" accentColor="#B4F556" />

      {/* RETRATO DEL SCOUT ELEVADO A LA DERECHA (SIN SOLAPAR TEXTO) */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          width: isVertical ? '64%' : '46%',
          height: isVertical ? '80%' : '94%',
          transform: `translateX(${(1 - scoutSpring) * 100}px)`,
          zIndex: 4,
          overflow: 'hidden',
        }}
      >
        <Img
          src={staticFile('camver/scout_clean_portrait.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: isVertical ? 'center 6%' : 'center 14%',
            filter: 'contrast(1.08) drop-shadow(-14px 0 28px rgba(0,0,0,0.75))',
          }}
        />
      </div>

      {/* ZONA 1 (ARRIBA IZQUIERDA - ANCLA DE ENTRADA PATRÓN Z) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 78 : 64,
          left: isVertical ? 44 : 56,
          zIndex: 12,
          transform: `scale(${z1Spring}) translateY(${(1 - z1Spring) * -30}px)`,
          opacity: z1Spring,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}
      >
        <span
          style={{
            backgroundColor: '#FF4D2A',
            color: '#FFFFFF',
            fontFamily: 'var(--font-mono)',
            fontSize: isVertical ? 22 : 16,
            fontWeight: 800,
            padding: isVertical ? '8px 20px' : '6px 16px',
            border: '3.5px solid #070809',
            boxShadow: '5px 5px 0px #070809',
            borderRadius: 8,
            letterSpacing: '0.14em',
            marginBottom: 10,
          }}
        >
          CONCURSO INSIGNIA CAMVER 2027
        </span>

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: isVertical ? 118 : 96,
            fontWeight: 900,
            color: '#FFFFFF',
            WebkitTextStroke: isVertical ? '6px #070809' : '4.5px #070809',
            textShadow: '10px 10px 0px #070809',
            letterSpacing: '-0.03em',
            lineHeight: 0.88,
            margin: 0,
          }}
        >
          ¡PARTICIPA!
        </h1>

        {isVertical && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
            <div
              style={{
                backgroundColor: '#B4F556',
                color: '#070809',
                fontFamily: 'var(--font-display)',
                fontSize: 32,
                fontWeight: 900,
                letterSpacing: '0.03em',
                padding: '8px 20px',
                border: '4px solid #070809',
                boxShadow: '6px 6px 0px #070809',
                borderRadius: 10,
              }}
            >
              GRUPO GUÍAS Y SCOUTS
            </div>
            <div
              style={{
                backgroundColor: '#16191C',
                color: '#00E5FF',
                fontFamily: 'var(--font-display)',
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: '0.02em',
                padding: '9px 22px',
                border: '4px solid #00E5FF',
                boxShadow: '6px 6px 0px #070809',
                borderRadius: 10,
              }}
            >
              SANTA ISABEL DE HUNGRÍA
            </div>
          </div>
        )}
      </div>

      {/* ZONA 2 (ARRIBA DERECHA - ANCLA SECUNDARIA: DEADLINE OFICIAL) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 78 : 64,
          right: isVertical ? 44 : 56,
          zIndex: 14,
          transform: `scale(${z2Spring * bassPulse})`,
          opacity: z2Spring,
          backgroundColor: '#B4F556',
          border: '4.5px solid #070809',
          boxShadow: '8px 8px 0px #070809',
          padding: isVertical ? '14px 24px' : '10px 20px',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}
      >
        <div
          style={{
            backgroundColor: '#070809',
            color: '#B4F556',
            fontFamily: 'var(--font-mono)',
            fontSize: isVertical ? 16 : 12,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 5,
            letterSpacing: '0.12em',
            marginBottom: 4,
          }}
        >
          CIERRE DE RECEPCIÓN
        </div>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: isVertical ? 34 : 26,
            fontWeight: 900,
            color: '#070809',
            letterSpacing: '-0.02em',
            lineHeight: 1.0,
          }}
        >
          HASTA EL 18 DIC
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: isVertical ? 15 : 12,
            fontWeight: 800,
            color: '#16191C',
            marginTop: 4,
          }}
        >
          FINAL: 19 DIC // NAVIDAD SCOUT
        </span>
      </div>

      {/* ZONA 3 (DIAGONAL CENTRAL - RELATO DE APOYO & ACCIÓN) */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? '36%' : '26%',
          left: isVertical ? 44 : 56,
          zIndex: 12,
          transform: `translateX(${(1 - z3Spring) * -65}px)`,
          opacity: z3Spring,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: isVertical ? 12 : 10,
          maxWidth: isVertical ? 540 : 500,
        }}
      >
        {!isVertical && (
          <div style={{ display: 'flex', gap: 10 }}>
            <div
              style={{
                backgroundColor: '#B4F556',
                color: '#070809',
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 900,
                padding: '6px 16px',
                border: '3.5px solid #070809',
                boxShadow: '5px 5px 0px #070809',
                borderRadius: 10,
              }}
            >
              GRUPO GUÍAS Y SCOUTS
            </div>
            <div
              style={{
                backgroundColor: '#16191C',
                color: '#00E5FF',
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 900,
                padding: '6px 16px',
                border: '3.5px solid #00E5FF',
                boxShadow: '5px 5px 0px #070809',
                borderRadius: 10,
              }}
            >
              SANTA ISABEL DE HUNGRÍA
            </div>
          </div>
        )}

        <div
          style={{
            backgroundColor: '#FFC700',
            color: '#070809',
            fontFamily: 'var(--font-display)',
            fontSize: isVertical ? 42 : 30,
            fontWeight: 900,
            letterSpacing: '0.02em',
            padding: isVertical ? '10px 24px' : '7px 18px',
            border: '4px solid #070809',
            boxShadow: '7px 7px 0px #070809',
            borderRadius: 12,
          }}
        >
          SUBE TU PROPUESTA & VOTA
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span
            style={{
              backgroundColor: '#16191C',
              color: '#FFFFFF',
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 21 : 15,
              fontWeight: 800,
              padding: isVertical ? '9px 18px' : '6px 14px',
              border: '3px solid #B4F556',
              borderRadius: 8,
              boxShadow: '5px 5px 0px #070809',
            }}
          >
            🌐 PLATAFORMA WEB OFICIAL O CON TUS DIRIGENTES
          </span>
          <span
            style={{
              backgroundColor: '#16191C',
              color: '#00E5FF',
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 21 : 15,
              fontWeight: 800,
              padding: isVertical ? '9px 18px' : '6px 14px',
              border: '3px solid #00E5FF',
              borderRadius: 8,
              boxShadow: '5px 5px 0px #070809',
            }}
          >
            📲 IG: @gruposcout_staisabeldehungria
          </span>
        </div>
      </div>

      {/* ZONA 4 (ANCLA TERMINAL ABAJO - LOGO SIH + 2027 + CTA DE CONVERSIÓN) */}
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 60 : 40,
          left: isVertical ? 44 : 56,
          zIndex: 16,
          transform: `scale(${z4Spring * bassPulse}) translateY(${(1 - z4Spring) * 35}px)`,
          opacity: z4Spring,
          display: 'flex',
          alignItems: 'center',
          gap: isVertical ? 24 : 18,
          backgroundColor: '#16191C',
          padding: isVertical ? '18px 32px' : '14px 26px',
          border: `${isVertical ? 5.5 : 4.5}px solid #B4F556`,
          boxShadow: '10px 10px 0px #070809',
          borderRadius: isVertical ? 22 : 16,
          maxWidth: isVertical ? 560 : 480,
        }}
      >
        <div
          style={{
            width: isVertical ? 116 : 88,
            height: isVertical ? 116 : 88,
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: '#FFF8E7',
            border: '4px solid #FF4D2A',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={staticFile('camver/logo_sih.png')}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: isVertical ? 96 : 74,
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: '-0.03em',
              lineHeight: 0.88,
            }}
          >
            2027
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 20 : 15,
              fontWeight: 800,
              color: '#B4F556',
              letterSpacing: '0.1em',
              marginTop: 6,
            }}
          >
            ¡DEJA TU HUELLA EN LA HISTORIA!
          </span>
        </div>
      </div>
    </div>
  );
};

