import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { HalftoneDots } from '../../components/Vectors';
import { GraffitiCrownSvg, StreetBurstSvg, UrbanHudOverlay, UrbanTickerTape } from '../../components/UrbanElements';
import { VideoProps } from '../../types';

export const UrbanScene1Drop: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  // Pulso de bajo Hip-Hop (94 BPM -> ~19 frames por golpe)
  const bassPulse = 1 + 0.032 * Math.pow(Math.max(0, Math.sin((frame / 19) * Math.PI * 2)), 3);

  // Resortes escalonados de entrada
  const badgeSpring = spring({ frame, fps, config: { damping: 11, mass: 0.75, stiffness: 135 } });
  const title1Spring = spring({ frame: frame - 5, fps, config: { damping: 10, mass: 0.8, stiffness: 140 } });
  const title2Spring = spring({ frame: frame - 11, fps, config: { damping: 9, mass: 0.75, stiffness: 145 } });
  const patchSpring = spring({ frame: frame - 16, fps, config: { damping: 11, mass: 0.85, stiffness: 125 } });
  const calloutSpring = spring({ frame: frame - 24, fps, config: { damping: 12, mass: 0.8, stiffness: 120 } });

  // Transición de salida a los 150 frames (5.0s)
  const exitOpacity = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitScale = interpolate(frame, [136, 150], [1, 1.06], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: 'var(--urban-bg)',
        overflow: 'hidden',
        opacity: exitOpacity,
        transform: `scale(${exitScale})`,
      }}
    >
      {/* Fondo de rejilla arquitectónica urbana + resplandor ácido */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 42%, rgba(180, 245, 86, 0.22) 0%, rgba(0, 229, 255, 0.08) 38%, rgba(13, 15, 16, 0.98) 76%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: isVertical ? '54px 54px' : '46px 46px',
        }}
      />

      <HalftoneDots color="#B4F556" opacity={0.1} dotRadius={2} spacing={18} />

      <UrbanHudOverlay isVertical={isVertical} sceneLabel="DROP 01 // CONVOCATORIA" accentColor="#B4F556" />

      {/* Cinta urbana diagonal superior/inferior */}
      <UrbanTickerTape
        text="★ CONCURSO DE INSIGNIA CAMVER 2027 // DEMUESTRA TU FLOW CREATIVO // INNATO · DIGITAL · IA // "
        bgColor="#B4F556"
        textColor="#070809"
        rotate={-2.2}
        bottom={isVertical ? 125 : 46}
        speed={4.2}
        zIndex={18}
      />

      {/* CONTENEDOR PRINCIPAL ADAPTATIVO (9:16 vs 16:9) */}
      <div
        style={{
          position: 'absolute',
          inset: isVertical ? '88px 48px 195px 48px' : '74px 72px 110px 72px',
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: isVertical ? 24 : 48,
          zIndex: 12,
        }}
      >
        {/* BLOQUE IZQUIERDO / SUPERIOR: IDENTIDAD + TITULARES KINETIC */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: isVertical ? 'center' : 'flex-start',
            textAlign: isVertical ? 'center' : 'left',
            flex: isVertical ? '0 0 auto' : '1 1 56%',
          }}
        >
          {/* Sticker Institucional con Escudo Oficial SIH */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 16,
              backgroundColor: '#16191C',
              border: '3.5px solid #B4F556',
              boxShadow: '7px 7px 0px #070809',
              borderRadius: 999,
              padding: isVertical ? '10px 26px 10px 12px' : '8px 22px 8px 10px',
              marginBottom: isVertical ? 22 : 18,
              transform: `scale(${badgeSpring}) translateY(${(1 - badgeSpring) * -30}px)`,
            }}
          >
            <div
              style={{
                width: isVertical ? 64 : 52,
                height: isVertical ? 64 : 52,
                borderRadius: '50%',
                backgroundColor: '#FFF8E7',
                border: '3px solid #FF4D2A',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Img
                src={staticFile('camver/logo_sih.png')}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: isVertical ? 15 : 13,
                  fontWeight: 800,
                  color: '#B4F556',
                  letterSpacing: '0.14em',
                }}
              >
                GRUPO GUÍAS Y SCOUTS
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: isVertical ? 25 : 20,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  letterSpacing: '-0.01em',
                }}
              >
                SANTA ISABEL DE HUNGRÍA
              </span>
            </div>
          </div>

          {/* Etiqueta Street Drop */}
          <div
            style={{
              backgroundColor: '#FF4D2A',
              color: '#FFFFFF',
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 22 : 17,
              fontWeight: 800,
              padding: isVertical ? '8px 22px' : '6px 18px',
              borderRadius: 8,
              border: '3.5px solid #070809',
              boxShadow: '5px 5px 0px #070809',
              letterSpacing: '0.14em',
              marginBottom: isVertical ? 18 : 14,
              transform: `scale(${title1Spring}) rotate(-1.5deg)`,
            }}
          >
            ⚡ CONCURSO OFICIAL DE DISEÑO
          </div>

          {/* Titular Principal Brutalista */}
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: isVertical ? 114 : 92,
              fontWeight: 900,
              lineHeight: 0.9,
              letterSpacing: '-0.04em',
              color: '#FFFFFF',
              WebkitTextStroke: '4px #070809',
              textShadow: '10px 10px 0px #070809',
              margin: 0,
              transform: `scale(${title1Spring * bassPulse})`,
            }}
          >
            DISEÑA LA
            <br />
            <span style={{ color: '#00E5FF' }}>INSIGNIA</span>
          </h1>

          {/* Slab Verde Ácido CAMVER 2027 */}
          <div
            style={{
              marginTop: isVertical ? 18 : 16,
              backgroundColor: '#B4F556',
              color: '#070809',
              fontFamily: 'var(--font-display)',
              fontSize: isVertical ? 78 : 64,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 0.95,
              padding: isVertical ? '14px 36px' : '10px 28px',
              borderRadius: 16,
              border: '5px solid #070809',
              boxShadow: '10px 10px 0px #070809',
              transform: `scale(${title2Spring}) rotate(1.2deg)`,
            }}
          >
            CAMVER 2027
          </div>

          {/* Subtítulo Joven Urbano */}
          <div
            style={{
              marginTop: isVertical ? 22 : 20,
              backgroundColor: '#1E2328',
              border: '3px solid rgba(255,255,255,0.22)',
              boxShadow: '6px 6px 0px #070809',
              borderRadius: 12,
              padding: isVertical ? '14px 26px' : '12px 22px',
              transform: `translateY(${(1 - calloutSpring) * 25}px)`,
              opacity: calloutSpring,
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: isVertical ? 23 : 18,
                fontWeight: 800,
                color: '#F7F8F9',
                letterSpacing: '0.04em',
              }}
            >
              🎨 DEJA TU HUELLA · TU ARTE SERÁ EL EMBLEMA DEL CAMPAMENTO
            </span>
          </div>
        </div>

        {/* BLOQUE DERECHO / INFERIOR: TARJETA HOLOGRÁFICA DE LA INSIGNIA + CORONA */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: isVertical ? '1 1 auto' : '0 0 42%',
            transform: `scale(${patchSpring * bassPulse}) rotate(${interpolate(patchSpring, [0, 1], [-10, 2])}deg)`,
          }}
        >
          {/* Resplandor neón trasero */}
          <div
            style={{
              position: 'absolute',
              width: isVertical ? 480 : 390,
              height: isVertical ? 480 : 390,
              borderRadius: '50%',
              background:
                'radial-gradient(circle, rgba(180,245,86,0.38) 0%, rgba(0,229,255,0.18) 50%, transparent 72%)',
              filter: 'blur(12px)',
            }}
          />

          {/* Marco Streetwear del Parche */}
          <div
            style={{
              position: 'relative',
              backgroundColor: '#16191C',
              border: '5px solid #B4F556',
              boxShadow: '14px 14px 0px #070809',
              borderRadius: 28,
              padding: isVertical ? '26px 34px' : '22px 28px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {/* Corona Graffiti en esquina superior */}
            <GraffitiCrownSvg
              size={isVertical ? 86 : 70}
              style={{
                position: 'absolute',
                top: isVertical ? -48 : -40,
                right: isVertical ? -32 : -26,
                transform: 'rotate(14deg)',
              }}
            />

            <StreetBurstSvg
              size={isVertical ? 72 : 58}
              color="#00E5FF"
              style={{
                position: 'absolute',
                bottom: isVertical ? -28 : -22,
                left: isVertical ? -28 : -22,
              }}
            />

            <Img
              src={staticFile('camver/insignia_vector_clean.png')}
              style={{
                width: isVertical ? 340 : 285,
                height: isVertical ? 460 : 385,
                objectFit: 'contain',
                filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.65))',
              }}
            />

            {/* Etiqueta inferior del showcase */}
            <div
              style={{
                marginTop: 10,
                backgroundColor: '#070809',
                border: '2.5px solid #00E5FF',
                borderRadius: 8,
                padding: '6px 18px',
                fontFamily: 'var(--font-mono)',
                fontSize: isVertical ? 19 : 15,
                fontWeight: 800,
                color: '#00E5FF',
                letterSpacing: '0.1em',
              }}
            >
              ¿SERÁ LA TUYA LA PRÓXIMA?
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

