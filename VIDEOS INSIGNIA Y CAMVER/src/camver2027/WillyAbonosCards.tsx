import React from 'react';
import { Easing, Img, interpolate, spring, staticFile } from 'remotion';
import { CAMVER_ASSETS, CAMVER_COLORS, CAMVER_FONTS } from './camver2027Fonts';

/**
 * Encabezado oficial superior (visible durante la escena donde Willy entrega los detalles).
 * Tipografía calibrada para máxima legibilidad en pantallas móviles (9:16 y 1:1).
 */
export const TopHeaderBadge: React.FC<{
  readonly frame: number;
  readonly fps: number;
  readonly startFrame: number;
  readonly exitFrame: number;
  readonly isPortrait: boolean;
}> = ({ frame, fps, startFrame, exitFrame, isPortrait }) => {
  if (frame < startFrame - 2 || frame > exitFrame + 10) return null;

  const enter = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 16, stiffness: 180, mass: 0.8 },
  });
  const exit = interpolate(frame, [exitFrame - 8, exitFrame + 6], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(enter, exit);
  const translateY = interpolate(enter, [0, 1], [-28, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        top: isPortrait ? 52 : 14,
        left: isPortrait ? 28 : 18,
        right: isPortrait ? 28 : 18,
        opacity,
        transform: `translateY(${translateY}px)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        padding: isPortrait ? '16px 22px' : '12px 18px',
        borderRadius: isPortrait ? 24 : 20,
        background:
          'linear-gradient(135deg, rgba(110, 17, 17, 0.94) 0%, rgba(158, 27, 27, 0.92) 100%)',
        border: '1.5px solid rgba(242, 210, 182, 0.36)',
        boxShadow:
          '0 14px 36px rgba(24, 10, 6, 0.48), inset 0 1px 0 rgba(251, 245, 232, 0.2)',
        zIndex: 20,
      }}
    >
      {/* Escudo + Marca CAMVER 2027 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isPortrait ? 16 : 12 }}>
        <Img
          src={staticFile(CAMVER_ASSETS.SHIELD)}
          style={{
            width: isPortrait ? 78 : 60,
            height: isPortrait ? 78 : 60,
            objectFit: 'contain',
            filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.35))',
            flexShrink: 0,
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 800,
              fontSize: isPortrait ? 21 : 18.5,
              letterSpacing: '0.11em',
              color: CAMVER_COLORS.GOLD,
              textTransform: 'uppercase',
              lineHeight: 1.08,
            }}
          >
            CAMPAMENTO DE VERANO
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SERIF,
              fontWeight: 700,
              fontSize: isPortrait ? 52 : 42,
              letterSpacing: '-0.02em',
              color: CAMVER_COLORS.PARCHMENT,
              lineHeight: 1.02,
            }}
          >
            CAMVER 2027
          </span>
        </div>
      </div>

      {/* Pastilla de Fechas oficiales */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5, flexShrink: 0 }}>
        <div
          style={{
            background: CAMVER_COLORS.GOLD,
            color: CAMVER_COLORS.COCOA,
            fontFamily: CAMVER_FONTS.SANS,
            fontWeight: 900,
            fontSize: isPortrait ? 28 : 24,
            letterSpacing: '0.015em',
            padding: isPortrait ? '9px 16px' : '7px 14px',
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.28)',
            whiteSpace: 'nowrap',
            lineHeight: 1.05,
          }}
        >
          30 ENE — 06 FEB
        </div>
        <span
          style={{
            fontFamily: CAMVER_FONTS.SANS,
            fontWeight: 700,
            fontSize: isPortrait ? 20.5 : 18.5,
            color: CAMVER_COLORS.PARCHMENT,
            letterSpacing: '0.01em',
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
          }}
        >
          2027 · Salida 07:00 AM
        </span>
      </div>
    </div>
  );
};

/**
 * Fase 3A: Tarjetas de Cuotas que entran con CLIC exacto cuando Willy dice
 * "primera cuota" y "la segunda". Tipografía grande para lectura inmediata en móvil.
 */
export const InstallmentsClickCards: React.FC<{
  readonly frame: number;
  readonly fps: number;
  readonly click1Frame: number;
  readonly click2Frame: number;
  readonly exitFrame: number;
  readonly isPortrait: boolean;
}> = ({ frame, fps, click1Frame, click2Frame, exitFrame, isPortrait }) => {
  if (frame < click1Frame - 2 || frame > exitFrame + 12) return null;

  const exitProgress = interpolate(frame, [exitFrame - 6, exitFrame + 8], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const exitShift = interpolate(exitProgress, [0, 1], [34, 0]);

  const pop1 = spring({
    frame: Math.max(0, frame - click1Frame),
    fps,
    config: { damping: 13, stiffness: 260, mass: 0.7 },
  });
  const pop2 =
    frame >= click2Frame
      ? spring({
          frame: frame - click2Frame,
          fps,
          config: { damping: 12, stiffness: 250, mass: 0.7 },
        })
      : 0;

  const clickRing1 = interpolate(frame, [click1Frame, click1Frame + 11], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const clickRing2 = interpolate(frame, [click2Frame, click2Frame + 13], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: isPortrait ? 30 : 20,
        right: isPortrait ? 30 : 20,
        bottom: isPortrait ? 116 : 20,
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        gap: isPortrait ? 20 : 14,
        opacity: exitProgress,
        transform: `translateY(${exitShift}px)`,
        zIndex: 25,
      }}
    >
      {/* 1ª CUOTA — 19 Diciembre (Ya pasó) */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          opacity: pop1,
          transform: `translateY(${interpolate(pop1, [0, 1], [44, 0])}px) scale(${interpolate(
            pop1,
            [0, 1],
            [0.92, 1]
          )})`,
          background: CAMVER_COLORS.PARCHMENT,
          borderRadius: 24,
          padding: isPortrait ? '26px 30px' : '20px 22px',
          border: '2px solid rgba(158, 27, 27, 0.3)',
          boxShadow:
            '0 18px 42px rgba(24, 10, 6, 0.44), 0 4px 12px rgba(24, 10, 6, 0.24)',
          display: 'flex',
          flexDirection: isPortrait ? 'row' : 'column',
          alignItems: isPortrait ? 'center' : 'stretch',
          justifyContent: 'space-between',
          gap: isPortrait ? 14 : 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 10,
            background: CAMVER_COLORS.CRIMSON,
          }}
        />
        {clickRing1 > 0.01 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(242, 183, 5, 0.22)',
              opacity: clickRing1,
              pointerEvents: 'none',
            }}
          />
        )}

        {isPortrait ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 10 }}>
              <span
                style={{
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 800,
                  fontSize: 28,
                  letterSpacing: '0.09em',
                  color: CAMVER_COLORS.CRIMSON,
                  textTransform: 'uppercase',
                  lineHeight: 1.05,
                }}
              >
                1ª CUOTA
              </span>
              <span
                style={{
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 900,
                  fontSize: 54,
                  letterSpacing: '-0.025em',
                  color: CAMVER_COLORS.COCOA,
                  lineHeight: 1.04,
                }}
              >
                19 Diciembre
              </span>
            </div>
            <div
              style={{
                background: 'rgba(158, 27, 27, 0.12)',
                border: '2px solid rgba(158, 27, 27, 0.34)',
                color: CAMVER_COLORS.CRIMSON,
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 800,
                fontSize: 25,
                letterSpacing: '0.05em',
                padding: '12px 22px',
                borderRadius: 999,
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
              }}
            >
              YA PASÓ
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingLeft: 10,
              }}
            >
              <span
                style={{
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 800,
                  fontSize: 23,
                  letterSpacing: '0.08em',
                  color: CAMVER_COLORS.CRIMSON,
                  textTransform: 'uppercase',
                  lineHeight: 1.05,
                }}
              >
                1ª CUOTA
              </span>
              <div
                style={{
                  background: 'rgba(158, 27, 27, 0.12)',
                  border: '1.5px solid rgba(158, 27, 27, 0.34)',
                  color: CAMVER_COLORS.CRIMSON,
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 800,
                  fontSize: 20,
                  letterSpacing: '0.04em',
                  padding: '7px 14px',
                  borderRadius: 999,
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}
              >
                YA PASÓ
              </div>
            </div>
            <span
              style={{
                paddingLeft: 10,
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 900,
                fontSize: 44,
                letterSpacing: '-0.025em',
                color: CAMVER_COLORS.COCOA,
                lineHeight: 1.04,
              }}
            >
              19 Diciembre
            </span>
          </>
        )}
      </div>

      {/* 2ª CUOTA — 09 Enero (¡A tiempo!) */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          opacity: pop2,
          transform: `translateY(${interpolate(pop2, [0, 1], [48, 0])}px) scale(${interpolate(
            pop2,
            [0, 1],
            [0.9, 1]
          )})`,
          background: `linear-gradient(135deg, ${CAMVER_COLORS.PARCHMENT} 0%, #FFFDF7 100%)`,
          borderRadius: 24,
          padding: isPortrait ? '28px 30px' : '20px 22px',
          border: `3px solid ${CAMVER_COLORS.GOLD}`,
          boxShadow:
            '0 22px 48px rgba(24, 10, 6, 0.52), 0 0 0 3px rgba(242, 183, 5, 0.28)',
          display: 'flex',
          flexDirection: isPortrait ? 'row' : 'column',
          alignItems: isPortrait ? 'center' : 'stretch',
          justifyContent: 'space-between',
          gap: isPortrait ? 14 : 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 11,
            background: CAMVER_COLORS.ARAUCARIA,
          }}
        />
        {clickRing2 > 0.01 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(62, 107, 72, 0.22)',
              opacity: clickRing2,
              pointerEvents: 'none',
            }}
          />
        )}

        {isPortrait ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 10 }}>
              <span
                style={{
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 800,
                  fontSize: 28,
                  letterSpacing: '0.09em',
                  color: CAMVER_COLORS.ARAUCARIA,
                  textTransform: 'uppercase',
                  lineHeight: 1.05,
                }}
              >
                2ª CUOTA
              </span>
              <span
                style={{
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 900,
                  fontSize: 56,
                  letterSpacing: '-0.025em',
                  color: CAMVER_COLORS.COCOA,
                  lineHeight: 1.04,
                }}
              >
                09 Enero
              </span>
            </div>
            <div
              style={{
                background: CAMVER_COLORS.ARAUCARIA,
                border: `2.5px solid ${CAMVER_COLORS.GOLD}`,
                color: CAMVER_COLORS.PARCHMENT,
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 900,
                fontSize: 25,
                letterSpacing: '0.05em',
                padding: '13px 22px',
                borderRadius: 999,
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                boxShadow: '0 6px 16px rgba(62, 107, 72, 0.38)',
              }}
            >
              ¡A TIEMPO!
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingLeft: 10,
              }}
            >
              <span
                style={{
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 800,
                  fontSize: 23,
                  letterSpacing: '0.08em',
                  color: CAMVER_COLORS.ARAUCARIA,
                  textTransform: 'uppercase',
                  lineHeight: 1.05,
                }}
              >
                2ª CUOTA
              </span>
              <div
                style={{
                  background: CAMVER_COLORS.ARAUCARIA,
                  border: `2px solid ${CAMVER_COLORS.GOLD}`,
                  color: CAMVER_COLORS.PARCHMENT,
                  fontFamily: CAMVER_FONTS.SANS,
                  fontWeight: 900,
                  fontSize: 20,
                  letterSpacing: '0.04em',
                  padding: '7px 14px',
                  borderRadius: 999,
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 5px 14px rgba(62, 107, 72, 0.35)',
                }}
              >
                ¡A TIEMPO!
              </div>
            </div>
            <span
              style={{
                paddingLeft: 10,
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 900,
                fontSize: 45,
                letterSpacing: '-0.025em',
                color: CAMVER_COLORS.COCOA,
                lineHeight: 1.04,
              }}
            >
              09 Enero
            </span>
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Fase 3B: Tarjeta completa con todos los datos oficiales de Afiche #1
 * optimizada para lectura sin esfuerzo en smartphones (9:16 y 1:1).
 */
export const FullDetailsCard: React.FC<{
  readonly frame: number;
  readonly fps: number;
  readonly startFrame: number;
  readonly ctaPulseFrame: number;
  readonly exitFrame: number;
  readonly isPortrait: boolean;
}> = ({ frame, fps, startFrame, ctaPulseFrame, exitFrame, isPortrait }) => {
  if (frame < startFrame - 2 || frame > exitFrame + 12) return null;

  const enter = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: { damping: 15, stiffness: 200, mass: 0.8 },
  });
  const exit = interpolate(frame, [exitFrame - 8, exitFrame + 6], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(enter, exit);
  const translateY = interpolate(enter, [0, 1], [54, 0]);

  const ctaPulse =
    frame >= ctaPulseFrame
      ? 1 +
        0.035 *
          Math.sin(
            interpolate(frame, [ctaPulseFrame, ctaPulseFrame + 28], [0, Math.PI], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          )
      : 1;

  return (
    <div
      style={{
        position: 'absolute',
        left: isPortrait ? 28 : 18,
        right: isPortrait ? 28 : 18,
        bottom: isPortrait ? 72 : 16,
        opacity,
        transform: `translateY(${translateY}px)`,
        background: CAMVER_COLORS.PARCHMENT,
        borderRadius: isPortrait ? 28 : 22,
        padding: isPortrait ? '24px 28px 22px' : '16px 20px 14px',
        border: '2px solid rgba(158, 27, 27, 0.24)',
        boxShadow:
          '0 24px 56px rgba(20, 8, 5, 0.54), 0 6px 16px rgba(20, 8, 5, 0.28)',
        display: 'flex',
        flexDirection: 'column',
        gap: isPortrait ? 18 : 11,
        zIndex: 26,
      }}
    >
      {/* Fila Superior: Camping Don Memo · San Fabián de Alico + 407 KM */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          paddingBottom: isPortrait ? 14 : 9,
          borderBottom: '1.5px solid rgba(43, 24, 16, 0.12)',
        }}
      >
        {isPortrait ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span
              style={{
                fontFamily: CAMVER_FONTS.SERIF,
                fontWeight: 700,
                fontSize: 44,
                color: CAMVER_COLORS.BURGUNDY,
                letterSpacing: '-0.02em',
                lineHeight: 1.04,
              }}
            >
              Camping Don Memo
            </span>
            <span
              style={{
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 800,
                fontSize: 27,
                color: CAMVER_COLORS.ARAUCARIA,
                lineHeight: 1.15,
              }}
            >
              San Fabián de Alico
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'nowrap' }}>
            <span
              style={{
                fontFamily: CAMVER_FONTS.SERIF,
                fontWeight: 700,
                fontSize: 34,
                color: CAMVER_COLORS.BURGUNDY,
                letterSpacing: '-0.02em',
                lineHeight: 1.05,
                whiteSpace: 'nowrap',
              }}
            >
              Camping Don Memo
            </span>
            <span
              style={{
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 800,
                fontSize: 23,
                color: CAMVER_COLORS.ARAUCARIA,
                whiteSpace: 'nowrap',
              }}
            >
              · San Fabián de Alico
            </span>
          </div>
        )}
        <div
          style={{
            background: CAMVER_COLORS.PARCHMENT_WARM,
            border: '1.5px solid rgba(158, 27, 27, 0.25)',
            color: CAMVER_COLORS.CRIMSON,
            fontFamily: CAMVER_FONTS.SANS,
            fontWeight: 800,
            fontSize: isPortrait ? 20 : 19,
            letterSpacing: '0.06em',
            padding: isPortrait ? '10px 16px' : '6px 13px',
            borderRadius: 999,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {isPortrait ? '407 KM · VERANO SCOUT' : '407 KM · SCOUT'}
        </div>
      </div>

      {/* Cuerpo Principal: Valor Total + Cuotas + CTA Tesorero */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isPortrait ? '0.94fr 1.16fr' : '0.9fr 1.08fr 1.04fr',
          gap: isPortrait ? 18 : 12,
          alignItems: 'stretch',
        }}
      >
        {/* Valor Total */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: isPortrait ? 5 : 3,
            paddingRight: isPortrait ? 10 : 10,
            borderRight: '1.5px solid rgba(43, 24, 16, 0.12)',
          }}
        >
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 800,
              fontSize: isPortrait ? 23 : 19.5,
              letterSpacing: '0.08em',
              color: CAMVER_COLORS.CRIMSON,
              textTransform: 'uppercase',
              lineHeight: 1.08,
            }}
          >
            VALOR TOTAL
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 900,
              fontSize: isPortrait ? 72 : 56,
              letterSpacing: '-0.03em',
              color: CAMVER_COLORS.CRIMSON,
              lineHeight: 0.98,
            }}
          >
            $95.000
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 700,
              fontSize: isPortrait ? 21.5 : 18.5,
              color: CAMVER_COLORS.COCOA_MUTED,
              lineHeight: 1.2,
            }}
          >
            Por participante
          </span>
        </div>

        {/* Resumen compacto de cuotas */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: isPortrait ? 10 : 8 }}>
          <div
            style={{
              background: CAMVER_COLORS.PARCHMENT_WARM,
              border: '1.5px solid rgba(158, 27, 27, 0.2)',
              borderRadius: 14,
              padding: isPortrait ? '13px 16px' : '9px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span
              style={{
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 800,
                fontSize: isPortrait ? 21 : 17.5,
                color: CAMVER_COLORS.CRIMSON,
                whiteSpace: 'nowrap',
              }}
            >
              1ª CUOTA
            </span>
            <span
              style={{
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 900,
                fontSize: isPortrait ? 27 : 22,
                color: CAMVER_COLORS.COCOA,
                whiteSpace: 'nowrap',
              }}
            >
              19 Diciembre
            </span>
          </div>
          <div
            style={{
              background: '#EFF7F0',
              border: `2px solid ${CAMVER_COLORS.ARAUCARIA}`,
              borderRadius: 14,
              padding: isPortrait ? '13px 16px' : '9px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span
              style={{
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 800,
                fontSize: isPortrait ? 21 : 17.5,
                color: CAMVER_COLORS.ARAUCARIA,
                whiteSpace: 'nowrap',
              }}
            >
              2ª CUOTA
            </span>
            <span
              style={{
                fontFamily: CAMVER_FONTS.SANS,
                fontWeight: 900,
                fontSize: isPortrait ? 29 : 23,
                color: CAMVER_COLORS.COCOA,
                whiteSpace: 'nowrap',
              }}
            >
              09 Enero
            </span>
          </div>
        </div>

        {/* Botón CTA Verde Araucaria: Al Tesorero de tu Unidad */}
        <div
          style={{
            gridColumn: isPortrait ? '1 / -1' : 'auto',
            transform: `scale(${ctaPulse})`,
            background: `linear-gradient(135deg, ${CAMVER_COLORS.ARAUCARIA} 0%, ${CAMVER_COLORS.ARAUCARIA_DEEP} 100%)`,
            borderRadius: 18,
            borderTop: `4.5px solid ${CAMVER_COLORS.GOLD}`,
            padding: isPortrait ? '18px 22px' : '11px 14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: isPortrait ? 5 : 4,
            boxShadow: '0 10px 24px rgba(41, 80, 53, 0.34)',
          }}
        >
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 800,
              fontSize: isPortrait ? 22 : 18,
              letterSpacing: '0.11em',
              color: CAMVER_COLORS.GOLD,
              textTransform: 'uppercase',
              lineHeight: 1.08,
            }}
          >
            REALIZA TUS PAGOS
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 900,
              fontSize: isPortrait ? 38 : 27,
              color: CAMVER_COLORS.PARCHMENT,
              lineHeight: 1.1,
            }}
          >
            Al Tesorero de tu Unidad
          </span>
        </div>
      </div>

      {/* Línea clara de salida */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: isPortrait ? 10 : 8,
          fontFamily: CAMVER_FONTS.SANS,
          fontWeight: 800,
          fontSize: isPortrait ? 22.5 : 19.5,
          color: CAMVER_COLORS.COCOA,
          lineHeight: 1.2,
          textAlign: 'center',
        }}
      >
        <span>30 ENE — 06 FEB 2027</span>
        <span style={{ color: CAMVER_COLORS.CRIMSON }}>•</span>
        <span>Salida 07:00 AM · Plaza del Cristo</span>
      </div>
    </div>
  );
};

/**
 * Escena 4: Cierre Institucional Obligatorio GGSSIH (3.0s finales).
 */
export const InstitutionalClosingScene: React.FC<{
  readonly localFrame: number;
  readonly fps: number;
  readonly isPortrait: boolean;
}> = ({ localFrame, fps, isPortrait }) => {
  const fadeIn = interpolate(localFrame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const shieldSpring = spring({
    frame: Math.max(0, localFrame - 3),
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.9 },
  });
  const textSpring = spring({
    frame: Math.max(0, localFrame - 10),
    fps,
    config: { damping: 16, stiffness: 160, mass: 0.9 },
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: fadeIn,
        background: `radial-gradient(circle at 50% 34%, ${CAMVER_COLORS.CRIMSON} 0%, ${CAMVER_COLORS.BURGUNDY} 62%, ${CAMVER_COLORS.BURGUNDY_DEEP} 100%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: isPortrait ? '110px 44px 86px' : '44px 40px 38px',
        zIndex: 40,
        overflow: 'hidden',
      }}
    >
      {/* Curvas topográficas sutiles idénticas al fondo del Afiche #1 */}
      <svg
        viewBox="0 0 1080 1080"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.14,
          pointerEvents: 'none',
        }}
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="880" cy="180" r="360" fill="none" stroke="#F2D2B6" strokeWidth="2" />
        <circle cx="880" cy="180" r="460" fill="none" stroke="#F2D2B6" strokeWidth="1.5" />
        <circle cx="160" cy="860" r="340" fill="none" stroke="#F2D2B6" strokeWidth="2" />
        <circle cx="160" cy="860" r="450" fill="none" stroke="#F2D2B6" strokeWidth="1.5" />
      </svg>

      {/* Marco esquina editorial sutil del Afiche #1 */}
      <div
        style={{
          position: 'absolute',
          inset: isPortrait ? 26 : 18,
          border: '1.5px solid rgba(242, 210, 182, 0.24)',
          borderRadius: 24,
          pointerEvents: 'none',
        }}
      />

      {/* Bloque central ópticamente centrado */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: isPortrait ? 26 : 14,
          paddingBottom: isPortrait ? 24 : 8,
        }}
      >
        <div
          style={{
            transform: `scale(${interpolate(shieldSpring, [0, 1], [0.78, 1])})`,
            opacity: shieldSpring,
            padding: isPortrait ? 18 : 10,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(242, 210, 182, 0.24) 0%, rgba(242, 210, 182, 0) 70%)',
          }}
        >
          <Img
            src={staticFile(CAMVER_ASSETS.SHIELD)}
            style={{
              width: isPortrait ? 228 : 154,
              height: isPortrait ? 228 : 154,
              objectFit: 'contain',
              filter: 'drop-shadow(0 14px 32px rgba(0, 0, 0, 0.42))',
            }}
          />
        </div>

        <div
          style={{
            opacity: textSpring,
            transform: `translateY(${interpolate(textSpring, [0, 1], [24, 0])}px)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isPortrait ? 12 : 7,
          }}
        >
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 800,
              fontSize: isPortrait ? 31 : 25,
              letterSpacing: '0.18em',
              color: CAMVER_COLORS.GOLD,
              textTransform: 'uppercase',
            }}
          >
            CAMPAMENTO DE VERANO
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SERIF,
              fontWeight: 700,
              fontSize: isPortrait ? 106 : 82,
              letterSpacing: '-0.02em',
              color: CAMVER_COLORS.PARCHMENT,
              lineHeight: 0.98,
              textShadow: '0 8px 28px rgba(0,0,0,0.3)',
            }}
          >
            CAMVER 2027
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 600,
              fontSize: isPortrait ? 33 : 26,
              color: CAMVER_COLORS.CREAM,
              marginTop: 4,
            }}
          >
            Naturaleza, río, luz y hermandad Scout
          </span>
        </div>

        {/* Pastilla resumen final */}
        <div
          style={{
            opacity: textSpring,
            marginTop: isPortrait ? 18 : 8,
            width: '100%',
            maxWidth: isPortrait ? 940 : 940,
            background: CAMVER_COLORS.PARCHMENT,
            color: CAMVER_COLORS.COCOA,
            borderRadius: 24,
            padding: isPortrait ? '26px 32px' : '16px 26px',
            border: `2.5px solid ${CAMVER_COLORS.GOLD}`,
            boxShadow: '0 16px 40px rgba(0,0,0,0.38)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isPortrait ? 10 : 6,
          }}
        >
          <span
            style={{
              fontFamily: CAMVER_FONTS.SERIF,
              fontWeight: 700,
              fontSize: isPortrait ? 40 : 32,
              color: CAMVER_COLORS.BURGUNDY,
              lineHeight: 1.12,
            }}
          >
            Camping Don Memo · San Fabián de Alico
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 900,
              fontSize: isPortrait ? 30 : 25,
              color: CAMVER_COLORS.ARAUCARIA,
              lineHeight: 1.2,
            }}
          >
            30 ENE — 06 FEB 2027 · 2ª Cuota 09 Enero · $95.000
          </span>
          <span
            style={{
              fontFamily: CAMVER_FONTS.SANS,
              fontWeight: 800,
              fontSize: isPortrait ? 27 : 22.5,
              color: CAMVER_COLORS.COCOA_MUTED,
              lineHeight: 1.18,
            }}
          >
            Paga directo al Tesorero de tu Unidad
          </span>
        </div>
      </div>

      {/* Pie institucional obligatorio */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isPortrait ? 12 : 8,
          opacity: textSpring,
          maxWidth: 960,
        }}
      >
        <div
          style={{
            width: isPortrait ? 280 : 220,
            height: 2.5,
            background: 'rgba(242, 183, 5, 0.5)',
            marginBottom: 4,
          }}
        />
        <span
          style={{
            fontFamily: CAMVER_FONTS.SANS,
            fontWeight: 800,
            fontSize: isPortrait ? 25 : 21,
            letterSpacing: '0.09em',
            color: CAMVER_COLORS.CREAM,
            textTransform: 'uppercase',
            lineHeight: 1.4,
          }}
        >
          {isPortrait ? (
            <>
              MANADA · GOLONDRINAS · COMPAÑÍA
              <br />
              TROPA · AVANZADA · CLAN
            </>
          ) : (
            'MANADA · GOLONDRINAS · COMPAÑÍA · TROPA · AVANZADA · CLAN'
          )}
        </span>
        <span
          style={{
            fontFamily: CAMVER_FONTS.SANS,
            fontWeight: 600,
            fontSize: isPortrait ? 23 : 19.5,
            color: 'rgba(251, 245, 232, 0.92)',
            lineHeight: 1.32,
          }}
        >
          Grupo Guías y Scout Santa Isabel de Hungría · Todos los derechos reservados
        </span>
      </div>
    </div>
  );
};
