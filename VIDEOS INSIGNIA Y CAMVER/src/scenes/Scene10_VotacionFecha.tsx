import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ASSET_PATHS, COLORS, DISPLAY_WEIGHT, FONTS, getLayoutMetrics } from '../config/theme';
import { KineticTextMask } from '../components/KineticTextMask';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { Pill, Tag } from '../components/ui';

export const Scene10_VotacionFecha: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const isPhase1 = frame < 26;
  const isPhase2 = frame >= 26 && frame < 52;
  const isPhase3 = frame >= 52;

  // Phase 1: INK that switches to CARD_LIGHT at frame 12
  const phase1Light = frame >= 12;

  // Phase 2: VOTA alternating video-mask and clean outer-border outline every 4 frames
  const votaStep = Math.floor((frame - 26) / 4) % 2;

  // Phase 3: Stacked "HASTA EL / 18 DE / DICIEMBRE." sliding & locking
  const isLocked = frame >= 68;
  const slideProgress = interpolate(frame, [52, 62], [1, 0], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bgColor = isPhase1
    ? phase1Light
      ? COLORS.CARD_LIGHT
      : COLORS.INK
    : isPhase2
      ? COLORS.INK
      : isLocked
        ? COLORS.PAPER
        : COLORS.INK;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        overflow: 'hidden',
      }}
    >
      {/* PHASE 1 (0-26): "e l i g e" in expanded tracking + Pill UI badge with check */}
      {isPhase1 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            gap: 32,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <Tag
              background={COLORS.LIME}
              color={COLORS.INK}
              fontSize={layout.isPortrait ? 13 : 15}
            >
              Votación popular de la comunidad
            </Tag>
            <div
              style={{
                backgroundColor: phase1Light ? COLORS.INK : COLORS.CARD_DARK,
                border: `2px solid ${COLORS.LIME}`,
                borderRadius: 6,
                padding: layout.isPortrait ? '6px 16px' : '8px 22px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: layout.isPortrait ? 11 : 13,
                  letterSpacing: '0.12em',
                  color: COLORS.LIME,
                  textTransform: 'uppercase',
                }}
              >
                VOTA EN:
              </span>
              <span
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: layout.isPortrait ? 13 : 16,
                  color: COLORS.PAPER,
                  letterSpacing: '0.04em',
                }}
              >
                concurso-insignia-ggssih.netlify.app
              </span>
            </div>
          </div>

          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: layout.isPortrait ? 78 : 132,
              color: phase1Light ? COLORS.INK : COLORS.PAPER,
              letterSpacing: '0.42em',
              textTransform: 'lowercase',
              paddingLeft: '0.42em',
            }}
          >
            elige
          </div>

          <div
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 600,
              fontSize: layout.isPortrait ? 17 : 22,
              color: phase1Light ? COLORS.INK : COLORS.MUTED,
              letterSpacing: '0.02em',
              textAlign: 'center',
              padding: '0 24px',
            }}
          >
            Elige tu favorita • Ayúdanos a elegir las insignias ganadoras
          </div>

          <Pill
            background={phase1Light ? COLORS.INK : COLORS.CARD_DARK}
            color={COLORS.PAPER}
            borderColor={COLORS.LIME}
            style={{
              padding: layout.isPortrait ? '14px 24px' : '16px 34px',
              transform: `scale(${frame >= 12 ? 1.05 : 0.96})`,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: COLORS.LIME,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: COLORS.INK,
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              ✓
            </div>
            <span
              style={{
                fontFamily: FONTS.HUD,
                fontWeight: 700,
                fontSize: layout.isPortrait ? 15 : 19,
                color: COLORS.PAPER,
                letterSpacing: '0.04em',
              }}
            >
              ¡Voto registrado!{' '}
              <span style={{ color: COLORS.LIME }}>1 voto por categoría</span>
            </span>
          </Pill>
        </AbsoluteFill>
      )}

      {/* PHASE 2 (26-52): Giant "VOTA" in video-mask & clean outer-border outline */}
      {isPhase2 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <KineticTextMask
            text="VOTA"
            mode={votaStep === 0 ? 'video-mask' : 'outline-only'}
            imageSrc={ASSET_PATHS.HERO_SCOUT}
            fontSize={layout.isPortrait ? 280 : 380}
            strokeColor={COLORS.LIME}
            strokeWidth={5}
          />
          <div
            style={{
              position: 'absolute',
              bottom: layout.isPortrait ? 220 : 90,
            }}
          >
            <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={16}>
              1 voto por categoría • Selección pública
            </Tag>
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 3 (52-84): Stacked "HASTA EL / 18 DE / DICIEMBRE." */}
      {isPhase3 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            gap: layout.isPortrait ? 14 : 18,
            padding: 36,
          }}
        >
          <div style={{ marginBottom: 6 }}>
            <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={15}>
              Fechas clave • Cierre de recepción
            </Tag>
          </div>

          {[
            {
              text: 'HASTA EL',
              bg: isLocked ? COLORS.INK : COLORS.CARD_DARK,
              fg: isLocked ? COLORS.PAPER : COLORS.LIME,
              dir: -1,
            },
            {
              text: '18 DE',
              bg: COLORS.LIME,
              fg: COLORS.INK,
              dir: 1,
            },
            {
              text: 'DICIEMBRE.',
              bg: isLocked ? COLORS.INK : COLORS.PAPER,
              fg: isLocked ? COLORS.LIME : COLORS.INK,
              dir: -1,
            },
          ].map((row, idx) => (
            <div
              key={row.text}
              style={{
                backgroundColor: row.bg,
                padding: layout.isPortrait ? '10px 24px' : '12px 44px',
                transform: `translateX(${row.dir * slideProgress * 180}px)`,
                border: `3px solid ${COLORS.INK}`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize:
                    idx === 1
                      ? layout.isPortrait
                        ? 116
                        : 168
                      : layout.isPortrait
                        ? 74
                        : 118,
                  lineHeight: 0.86,
                  letterSpacing: '-0.05em',
                  color: row.fg,
                  textTransform: 'uppercase',
                  display: 'block',
                  whiteSpace: 'nowrap',
                }}
              >
                {row.text}
              </span>
            </div>
          ))}
        </AbsoluteFill>
      )}

      <SwissHudOverlay
        theme={(isPhase1 && phase1Light) || (isPhase3 && isLocked) ? 'light' : 'dark'}
        topLeftText="VOTACIÓN // COMUNIDAD"
        topRightText="CIERRE: 18 DICIEMBRE"
        bottomLeftText="1 VOTO POR CATEGORÍA"
        counterValue="18"
      />
    </AbsoluteFill>
  );
};
