import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { HalftoneDots } from '../../components/Vectors';
import { GraffitiCrownSvg, UrbanHudOverlay } from '../../components/UrbanElements';
import { VideoProps } from '../../types';

const SWATCHES = ['#B4F556', '#00E5FF', '#FF4D2A', '#FFC700', '#F7F8F9'];

const SPECS = [
  {
    tag: 'REGLA // 01',
    title: 'MÁXIMO 5 COLORES SÓLIDOS',
    detail: 'Sin degradados difusos para un bordado textil e impresión ultra nítida.',
    accent: '#B4F556',
    showSwatches: true,
  },
  {
    tag: 'REGLA // 02',
    title: 'SILUETA LIBRE · TAMAÑO 8 CM',
    detail: 'Circular, escudo, rombo o silueta libre con borde perimetral definido.',
    accent: '#00E5FF',
    showSwatches: false,
  },
  {
    tag: 'REGLA // 03',
    title: 'SELLO CAMVER 2027 + SIH',
    detail: 'Incluye "CAMVER 2027", "Santa Isabel de Hungría" y espíritu de campamento.',
    accent: '#FFC700',
    showSwatches: false,
  },
];

export const UrbanScene3RulesPrizes: React.FC<VideoProps> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isVertical = layout === 'vertical';

  const bassPulse = 1 + 0.025 * Math.pow(Math.max(0, Math.sin((frame / 19) * Math.PI * 2)), 3);

  const headerSpring = spring({ frame, fps, config: { damping: 12, mass: 0.75, stiffness: 135 } });
  const vaultSpring = spring({ frame: frame - 18, fps, config: { damping: 10, mass: 0.85, stiffness: 130 } });

  // Transición de salida a los 150 frames (5.0s)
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
      {/* Fondo de alto contraste */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 80% 30%, rgba(255, 199, 0, 0.18) 0%, rgba(180, 245, 86, 0.1) 40%, #0D0F10 80%)',
        }}
      />
      <HalftoneDots color="#FFC700" opacity={0.1} dotRadius={2} spacing={18} />

      <UrbanHudOverlay isVertical={isVertical} sceneLabel="DROP 03 // REGLAS & BOTÍN" accentColor="#FFC700" />

      {/* CONTENEDOR PRINCIPAL */}
      <div
        style={{
          position: 'absolute',
          inset: isVertical ? '84px 48px 56px 48px' : '68px 64px 46px 64px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          zIndex: 12,
        }}
      >
        {/* CABECERA */}
        <div
          style={{
            transform: `translateY(${(1 - headerSpring) * -30}px)`,
            opacity: headerSpring,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              backgroundColor: '#FFC700',
              color: '#070809',
              fontFamily: 'var(--font-mono)',
              fontSize: isVertical ? 20 : 15,
              fontWeight: 800,
              padding: '5px 16px',
              borderRadius: 6,
              border: '3px solid #070809',
              boxShadow: '4px 4px 0px #070809',
              letterSpacing: '0.14em',
              marginBottom: 8,
            }}
          >
            BASES TÉCNICAS & PREMIACIÓN
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: isVertical ? 80 : 62,
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: '-0.03em',
              lineHeight: 0.94,
              WebkitTextStroke: '3px #070809',
              textShadow: '7px 7px 0px #070809',
              margin: 0,
            }}
          >
            REGLAS CLARAS · <span style={{ color: '#FFC700' }}>PREMIOS REALES</span>
          </h2>
        </div>

        {/* CUERPO BENTO: SPECS TÉCNICOS + BÓVEDA DE PREMIOS */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            gap: isVertical ? 28 : 34,
            flex: '1 1 auto',
            alignItems: 'stretch',
            margin: isVertical ? '22px 0' : '20px 0',
          }}
        >
          {/* COLUMNA 1: LAS 3 REGLAS DE DISEÑO */}
          <div
            style={{
              flex: isVertical ? '0 0 auto' : '1 1 52%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: isVertical ? 18 : 16,
            }}
          >
            {SPECS.map((spec, idx) => {
              const sSpring = spring({
                frame: frame - (6 + idx * 7),
                fps,
                config: { damping: 12, mass: 0.8, stiffness: 130 },
              });

              return (
                <div
                  key={spec.tag}
                  style={{
                    flex: 1,
                    backgroundColor: '#16191C',
                    border: `4px solid ${spec.accent}`,
                    boxShadow: '8px 8px 0px #070809',
                    borderRadius: 18,
                    padding: isVertical ? '20px 26px' : '18px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    transform: `translateX(${(1 - sSpring) * -50}px)`,
                    opacity: sSpring,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: spec.accent,
                        color: '#070809',
                        fontFamily: 'var(--font-mono)',
                        fontSize: isVertical ? 17 : 13,
                        fontWeight: 800,
                        padding: '3px 12px',
                        borderRadius: 6,
                        border: '2px solid #070809',
                        letterSpacing: '0.1em',
                      }}
                    >
                      {spec.tag}
                    </span>

                    {spec.showSwatches && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        {SWATCHES.map((c, i) => (
                          <span
                            key={c}
                            style={{
                              width: isVertical ? 28 : 22,
                              height: isVertical ? 28 : 22,
                              borderRadius: '50%',
                              backgroundColor: c,
                              border: '2.5px solid #070809',
                              boxShadow: '2px 2px 0px #070809',
                              transform: `scale(${1 + 0.12 * Math.sin(frame * 0.25 + i)})`,
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: isVertical ? 38 : 30,
                      fontWeight: 900,
                      color: '#FFFFFF',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.05,
                      marginBottom: 6,
                    }}
                  >
                    {spec.title}
                  </div>

                  <div
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: isVertical ? 23 : 18,
                      fontWeight: 700,
                      color: '#D5DBE1',
                      lineHeight: 1.3,
                    }}
                  >
                    {spec.detail}
                  </div>
                </div>
              );
            })}
          </div>

          {/* COLUMNA 2: TARJETA BÓVEDA DE PREMIOS (GRAN BOTÍN) */}
          <div
            style={{
              flex: isVertical ? '1 1 auto' : '1 1 48%',
              background: 'linear-gradient(145deg, #1E2328 0%, #121518 100%)',
              border: '5px solid #FFC700',
              boxShadow: '12px 12px 0px #070809',
              borderRadius: 24,
              padding: isVertical ? '28px 32px' : '26px 30px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              transform: `scale(${vaultSpring * bassPulse})`,
              opacity: vaultSpring,
            }}
          >
            <GraffitiCrownSvg
              size={isVertical ? 82 : 68}
              style={{
                position: 'absolute',
                top: -36,
                right: 24,
                transform: 'rotate(10deg)',
              }}
            />

            <div>
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#FF4D2A',
                  color: '#FFFFFF',
                  fontFamily: 'var(--font-mono)',
                  fontSize: isVertical ? 19 : 14,
                  fontWeight: 800,
                  padding: '5px 14px',
                  borderRadius: 6,
                  border: '2.5px solid #070809',
                  letterSpacing: '0.12em',
                  marginBottom: 12,
                }}
              >
                💰 PREMIOS PARA TUS CAMPAMENTOS & EQUIPO SCOUT
              </span>

              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: isVertical ? 44 : 34,
                  fontWeight: 900,
                  color: '#FFFFFF',
                  lineHeight: 1.0,
                }}
              >
                HASTA UN TOTAL DE
              </div>

              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: isVertical ? 104 : 82,
                  fontWeight: 900,
                  color: '#FFC700',
                  letterSpacing: '-0.04em',
                  lineHeight: 0.92,
                  WebkitTextStroke: '3.5px #070809',
                  textShadow: '8px 8px 0px #070809',
                  margin: '6px 0 18px 0',
                }}
              >
                $40.000 CLP
              </div>
            </div>

            {/* Desglose por categoría */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 12 : 10 }}>
              {[
                { label: '🥇 GANADOR TALENTO INNATO', amount: '$30.000', col: '#FFC700' },
                { label: '💻 GANADOR TALENTO DIGITAL', amount: '$20.000', col: '#00E5FF' },
                { label: '🤖 GANADOR TALENTO IA', amount: '$10.000', col: '#B4F556' },
              ].map((p) => (
                <div
                  key={p.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#0D0F10',
                    border: `3px solid ${p.col}`,
                    borderRadius: 12,
                    padding: isVertical ? '12px 20px' : '9px 16px',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: isVertical ? 21 : 16,
                      fontWeight: 800,
                      color: '#F7F8F9',
                    }}
                  >
                    {p.label}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: isVertical ? 30 : 24,
                      fontWeight: 900,
                      color: p.col,
                    }}
                  >
                    {p.amount}
                  </span>
                </div>
              ))}
            </div>

            {/* Bono Final Presencial */}
            <div
              style={{
                marginTop: 14,
                backgroundColor: '#B4F556',
                color: '#070809',
                border: '3.5px solid #070809',
                boxShadow: '5px 5px 0px #070809',
                borderRadius: 12,
                padding: isVertical ? '12px 18px' : '10px 16px',
                fontFamily: 'var(--font-mono)',
                fontSize: isVertical ? 20 : 15,
                fontWeight: 800,
                textAlign: 'center',
              }}
            >
              ⚡ +$10.000 EXTRA AL GANADOR ABSOLUTO EN LA GRAN FINAL
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

