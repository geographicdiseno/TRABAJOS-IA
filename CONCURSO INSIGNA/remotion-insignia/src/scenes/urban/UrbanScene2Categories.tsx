import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { HalftoneDots } from '../../components/Vectors';
import { UrbanHudOverlay } from '../../components/UrbanElements';
import { VideoProps } from '../../types';

const CATEGORIES = [
  {
    code: 'CAT // 01',
    title: 'TALENTO INNATO',
    subtitle: 'TÉCNICA A MANO ALZADA',
    desc: 'Lápices, plumones, témpera o acuarela sobre papel. ¡Puro pulso y arte real!',
    prize: '$30.000 CLP',
    color: '#FFC700',
    iconImg: 'categorias/cat_innato.jpg',
    sampleImg: 'categorias/innato_02.jpg',
  },
  {
    code: 'CAT // 02',
    title: 'TALENTO DIGITAL',
    subtitle: 'SOFTWARE & DISEÑO GRÁFICO',
    desc: 'Illustrator, Photoshop, Procreate, Canva o Inkscape. Precisión vectorial.',
    prize: '$20.000 CLP',
    color: '#00E5FF',
    iconImg: 'categorias/cat_digital.jpg',
    sampleImg: 'categorias/digital_02.jpg',
  },
  {
    code: 'CAT // 03',
    title: 'TALENTO IA',
    subtitle: 'CO-CREACIÓN CON IA',
    desc: 'Propuestas generadas y refinadas con herramientas de IA adaptadas al campamento.',
    prize: '$10.000 CLP',
    color: '#B4F556',
    iconImg: 'categorias/cat_ia.jpg',
    sampleImg: 'categorias/ia_02.jpg',
  },
];

export const UrbanScene2Categories: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const headerSpring = spring({ frame, fps, config: { damping: 12, mass: 0.75, stiffness: 135 } });
  const footerSpring = spring({ frame: frame - 28, fps, config: { damping: 12, mass: 0.8, stiffness: 120 } });

  // Salida sincronizada a los 150 frames (5.0s)
  const exitOpacity = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#0D0F10',
        overflow: 'hidden',
        opacity: exitOpacity,
      }}
    >
      {/* Fondo diagonal urbano */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(135deg, #0D0F10 0%, #151A20 52%, #101612 100%)',
        }}
      />
      <HalftoneDots color="#00E5FF" opacity={0.1} dotRadius={2} spacing={18} />

      <UrbanHudOverlay isVertical={isVertical} sceneLabel="DROP 02 // 3 CATEGORÍAS" accentColor="#00E5FF" />

      {/* CONTENEDOR CENTRAL */}
      <div
        style={{
          position: 'absolute',
          inset: isVertical ? '82px 48px 54px 48px' : '68px 64px 44px 64px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          zIndex: 12,
        }}
      >
        {/* CABECERA DE SECCIÓN */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            alignItems: isVertical ? 'flex-start' : 'flex-end',
            justifyContent: 'space-between',
            gap: 12,
            transform: `translateY(${(1 - headerSpring) * -35}px)`,
            opacity: headerSpring,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-block',
                backgroundColor: '#00E5FF',
                color: '#070809',
                fontFamily: 'var(--font-mono)',
                fontSize: isVertical ? 20 : 15,
                fontWeight: 800,
                padding: '5px 16px',
                borderRadius: 6,
                border: '3px solid #070809',
                boxShadow: '4px 4px 0px #070809',
                letterSpacing: '0.14em',
                marginBottom: 10,
              }}
            >
              3 MODALIDADES OFICIALES
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: isVertical ? 82 : 64,
                fontWeight: 900,
                color: '#FFFFFF',
                letterSpacing: '-0.03em',
                lineHeight: 0.94,
                WebkitTextStroke: '3px #070809',
                textShadow: '7px 7px 0px #070809',
                margin: 0,
              }}
            >
              ELIGE TU <span style={{ color: '#B4F556' }}>ARMA CREATIVA</span>
            </h2>
          </div>

          <div
            style={{
              backgroundColor: '#16191C',
              border: '3px solid #B4F556',
              boxShadow: '5px 5px 0px #070809',
              borderRadius: 10,
              padding: isVertical ? '10px 20px' : '8px 18px',
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 20 : 15,
              fontWeight: 800,
              color: '#B4F556',
            }}
          >
            🗳️ 1 VOTO POR CATEGORÍA EN LA WEB
          </div>
        </div>

        {/* GRILLA BENTO DE LAS 3 CATEGORÍAS */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            gap: isVertical ? 24 : 26,
            flex: '1 1 auto',
            alignItems: 'stretch',
            justifyContent: 'center',
            margin: isVertical ? '22px 0' : '24px 0',
          }}
        >
          {CATEGORIES.map((cat, idx) => {
            const cardSpring = spring({
              frame: frame - (8 + idx * 8),
              fps,
              config: { damping: 11, mass: 0.8, stiffness: 130 },
            });

            return (
              <div
                key={cat.code}
                style={{
                  flex: 1,
                  backgroundColor: '#16191C',
                  border: `4.5px solid ${cat.color}`,
                  boxShadow: '10px 10px 0px #070809',
                  borderRadius: 22,
                  padding: isVertical ? '22px 28px' : '24px 24px',
                  display: 'flex',
                  flexDirection: isVertical ? 'row' : 'column',
                  alignItems: isVertical ? 'center' : 'flex-start',
                  justifyContent: 'space-between',
                  gap: isVertical ? 26 : 18,
                  transform: `scale(${cardSpring}) translateY(${(1 - cardSpring) * 40}px)`,
                  opacity: cardSpring,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Imagen circular de categoría + miniatura de ejemplo */}
                <div
                  style={{
                    position: 'relative',
                    width: isVertical ? 200 : '100%',
                    height: isVertical ? 200 : 210,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: isVertical ? 185 : 180,
                      height: isVertical ? 185 : 180,
                      borderRadius: '50%',
                      border: `4px solid ${cat.color}`,
                      boxShadow: '6px 6px 0px #070809',
                      overflow: 'hidden',
                      backgroundColor: '#070809',
                    }}
                  >
                    <Img
                      src={staticFile(cat.iconImg)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>

                  {/* Mini parche de referencia en esquina */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: isVertical ? 0 : 12,
                      width: isVertical ? 82 : 76,
                      height: isVertical ? 82 : 76,
                      borderRadius: '50%',
                      border: '3px solid #FFFFFF',
                      boxShadow: '4px 4px 0px #070809',
                      overflow: 'hidden',
                      backgroundColor: '#070809',
                    }}
                  >
                    <Img
                      src={staticFile(cat.sampleImg)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                </div>

                {/* Contenido Textual de la Categoría */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: cat.color,
                        color: '#070809',
                        fontFamily: 'var(--font-mono)',
                        fontSize: isVertical ? 18 : 14,
                        fontWeight: 800,
                        padding: '4px 12px',
                        borderRadius: 6,
                        border: '2.5px solid #070809',
                        letterSpacing: '0.1em',
                      }}
                    >
                      {cat.code}
                    </span>
                    <span
                      style={{
                        backgroundColor: '#070809',
                        color: cat.color,
                        fontFamily: 'var(--font-mono)',
                        fontSize: isVertical ? 20 : 15,
                        fontWeight: 800,
                        padding: '4px 12px',
                        borderRadius: 6,
                        border: `2px solid ${cat.color}`,
                      }}
                    >
                      🏆 {cat.prize}
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: isVertical ? 48 : 36,
                      fontWeight: 900,
                      color: '#FFFFFF',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.0,
                      marginBottom: 6,
                    }}
                  >
                    {cat.title}
                  </h3>

                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: isVertical ? 21 : 15,
                      fontWeight: 800,
                      color: cat.color,
                      letterSpacing: '0.06em',
                      marginBottom: 10,
                    }}
                  >
                    {cat.subtitle}
                  </div>

                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: isVertical ? 24 : 18,
                      fontWeight: 700,
                      color: '#D5DBE1',
                      lineHeight: 1.32,
                      margin: 0,
                    }}
                  >
                    {cat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* BARRA INFERIOR DE RAMAS PARTICIPANTES */}
        <div
          style={{
            backgroundColor: '#B4F556',
            border: '4px solid #070809',
            boxShadow: '8px 8px 0px #070809',
            borderRadius: 14,
            padding: isVertical ? '16px 24px' : '12px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(${(1 - footerSpring) * 30}px)`,
            opacity: footerSpring,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 22 : 18,
              fontWeight: 800,
              color: '#070809',
              letterSpacing: '0.06em',
              textAlign: 'center',
            }}
          >
            🔥 PARTICIPAN TODAS LAS UNIDADES: GOLONDRINAS · MANADA · COMPAÑÍA · TROPA · AVANZADA · CLAN
          </span>
        </div>
      </div>
    </div>
  );
};

