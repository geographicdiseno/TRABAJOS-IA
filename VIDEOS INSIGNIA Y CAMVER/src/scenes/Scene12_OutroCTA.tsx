import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ASSET_PATHS, COLORS, DISPLAY_WEIGHT, FONTS, getLayoutMetrics } from '../config/theme';
import { STOMP_SPRING_CONFIG } from '../config/beatMap';
import { KineticTextMask } from '../components/KineticTextMask';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { Pill, Tag } from '../components/ui';

export const Scene12_OutroCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const isPhase1 = frame < 26;
  const isPhase2 = frame >= 26 && frame < 52;
  const isPhase3 = frame >= 52 && frame < 82;
  const isPhase4 = frame >= 82;

  // Phase 1: Stomp column step
  const colStep = Math.floor(frame / 4) % 3;

  // Phase 2: Growing CAMVER 2027 alternating video-mask, solid-fill, and clean outline-only
  const phase2ModeIndex = Math.floor((frame - 26) / 4) % 3;
  const phase2Mode =
    phase2ModeIndex === 0
      ? 'video-mask'
      : phase2ModeIndex === 1
        ? 'solid-fill'
        : 'outline-only';
  const phase2Scale = interpolate(frame, [26, 52], [0.92, 1.03], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Phase 3: Clean lock on #151515 with Pill CTA + Logo + Website URL
  const ctaSpring = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: STOMP_SPRING_CONFIG,
  });

  if (isPhase4) {
    // Hard cut to #151515 (frames 82-96)
    return <AbsoluteFill style={{ backgroundColor: COLORS.INK }} />;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.INK,
        overflow: 'hidden',
      }}
    >
      {/* PHASE 1 (0-26): 3-column typographic mosaic */}
      {isPhase1 && (
        <AbsoluteFill
          style={{
            display: 'grid',
            gridTemplateColumns: layout.isPortrait ? '1fr' : 'repeat(3, 1fr)',
            gridTemplateRows: layout.isPortrait ? 'repeat(3, 1fr)' : '1fr',
          }}
        >
          {[0, 1, 2].map((col) => {
            const isActive = col === colStep;
            return (
              <div
                key={col}
                style={{
                  backgroundColor: isActive ? COLORS.LIME : COLORS.INK,
                  borderRight: layout.isPortrait
                    ? 'none'
                    : `2px solid ${COLORS.BORDER}`,
                  borderBottom: layout.isPortrait
                    ? `2px solid ${COLORS.BORDER}`
                    : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 6,
                  padding: 16,
                  overflow: 'hidden',
                }}
              >
                {['SUBE TU INSIGNIA', 'CAMVER 2027', 'SUBE TU INSIGNIA', 'CAMVER 2027'].map(
                  (line, rowIdx) => (
                    <div
                      key={rowIdx}
                      style={{
                        fontFamily: FONTS.DISPLAY,
                        fontWeight: DISPLAY_WEIGHT,
                        fontSize: layout.isPortrait ? 46 : 38,
                        lineHeight: 0.96,
                        letterSpacing: '-0.04em',
                        backgroundColor:
                          isActive && rowIdx % 2 === 1
                            ? COLORS.INK
                            : 'transparent',
                        padding: isActive && rowIdx % 2 === 1 ? '4px 12px' : 0,
                        color: isActive
                          ? rowIdx % 2 === 0
                            ? COLORS.INK
                            : COLORS.LIME
                          : rowIdx % 2 === 0
                            ? COLORS.PAPER
                            : COLORS.LIME,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {line}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </AbsoluteFill>
      )}

      {/* PHASE 2 (26-52): Giant growing "CAMVER 2027" */}
      {isPhase2 && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.INK,
            justifyContent: 'center',
            alignItems: 'center',
            transform: `scale(${phase2Scale})`,
          }}
        >
          <KineticTextMask
            text="CAMVER 2027"
            mode={phase2Mode}
            imageSrc={ASSET_PATHS.HERO_SCOUT}
            fontSize={layout.isPortrait ? 105 : 160}
            fillColor={COLORS.LIME}
            strokeColor={COLORS.PAPER}
            strokeWidth={4}
          />
        </AbsoluteFill>
      )}

      {/* PHASE 3 (52-82): Clean collapse to center on #151515 */}
      {isPhase3 && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.INK,
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            gap: layout.isPortrait ? 24 : 26,
            padding: 40,
          }}
        >
          {!layout.isPortrait && (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: 72,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 220,
                  height: 64,
                  border: `2px solid ${COLORS.LIME}`,
                  overflow: 'hidden',
                }}
              >
                <SafeMediaAsset
                  srcPath={ASSET_PATHS.INSIGNIA_2024}
                  fallbackLabel="CAMVER"
                  fallbackYear="2024"
                />
              </div>
              <div
                style={{
                  position: 'absolute',
                  right: 72,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 220,
                  height: 64,
                  border: `2px solid ${COLORS.LIME}`,
                  overflow: 'hidden',
                }}
              >
                <SafeMediaAsset
                  srcPath={ASSET_PATHS.INSIGNIA_2026}
                  fallbackLabel="CAMVER"
                  fallbackYear="2026"
                />
              </div>
            </>
          )}

          {/* Official Logo in circular badge */}
          <div
            style={{
              width: layout.isPortrait ? 148 : 156,
              height: layout.isPortrait ? 148 : 156,
              borderRadius: '50%',
              backgroundColor: COLORS.PAPER,
              border: `4px solid ${COLORS.LIME}`,
              padding: 14,
              transform: `scale(${ctaSpring})`,
              overflow: 'hidden',
            }}
          >
            <SafeMediaAsset
              srcPath={ASSET_PATHS.LOGO_SANTA}
              fallbackLabel="GGSSIH"
              fallbackYear="2027"
              preserveColor={true}
              objectFit="contain"
            />
          </div>

          <Tag background={COLORS.CARD_DARK} color={COLORS.LIME} fontSize={14}>
            Concurso oficial de diseño de insignia • CAMVER 2027
          </Tag>

          {/* Main CTA Pill with decorative square in top-right corner */}
          <div
            style={{
              position: 'relative',
              transform: `scale(${interpolate(ctaSpring, [0, 1], [0.88, 1])})`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: -12,
                right: -12,
                width: 22,
                height: 22,
                backgroundColor: COLORS.PAPER,
                border: `3px solid ${COLORS.INK}`,
                zIndex: 2,
              }}
            />
            <Pill
              background={COLORS.LIME}
              color={COLORS.INK}
              style={{
                padding: layout.isPortrait ? '18px 30px' : '22px 52px',
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: layout.isPortrait ? 28 : 44,
                  lineHeight: 0.95,
                  letterSpacing: '-0.04em',
                  color: COLORS.INK,
                  textTransform: 'uppercase',
                }}
              >
                ENVIAR MI INSIGNIA AHORA
              </span>
            </Pill>
          </div>

          {/* Bloque destacado de votación y URL oficial: alta visibilidad y legibilidad */}
          <div
            style={{
              backgroundColor: COLORS.CARD_DARK,
              border: `3px solid ${COLORS.LIME}`,
              borderRadius: 8,
              padding: layout.isPortrait ? '10px 22px' : '14px 38px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              boxShadow: '0 8px 30px rgba(0,0,0,0.7)',
            }}
          >
            <span
              style={{
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: layout.isPortrait ? 12 : 14,
                letterSpacing: '0.14em',
                color: COLORS.LIME,
                textTransform: 'uppercase',
              }}
            >
              VOTA Y PARTICIPA EN LÍNEA:
            </span>
            <span
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: DISPLAY_WEIGHT,
                fontSize: layout.isPortrait ? 22 : 30,
                letterSpacing: '-0.02em',
                color: COLORS.PAPER,
                textTransform: 'lowercase',
              }}
            >
              concurso-insignia-ggssih.netlify.app
            </span>
          </div>
        </AbsoluteFill>
      )}

      <SwissHudOverlay
        theme="dark"
        topLeftText="CIERRE // CAMVER 2027"
        topRightText="GGSSIH • CONCURSO OFICIAL"
        bottomLeftText="CONCURSO-INSIGNIA-GGSSIH.NETLIFY.APP"
        counterValue="2027"
      />
    </AbsoluteFill>
  );
};
