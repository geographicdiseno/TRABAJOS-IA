import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
} from 'remotion';
import { WILLY3D_ASSETS, WILLY3D_COLORS, WILLY3D_FONTS } from './willy3dAssets';

interface ClosingOverlayProps {
  /** Local frame starting at 0 when the closing reveal begins */
  readonly localFrame: number;
  readonly fps: number;
  readonly isPortrait: boolean;
}

/**
 * Cierre cinematográfico:
 *   - En 9:16: Aprovecha el espacio oscuro superior del taller para «Se viene nuestro campamento...»
 *     y la mesa de madera inferior para CAMVER 2027 + Logo Santa Isabel, dejando la habitación diorama limpia al centro.
 *   - En 1:1: Aplica un degradado cálido superior e inferior de alto contraste para enmarcar el mensaje y el cierre
 *     sin tapar a Willy tecleando en su PC años 2000.
 */
export const ClosingOverlay: React.FC<ClosingOverlayProps> = ({
  localFrame,
  fps,
  isPortrait,
}) => {
  if (localFrame < 0) {
    return null;
  }

  const scrimAlpha = interpolate(localFrame, [0, 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const headlineSpring = spring({
    frame: Math.max(0, localFrame - 6),
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const brandSpring = spring({
    frame: Math.max(0, localFrame - 24),
    fps,
    config: { damping: 15, stiffness: 135 },
  });

  const logoSpring = spring({
    frame: Math.max(0, localFrame - 30),
    fps,
    config: { damping: 13, stiffness: 145 },
  });

  const headlineY = interpolate(headlineSpring, [0, 1], [28, 0]);
  const headlineOpacity = interpolate(localFrame, [6, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const brandY = interpolate(brandSpring, [0, 1], [26, 0]);
  const brandOpacity = interpolate(localFrame, [24, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const logoScale = interpolate(logoSpring, [0, 1], [0.76, 1]);
  const logoOpacity = interpolate(localFrame, [28, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Gentle fairy-dust shimmer on closing
  const shimmer = 0.88 + Math.sin(localFrame * 0.14) * 0.12;

  if (isPortrait) {
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {/* Warm studio top & bottom depth gradients leaving the diorama room crystal clear in the center */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: scrimAlpha,
            background:
              'linear-gradient(180deg, rgba(16, 10, 6, 0.86) 0%, rgba(16, 10, 6, 0.64) 24%, rgba(16, 10, 6, 0.04) 34%, rgba(16, 10, 6, 0.0) 64%, rgba(16, 10, 6, 0.72) 76%, rgba(16, 10, 6, 0.92) 100%)',
          }}
        />

        {/* Top band: "Se viene nuestro campamento..." */}
        <div
          style={{
            position: 'absolute',
            top: 122,
            left: 64,
            right: 64,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            opacity: headlineOpacity,
            transform: `translateY(${headlineY}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 20px',
              borderRadius: 999,
              backgroundColor: 'rgba(252, 211, 77, 0.16)',
              border: '1px solid rgba(252, 211, 77, 0.42)',
              marginBottom: 22,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: WILLY3D_COLORS.GOLD,
                boxShadow: `0 0 10px ${WILLY3D_COLORS.GOLD}`,
                opacity: shimmer,
              }}
            />
            <span
              style={{
                fontFamily: WILLY3D_FONTS.MONO,
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: '0.14em',
                color: WILLY3D_COLORS.GOLD,
              }}
            >
              PRÓXIMAMENTE
            </span>
          </div>

          <div
            style={{
              fontFamily: WILLY3D_FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: 74,
              lineHeight: 1.08,
              letterSpacing: '-0.025em',
              color: WILLY3D_COLORS.CREAM,
              textShadow:
                '0 4px 24px rgba(0, 0, 0, 0.78), 0 2px 6px rgba(0, 0, 0, 0.65)',
            }}
          >
            Se viene nuestro
            <br />
            <span style={{ color: WILLY3D_COLORS.GOLD }}>campamento...</span>
          </div>
        </div>

        {/* Bottom band (over studio wooden table): Logo Santa Isabel + CAMVER 2027 */}
        <div
          style={{
            position: 'absolute',
            bottom: 132,
            left: 56,
            right: 56,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 28,
              padding: '22px 34px',
              borderRadius: 28,
              backgroundColor: 'rgba(26, 18, 11, 0.78)',
              border: '1.5px solid rgba(252, 211, 77, 0.34)',
              boxShadow:
                '0 18px 44px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 248, 235, 0.14)',
              opacity: brandOpacity,
              transform: `translateY(${brandY}px)`,
            }}
          >
            <div
              style={{
                width: 122,
                height: 122,
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: '3px solid rgba(252, 211, 77, 0.85)',
                boxShadow: '0 8px 22px rgba(0, 0, 0, 0.45)',
                padding: 7,
                boxSizing: 'border-box',
                flexShrink: 0,
                opacity: logoOpacity,
                transform: `scale(${logoScale})`,
              }}
            >
              <Img
                src={staticFile(WILLY3D_ASSETS.LOGO_SANTA)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div
                style={{
                  fontFamily: WILLY3D_FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: 72,
                  lineHeight: 0.98,
                  letterSpacing: '-0.03em',
                  color: WILLY3D_COLORS.CREAM,
                }}
              >
                CAMVER{' '}
                <span style={{ color: WILLY3D_COLORS.GOLD }}>2027</span>
              </div>
              <div
                style={{
                  fontFamily: WILLY3D_FONTS.BODY,
                  fontWeight: 600,
                  fontSize: 21,
                  letterSpacing: '0.08em',
                  color: 'rgba(255, 248, 235, 0.84)',
                  textTransform: 'uppercase',
                }}
              >
                Grupo Santa Isabel de Hungría
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // 1:1 Square layout (1080x1080) — frames top title & bottom CAMVER+Logo while keeping room center clearly visible
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: scrimAlpha,
          background:
            'linear-gradient(180deg, rgba(16, 10, 6, 0.84) 0%, rgba(16, 10, 6, 0.56) 24%, rgba(16, 10, 6, 0.08) 42%, rgba(16, 10, 6, 0.10) 64%, rgba(16, 10, 6, 0.78) 82%, rgba(16, 10, 6, 0.92) 100%)',
        }}
      />

      {/* Top Headline */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 52,
          right: 52,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          opacity: headlineOpacity,
          transform: `translateY(${headlineY}px)`,
        }}
      >
        <div
          style={{
            fontFamily: WILLY3D_FONTS.DISPLAY,
            fontWeight: 800,
            fontSize: 60,
            lineHeight: 1.08,
            letterSpacing: '-0.025em',
            color: WILLY3D_COLORS.CREAM,
            textShadow:
              '0 4px 22px rgba(0, 0, 0, 0.82), 0 2px 6px rgba(0, 0, 0, 0.7)',
          }}
        >
          Se viene nuestro{' '}
          <span style={{ color: WILLY3D_COLORS.GOLD }}>campamento...</span>
        </div>
      </div>

      {/* Bottom Lockup: Logo Santa Isabel + CAMVER 2027 */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: 48,
          right: 48,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '16px 30px',
            borderRadius: 24,
            backgroundColor: 'rgba(26, 18, 11, 0.82)',
            border: '1.5px solid rgba(252, 211, 77, 0.36)',
            boxShadow:
              '0 14px 36px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 248, 235, 0.14)',
            opacity: brandOpacity,
            transform: `translateY(${brandY}px)`,
          }}
        >
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '3px solid rgba(252, 211, 77, 0.85)',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
              padding: 6,
              boxSizing: 'border-box',
              flexShrink: 0,
              opacity: logoOpacity,
              transform: `scale(${logoScale})`,
            }}
          >
            <Img
              src={staticFile(WILLY3D_ASSETS.LOGO_SANTA)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div
              style={{
                fontFamily: WILLY3D_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: 60,
                lineHeight: 0.98,
                letterSpacing: '-0.03em',
                color: WILLY3D_COLORS.CREAM,
              }}
            >
              CAMVER <span style={{ color: WILLY3D_COLORS.GOLD }}>2027</span>
            </div>
            <div
              style={{
                fontFamily: WILLY3D_FONTS.BODY,
                fontWeight: 600,
                fontSize: 18,
                letterSpacing: '0.08em',
                color: 'rgba(255, 248, 235, 0.86)',
                textTransform: 'uppercase',
              }}
            >
              Grupo Santa Isabel de Hungría
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
