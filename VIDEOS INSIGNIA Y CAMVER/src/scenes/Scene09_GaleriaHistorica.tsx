import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, DISPLAY_WEIGHT, FONTS, HISTORICAL_BADGES, getLayoutMetrics } from '../config/theme';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { CleanOutlineText, Tag } from '../components/ui';

export const Scene09_GaleriaHistorica: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const isPhase1 = frame < 36;
  const isPhase2 = frame >= 36 && frame < 66;
  const isPhase3 = frame >= 66;

  // Phase 1: GALERÍA alternating LIME, PAPER, and clean outline every 4 frames
  const galeriaStep = Math.floor(frame / 4) % 3;
  const galeriaFontSize = layout.isPortrait ? 105 : 175;

  // Phase 2: 2027 scale (bounded so it never clips in 9:16 or 16:9)
  const yearScale = interpolate(frame, [36, 66], [0.94, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const yearFontSize = Math.round((layout.isPortrait ? 235 : 420) * yearScale);

  // Phase 3: tracking expansion for "i n s p í r a t e"
  const inspirateTracking = interpolate(frame, [66, 90], [0.32, 0.58], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isPhase3 ? COLORS.LIME : COLORS.INK,
        overflow: 'hidden',
      }}
    >
      {/* PHASE 1 (0-36): Vertical displaced historical badge panels */}
      {isPhase1 && (
        <AbsoluteFill>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: layout.isPortrait ? 6 : 12,
              padding: layout.isPortrait ? '120px 24px' : '64px 48px',
            }}
          >
            {HISTORICAL_BADGES.map((item, idx) => {
              const offsetDir = idx % 2 === 0 ? 1 : -1;
              const yOffset = interpolate(
                frame,
                [0, 36],
                [offsetDir * 35, -offsetDir * 35]
              );
              const is2026 = item.year === '2026';

              return (
                <div
                  key={item.year}
                  style={{
                    position: 'relative',
                    height: '100%',
                    transform: `translateY(${yOffset}px)`,
                    border: `2px solid ${is2026 ? COLORS.LIME : COLORS.PAPER}`,
                    overflow: 'hidden',
                    backgroundColor: COLORS.CARD_DARK,
                  }}
                >
                  <SafeMediaAsset
                    srcPath={item.path}
                    fallbackLabel={item.label}
                    fallbackYear={item.year}
                    preserveColor={false}
                    style={{
                      transform: 'scale(1.12)',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 14,
                      left: 14,
                    }}
                  >
                    <Tag
                      background={is2026 ? COLORS.LIME : COLORS.INK}
                      color={is2026 ? COLORS.INK : COLORS.PAPER}
                      fontSize={layout.isPortrait ? 11 : 15}
                    >
                      {item.year}
                    </Tag>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center "GALERÍA" alternating LIME, PAPER, and clean outer-border outline */}
          <AbsoluteFill
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'relative',
                backgroundColor:
                  galeriaStep === 0
                    ? COLORS.INK
                    : galeriaStep === 1
                      ? COLORS.LIME
                      : 'rgba(21, 21, 21, 0.9)',
                padding: layout.isPortrait ? '18px 26px' : '22px 52px',
                border: `3px solid ${COLORS.LIME}`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: galeriaFontSize,
                  lineHeight: 0.84,
                  letterSpacing: '-0.05em',
                  color:
                    galeriaStep === 0
                      ? COLORS.LIME
                      : galeriaStep === 1
                        ? COLORS.INK
                        : 'transparent',
                  textTransform: 'uppercase',
                  display: 'block',
                }}
              >
                GALERÍA
              </span>
            </div>
            {galeriaStep === 2 && (
              <CleanOutlineText
                lines={['GALERÍA']}
                fontSize={galeriaFontSize}
                strokeColor={COLORS.PAPER}
                strokeWidth={3.5}
              />
            )}
          </AbsoluteFill>
        </AbsoluteFill>
      )}

      {/* PHASE 2 (36-66): Giant "2027" in center masking the historical collage */}
      {isPhase2 && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.INK,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <AbsoluteFill style={{ opacity: 0.2 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                width: '100%',
                height: '100%',
              }}
            >
              {HISTORICAL_BADGES.map((item) => (
                <div key={item.year} style={{ position: 'relative', overflow: 'hidden' }}>
                  <SafeMediaAsset
                    srcPath={item.path}
                    fallbackLabel={item.label}
                    fallbackYear={item.year}
                  />
                </div>
              ))}
            </div>
          </AbsoluteFill>

          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{ position: 'absolute', inset: 0 }}
          >
            <defs>
              <mask id="mask-2027-collage">
                <rect width={width} height={height} fill="black" />
                <text
                  x="50%"
                  y="50%"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="white"
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: DISPLAY_WEIGHT,
                    fontSize: yearFontSize,
                    letterSpacing: '-0.06em',
                  }}
                >
                  2027
                </text>
              </mask>
            </defs>
            <foreignObject
              width={width}
              height={height}
              mask="url(#mask-2027-collage)"
            >
              <div
                style={{
                  width,
                  height,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                }}
              >
                {HISTORICAL_BADGES.map((item) => (
                  <div
                    key={item.year}
                    style={{ position: 'relative', overflow: 'hidden' }}
                  >
                    <SafeMediaAsset
                      srcPath={item.path}
                      fallbackLabel={item.label}
                      fallbackYear={item.year}
                      style={{ transform: `scale(${yearScale * 1.1})` }}
                    />
                  </div>
                ))}
              </div>
            </foreignObject>
          </svg>

          <CleanOutlineText
            lines={['2027']}
            fontSize={yearFontSize}
            strokeColor={COLORS.LIME}
            strokeWidth={4}
            letterSpacing="-0.06em"
          />

          <div
            style={{
              position: 'absolute',
              bottom: layout.isPortrait ? 220 : 90,
            }}
          >
            <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={15}>
              Próxima historia: CAMVER 2027
            </Tag>
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 3 (66-90): Fullscreen #B4F556 with "i n s p í r a t e" */}
      {isPhase3 && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.LIME,
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            gap: 28,
            padding: 40,
          }}
        >
          <Tag background={COLORS.INK} color={COLORS.LIME} fontSize={14}>
            Galería histórica • 2021 — 2026
          </Tag>
          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: layout.isPortrait ? 50 : 80,
              color: COLORS.INK,
              letterSpacing: `${inspirateTracking}em`,
              textTransform: 'lowercase',
              textAlign: 'center',
              paddingLeft: `${inspirateTracking}em`,
            }}
          >
            inspírate
          </div>
          <div
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: layout.isPortrait ? 16 : 20,
              color: COLORS.INK,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              textAlign: 'center',
              maxWidth: 760,
            }}
          >
            Inspírate con los diseños que han representado nuestros campamentos.
          </div>
        </AbsoluteFill>
      )}

      <SwissHudOverlay
        theme={isPhase3 ? 'lime' : 'dark'}
        topLeftText="HISTORIA // 2021-2026"
        topRightText="PRÓXIMA INSIGNIA: 2027"
        bottomLeftText="ARCHIVO OFICIAL GGSSIH"
        counterValue="2027"
      />
    </AbsoluteFill>
  );
};
