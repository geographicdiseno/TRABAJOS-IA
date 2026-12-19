import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { INVITACION_PHRASES } from '../../config/invitacionTiming';
import { PORTAL_URL, WILLY_STICKER_FILE, WILLY_WINK_FILE } from '../insigniasData';
import { CITRICO, INVITACION_FONTS, getInvitacionLayout } from '../invitacionTheme';
import { EditorialPill, SummerShapes, ZBottomBar, ZTopBar } from '../InvitacionUI';

const SPARK_COLORS = [CITRICO.LIME, CITRICO.CORAL, CITRICO.SUN] as const;

const Sparkle: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: 'block' }}>
    <path
      d="M12 0 C12.8 7 17 11.2 24 12 C17 12.8 12.8 17 12 24 C11.2 17 7 12.8 0 12 C7 11.2 11.2 7 12 0 Z"
      fill={color}
      stroke={CITRICO.INK}
      strokeWidth={1.1}
      strokeLinejoin="round"
    />
  </svg>
);

export const Scene05_CierreWebWilly: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const layout = getInvitacionLayout(width, height);

  const headlinePop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 185 },
  });
  const urlPop = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 12, stiffness: 200 },
  });
  const willyPop = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 11, stiffness: 150 },
  });
  const cardPop = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  // Guiño: coincide con la frase final "¡Te esperamos!"
  const winkStart = (INVITACION_PHRASES.s5[1]?.startFrame ?? 177) - 2;
  const winkHold = 20;
  const winkIn = interpolate(frame, [winkStart, winkStart + 2], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const winkOut = interpolate(frame, [winkStart + winkHold, winkStart + winkHold + 3], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const winkAmount = Math.min(winkIn, winkOut === 1 ? 1 : winkOut);
  const winkActive = frame >= winkStart && frame <= winkStart + winkHold + 3;
  const winkPulse = winkActive
    ? 1 + 0.045 * Math.sin(((frame - winkStart) / (winkHold + 3)) * Math.PI)
    : 1;

  const willyBob = Math.sin(frame * 0.13) * 8;
  const willyTilt = Math.sin(frame * 0.1) * 2.4 + (winkActive ? -2.2 : 0);

  // Barrido luminoso sobre la barra lima de la URL
  const shimmerPos = ((frame * 2.6) % 160) - 30;

  const urlCard = (compact: boolean) => (
    <div
      style={{
        width: '100%',
        padding: compact ? '12px 20px 14px' : '24px 28px',
        borderRadius: 24,
        backgroundColor: CITRICO.WHITE,
        border: `4px solid ${CITRICO.INK}`,
        boxShadow: `8px 8px 0 ${CITRICO.INK}`,
        transform: `scale(${interpolate(urlPop, [0, 1], [0.92, 1])})`,
        opacity: interpolate(urlPop, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' }),
      }}
    >
      <div
        style={{
          fontFamily: INVITACION_FONTS.MONO,
          fontWeight: 700,
          fontSize: compact ? 18 : 21,
          color: CITRICO.BLUE,
          letterSpacing: '0.06em',
          marginBottom: compact ? 8 : 12,
        }}
      >
        PÁGINA OFICIAL DE VOTACIONES
      </div>

      {/* Barra lima brillante: la URL se lee al 100% (sin fondo oscuro) */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: compact ? '12px 16px' : '20px 22px',
          borderRadius: 16,
          backgroundColor: CITRICO.LIME,
          border: `3.5px solid ${CITRICO.INK}`,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${shimmerPos}%`,
            width: '28%',
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 100%)',
            transform: 'skewX(-18deg)',
            pointerEvents: 'none',
          }}
        />
        <span
          style={{
            position: 'relative',
            zIndex: 2,
            fontFamily: INVITACION_FONTS.MONO,
            fontWeight: 700,
            fontSize: layout.isPortrait ? 33 : 35,
            color: CITRICO.INK,
            letterSpacing: '-0.02em',
          }}
        >
          {PORTAL_URL}
        </span>
      </div>
    </div>
  );

  // Willy protagonista: dos sprites idénticos (ojos abiertos / guiño) cambiados en el frame exacto
  const willy = (size: number, style: React.CSSProperties) => (
    <div
      style={{
        position: 'absolute',
        width: size,
        height: size,
        zIndex: 12,
        transform: `translateY(${interpolate(willyPop, [0, 1], [90, 0]) + willyBob}px) scale(${
          interpolate(willyPop, [0, 1], [0.7, 1]) * winkPulse
        }) rotate(${willyTilt}deg)`,
        transformOrigin: '50% 92%',
        opacity: interpolate(willyPop, [0, 0.2], [0, 1], { extrapolateRight: 'clamp' }),
        filter: 'drop-shadow(0 18px 22px rgba(18,24,38,0.28))',
        ...style,
      }}
    >
      <Img
        src={staticFile(WILLY_STICKER_FILE)}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
      />
      <Img
        src={staticFile(WILLY_WINK_FILE)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          opacity: winkAmount,
        }}
      />
      {/* Destellos del guiño */}
      {winkActive &&
        [
          { x: 0.21, y: 0.14, s: 0.08, d: 0, c: 0 },
          { x: 0.27, y: 0.06, s: 0.058, d: 2, c: 1 },
          { x: 0.14, y: 0.24, s: 0.052, d: 4, c: 2 },
        ].map((sp, i) => {
          const t = Math.max(0, frame - winkStart - sp.d);
          const pop = spring({ frame: t, fps, config: { damping: 9, stiffness: 260 } });
          const fade = interpolate(t, [winkHold - 4, winkHold + 3], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${sp.x * 100}%`,
                top: `${sp.y * 100}%`,
                transform: `scale(${pop}) rotate(${t * 6}deg)`,
                opacity: fade,
              }}
            >
              <Sparkle size={size * sp.s} color={SPARK_COLORS[sp.c]} />
            </div>
          );
        })}
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: CITRICO.BG, overflow: 'hidden' }}>
      <SummerShapes accentA={CITRICO.BG_LIME} accentB={CITRICO.BG_SKY} />

      <ZTopBar
        layout={layout}
        rightText="¡PARTICIPA HOY!"
        rightBg={CITRICO.CORAL}
        rightFg={CITRICO.WHITE}
      />

      {layout.isPortrait ? (
        <>
          {/* Titular + URL luminosa */}
          <div
            style={{
              position: 'absolute',
              top: 215,
              left: layout.padX,
              right: layout.padX,
              display: 'flex',
              flexDirection: 'column',
              gap: 26,
              zIndex: 10,
            }}
          >
            <div
              style={{
                transform: `translateY(${interpolate(headlinePop, [0, 1], [24, 0])}px)`,
                opacity: interpolate(headlinePop, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' }),
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: 80,
                lineHeight: 0.98,
                letterSpacing: '-0.03em',
                color: CITRICO.INK,
              }}
            >
              INGRESA A LA PÁGINA,
              <br />
              <span style={{ color: CITRICO.CORAL }}>SUBE LA TUYA</span> Y{' '}
              <span style={{ color: CITRICO.BLUE }}>VOTA</span>
            </div>
            {urlCard(false)}
          </div>

          {/* Willy gigante, protagonista del cierre */}
          {willy(980, { left: -45, top: 665 })}

          {/* Globo de invitación a la derecha de Willy */}
          <div
            style={{
              position: 'absolute',
              right: 54,
              top: 1210,
              width: 345,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 16,
              zIndex: 14,
              transform: `translateY(${interpolate(cardPop, [0, 1], [30, 0])}px) scale(${interpolate(
                cardPop,
                [0, 1],
                [0.9, 1]
              )})`,
              opacity: interpolate(cardPop, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' }),
            }}
          >
            <EditorialPill
              text="¡TE ESPERAMOS!"
              bg={CITRICO.CORAL}
              fg={CITRICO.WHITE}
              fontSize={26}
              shadow
            />
            <div
              style={{
                padding: '22px 24px',
                borderRadius: 26,
                backgroundColor: CITRICO.BG_SKY,
                border: `4px solid ${CITRICO.INK}`,
                boxShadow: `7px 7px 0 ${CITRICO.INK}`,
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: 40,
                lineHeight: 1.08,
                color: CITRICO.INK,
              }}
            >
              ¡Sube la tuya o elige tu <span style={{ color: CITRICO.BLUE }}>favorita!</span>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Titular + URL luminosa */}
          <div
            style={{
              position: 'absolute',
              top: 120,
              left: layout.padX,
              right: layout.padX,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              zIndex: 10,
            }}
          >
            <div
              style={{
                transform: `translateY(${interpolate(headlinePop, [0, 1], [20, 0])}px)`,
                opacity: interpolate(headlinePop, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' }),
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: 54,
                lineHeight: 0.96,
                letterSpacing: '-0.03em',
                color: CITRICO.INK,
              }}
            >
              INGRESA A LA PÁGINA,{' '}
              <span style={{ color: CITRICO.CORAL }}>SUBE LA TUYA</span> Y{' '}
              <span style={{ color: CITRICO.BLUE }}>VOTA</span>
            </div>
            {urlCard(true)}
          </div>

          {/* Willy gigante, protagonista del cierre sin tapar la URL */}
          {willy(640, { left: 20, top: 398 })}

          {/* Tarjeta de invitación a la derecha de Willy */}
          <div
            style={{
              position: 'absolute',
              right: layout.padX,
              top: 530,
              width: 385,
              zIndex: 14,
              padding: '22px 24px',
              borderRadius: 22,
              backgroundColor: CITRICO.BG_SKY,
              border: `4px solid ${CITRICO.INK}`,
              boxShadow: `7px 7px 0 ${CITRICO.INK}`,
              transform: `translateY(${interpolate(cardPop, [0, 1], [30, 0])}px) scale(${interpolate(
                cardPop,
                [0, 1],
                [0.9, 1]
              )})`,
              opacity: interpolate(cardPop, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' }),
            }}
          >
            <EditorialPill
              text="¡TE ESPERAMOS!"
              bg={CITRICO.CORAL}
              fg={CITRICO.WHITE}
              fontSize={21}
              style={{ marginBottom: 14 }}
            />
            <div
              style={{
                fontFamily: INVITACION_FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: 36,
                lineHeight: 1.1,
                color: CITRICO.INK,
              }}
            >
              Sé parte de esta historia en <span style={{ color: CITRICO.BLUE }}>CAMVER 2027</span>
            </div>
          </div>
        </>
      )}

      <ZBottomBar
        layout={layout}
        leftNode={
          layout.isPortrait ? (
            <span
              style={{
                fontFamily: INVITACION_FONTS.MONO,
                fontWeight: 700,
                fontSize: 22,
                color: CITRICO.MUTED,
              }}
            >
              SE VIENE CAMVER 2027
            </span>
          ) : undefined
        }
        ctaText="ELIGE TU FAVORITA"
        ctaBg={CITRICO.BLUE}
        ctaFg={CITRICO.WHITE}
        diagonalArrow
        pulse
      />
    </AbsoluteFill>
  );
};
