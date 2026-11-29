import React, { useId } from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { Tag } from '../components/ui';
import { STOMP_BEZIER, stepSelect } from '../config/beatMap';
import {
  COLORS,
  DISPLAY_WEIGHT,
  FONTS,
  getLayoutMetrics,
} from '../config/theme';

const CATEGORIAS_GLYPHS = [
  { char: 'c', shift: 0 },
  { char: 'a', shift: 0 },
  { char: 't', shift: -1 },
  { char: 'e', shift: 0 },
  { char: 'g', shift: 0 },
  { char: 'o', shift: 0 },
  { char: 'r', shift: 0 },
  { char: 'í', shift: 1 },
  { char: 'a', shift: 0 },
  { char: 's', shift: 0 },
] as const;

const TALENTO_GLYPHS = [
  { char: 't', shift: -1, widthRatio: 0.56 },
  { char: 'a', shift: 0, widthRatio: 0.88 },
  { char: 'l', shift: 1, widthRatio: 0.44 },
  { char: 'e', shift: 0, widthRatio: 0.86 },
  { char: 'n', shift: 0, widthRatio: 0.88 },
  { char: 't', shift: -1, widthRatio: 0.56 },
  { char: 'o', shift: 0, widthRatio: 0.88 },
] as const;

export const Scene08_Categorias: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { isPortrait } = getLayoutMetrics(width, height);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  // Últimos frames: franja central #151515 con "Innato • Digital • IA" en lima
  const showFinalBand = frame >= 44;

  const verticalShiftPx = interpolate(
    frame % 16,
    [0, 6, 12, 16],
    [0, 22, -18, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: STOMP_BEZIER,
    }
  );

  const blockOrder = stepSelect(
    frame,
    [
      [COLORS.INK, COLORS.LIME, COLORS.CARD_DARK],
      [COLORS.LIME, COLORS.CARD_DARK, COLORS.INK],
      [COLORS.CARD_DARK, COLORS.INK, COLORS.LIME],
    ] as const,
    8
  );

  const talentoSize = isPortrait ? 62 : 76;
  const categoriasSize = isPortrait ? 80 : 146;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          display: 'grid',
          gridTemplateColumns: isPortrait ? '1fr 1fr' : '1.2fr 1fr 0.8fr',
          gridTemplateRows: isPortrait ? '1fr 1fr 1fr' : '1fr 1fr',
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((cellIdx) => (
          <div
            key={`geo-block-${cellIdx}`}
            style={{
              backgroundColor: blockOrder[cellIdx % 3],
              border: `2px solid ${COLORS.BORDER}`,
            }}
          />
        ))}
      </AbsoluteFill>

      {!showFinalBand && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 25,
            pointerEvents: 'none',
          }}
        >
          {/* "talento" con borde exterior limpio (sin líneas internas ni guiones) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: isPortrait ? 4 : 6,
              marginBottom: isPortrait ? 8 : 10,
              backgroundColor: 'rgba(21, 21, 21, 0.88)',
              padding: isPortrait ? '6px 20px' : '8px 28px',
              borderRadius: 6,
            }}
          >
            {TALENTO_GLYPHS.map((item, idx) => {
              const isShifted = item.shift !== 0;
              const maskId = `tal-mask-${rawId}-${idx}`;
              const boxW = Math.round(talentoSize * item.widthRatio);
              const boxH = Math.round(talentoSize * 1.15);
              const glyphStyle: React.CSSProperties = {
                fontFamily: FONTS.DISPLAY,
                fontWeight: DISPLAY_WEIGHT,
                fontSize: talentoSize,
              };
              return (
                <span
                  key={`tal-${idx}`}
                  style={{
                    display: 'inline-block',
                    width: boxW,
                    height: boxH,
                    transform: `translateY(${item.shift * verticalShiftPx * 0.65}px)`,
                  }}
                >
                  <svg
                    width={boxW}
                    height={boxH}
                    viewBox={`0 0 ${boxW} ${boxH}`}
                    style={{ overflow: 'visible', display: 'block' }}
                  >
                    <defs>
                      <mask id={maskId}>
                        <rect
                          x={-20}
                          y={-20}
                          width={boxW + 40}
                          height={boxH + 40}
                          fill="black"
                        />
                        <text
                          x="50%"
                          y="52%"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="white"
                          stroke="white"
                          strokeWidth={5}
                          strokeLinejoin="round"
                          style={glyphStyle}
                        >
                          {item.char}
                        </text>
                        <text
                          x="50%"
                          y="52%"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="black"
                          stroke="none"
                          style={glyphStyle}
                        >
                          {item.char}
                        </text>
                      </mask>
                    </defs>
                    <rect
                      x={-20}
                      y={-20}
                      width={boxW + 40}
                      height={boxH + 40}
                      fill={isShifted ? COLORS.LIME : COLORS.PAPER}
                      mask={`url(#${maskId})`}
                    />
                  </svg>
                </span>
              );
            })}
          </div>

          {/* "categorías" con tamaño responsivo que cabe 100% en 9:16 y 16:9 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              backgroundColor: COLORS.INK,
              padding: isPortrait ? '16px 24px' : '20px 42px',
              border: `3px solid ${COLORS.PAPER}`,
            }}
          >
            {CATEGORIAS_GLYPHS.map((item, idx) => (
              <span
                key={`cat-${idx}`}
                style={{
                  display: 'inline-block',
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: categoriasSize,
                  lineHeight: 0.84,
                  letterSpacing: '-0.05em',
                  color: item.shift !== 0 ? COLORS.LIME : COLORS.PAPER,
                  transform: `translateY(${item.shift * verticalShiftPx}px)`,
                }}
              >
                {item.char}
              </span>
            ))}
          </div>
        </AbsoluteFill>
      )}

      {showFinalBand && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            right: 0,
            transform: 'translateY(-50%)',
            backgroundColor: COLORS.INK,
            borderTop: `4px solid ${COLORS.LIME}`,
            borderBottom: `4px solid ${COLORS.LIME}`,
            padding: isPortrait ? '28px 20px' : '32px 48px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 12,
            zIndex: 45,
          }}
        >
          <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={isPortrait ? 12 : 14}>
            3 Categorías Oficiales de Participación
          </Tag>
          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 44 : 76,
              letterSpacing: '-0.03em',
              color: COLORS.LIME,
              textTransform: 'uppercase',
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            Innato • Digital • IA
          </div>
        </div>
      )}

      <SwissHudOverlay
        topLeftText="#B4F556 COLOR CODE PROJ"
        topRightText="MODO: INNATO / DIGITAL / IA"
        bottomLeftText="3 CATEGORÍAS DE PARTICIPACIÓN"
        bottomRightText="CAMVER 2027"
        counterValue="03"
        secondaryCounter="08"
        theme="dark"
      />
    </AbsoluteFill>
  );
};
