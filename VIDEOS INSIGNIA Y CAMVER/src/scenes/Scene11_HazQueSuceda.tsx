import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ASSET_PATHS, COLORS, DISPLAY_WEIGHT, FONTS, getLayoutMetrics } from '../config/theme';
import { SafeMediaAsset } from '../components/SafeMediaAsset';
import { SwissHudOverlay } from '../components/SwissHudOverlay';
import { HBlur, Tag } from '../components/ui';

export const Scene11_HazQueSuceda: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const layout = getLayoutMetrics(width, height);

  const isPhase1A = frame < 10;
  const isPhase1B = frame >= 10 && frame < 18;
  const isPhase1C = frame >= 18 && frame < 30;
  const isPhase2 = frame >= 30;

  // Phase 1B horizontal whip transition
  const wipeX = interpolate(frame, [10, 18], [-width, 0], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wipeBlur = interpolate(frame, [10, 14, 18], [40, 28, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Phase 2 background toggle every 8 frames
  const phase2BgStep = Math.floor((frame - 30) / 8) % 2;
  const logoScale = interpolate(frame, [30, 44], [0.65, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isPhase1A
          ? COLORS.PAPER
          : isPhase2 && phase2BgStep === 0
            ? COLORS.CARD_LIGHT
            : COLORS.INK,
        overflow: 'hidden',
      }}
    >
      {/* PHASE 1A (0-10): "haz que las cosas sucedan" on #F8F8F8 */}
      {isPhase1A && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: 48,
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={15}>
            Participa en CAMVER 2027
          </Tag>
          <div
            style={{
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: layout.isPortrait ? 76 : 120,
              lineHeight: 0.9,
              letterSpacing: '-0.05em',
              color: COLORS.INK,
              textAlign: 'center',
              textTransform: 'lowercase',
              maxWidth: 1400,
            }}
          >
            haz que las{' '}
            <span
              style={{
                backgroundColor: COLORS.LIME,
                padding: '0 18px',
                borderRadius: 5,
              }}
            >
              cosas
            </span>{' '}
            sucedan.
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 1B (10-18): Horizontal whip transition in #B4F556 and #151515 */}
      {isPhase1B && (
        <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
          <HBlur stdDev={wipeBlur} style={{ width: '100%', height: '100%' }}>
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                transform: `translateX(${wipeX}px)`,
              }}
            >
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: '100%',
                    backgroundColor: idx % 2 === 0 ? COLORS.LIME : COLORS.INK,
                    transform: 'skewX(-14deg) scaleX(1.2)',
                  }}
                />
              ))}
            </div>
          </HBlur>
        </AbsoluteFill>
      )}

      {/* PHASE 1C (18-30): Stacked "SUBE TU / DISEÑO" on the left */}
      {isPhase1C && (
        <AbsoluteFill
          style={{
            backgroundColor: COLORS.INK,
            justifyContent: 'center',
            paddingLeft: layout.isPortrait ? 56 : 140,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={14}>
                Formulario de envío abierto
              </Tag>
            </div>
            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: DISPLAY_WEIGHT,
                fontSize: layout.isPortrait ? 112 : 185,
                lineHeight: 0.84,
                letterSpacing: '-0.05em',
                color: COLORS.PAPER,
                textTransform: 'uppercase',
              }}
            >
              SUBE TU
            </div>
            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: DISPLAY_WEIGHT,
                fontSize: layout.isPortrait ? 112 : 185,
                lineHeight: 0.84,
                letterSpacing: '-0.05em',
                color: COLORS.LIME,
                textTransform: 'uppercase',
              }}
            >
              DISEÑO
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* PHASE 2 (30-84): S, LOGO y I perfectamente centrados (sin rayas verdes en la I) */}
      {isPhase2 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {/* Banda central #1E1E1E con bordes lima */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              height: layout.isPortrait ? 600 : 460,
              backgroundColor: COLORS.CARD_DARK,
              borderTop: `4px solid ${COLORS.LIME}`,
              borderBottom: `4px solid ${COLORS.LIME}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {/* Mitad Izquierda: Letra 'S' centrada entre el borde izquierdo y el logo */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                width: '50%',
                height: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                paddingRight: layout.isPortrait ? 170 : 210,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: layout.isPortrait ? 260 : 390,
                  lineHeight: 0.78,
                  color: COLORS.LIME,
                  letterSpacing: '-0.06em',
                  userSelect: 'none',
                  display: 'inline-block',
                }}
              >
                S
              </span>
            </div>

            {/* Mitad Derecha: Letra 'I' centrada simétricamente entre el logo y el borde derecho */}
            <div
              style={{
                position: 'absolute',
                right: 0,
                width: '50%',
                height: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                paddingLeft: layout.isPortrait ? 170 : 210,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: layout.isPortrait ? 260 : 390,
                  lineHeight: 0.78,
                  color: COLORS.PAPER,
                  letterSpacing: '-0.06em',
                  userSelect: 'none',
                  display: 'inline-block',
                }}
              >
                I
              </span>
            </div>

            {/* Círculo del Logo GGSSIH: EXACTAMENTE EN EL CENTRO ABSOLUTO (50% X, 50% Y) */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 10,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: layout.isPortrait ? 310 : 360,
                  height: layout.isPortrait ? 310 : 360,
                  borderRadius: '50%',
                  backgroundColor: COLORS.PAPER,
                  border: `8px solid ${COLORS.LIME}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 24,
                  transform: `scale(${logoScale})`,
                  boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
                  overflow: 'hidden',
                }}
              >
                <SafeMediaAsset
                  srcPath={ASSET_PATHS.LOGO_SANTA}
                  fallbackLabel="SANTA ISABEL DE HUNGRÍA"
                  fallbackYear="GGSSIH"
                  preserveColor={true}
                  objectFit="contain"
                />
              </div>
            </div>
          </div>

          {/* Etiqueta inferior centrada */}
          <div
            style={{
              position: 'absolute',
              bottom: layout.isPortrait ? 200 : 76,
              left: '50%',
              transform: 'translateX(-50%)',
            }}
          >
            <Tag background={COLORS.LIME} color={COLORS.INK} fontSize={15}>
              Grupo Guías y Scouts Santa Isabel de Hungría
            </Tag>
          </div>
        </AbsoluteFill>
      )}

      <SwissHudOverlay
        theme={isPhase1A || (isPhase2 && phase2BgStep === 0) ? 'light' : 'dark'}
        topLeftText="ACCIÓN // SUBE TU PROPUESTA"
        topRightText="GRUPO SANTA ISABEL DE HUNGRÍA"
        bottomLeftText="CAMVER 2027 • OFICIAL"
        counterValue="2027"
      />
    </AbsoluteFill>
  );
};
