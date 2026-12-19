import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CITRICO, INVITACION_FONTS, InvitacionLayout } from './invitacionTheme';

export const ArrowIcon: React.FC<{ color?: string; size?: number; diagonal?: boolean }> = ({
  color = CITRICO.INK,
  size = 24,
  diagonal = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    style={{ display: 'block', flexShrink: 0 }}
  >
    {diagonal ? (
      <path
        d="M7 17L17 7M17 7H9M17 7V15"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ) : (
      <path
        d="M5 12H19M19 12L13 6M19 12L13 18"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

export const EditorialPill: React.FC<{
  text: string;
  bg?: string;
  fg?: string;
  borderColor?: string;
  fontSize?: number;
  mono?: boolean;
  shadow?: boolean;
  style?: React.CSSProperties;
}> = ({
  text,
  bg = CITRICO.INK,
  fg = CITRICO.LIME,
  borderColor = CITRICO.INK,
  fontSize = 24,
  mono = false,
  shadow = false,
  style,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: `${Math.round(fontSize * 0.42)}px ${Math.round(fontSize * 0.9)}px`,
      borderRadius: 999,
      backgroundColor: bg,
      color: fg,
      border: `3px solid ${borderColor}`,
      boxShadow: shadow ? `5px 5px 0 ${CITRICO.INK}` : undefined,
      fontFamily: mono ? INVITACION_FONTS.MONO : INVITACION_FONTS.BODY,
      fontWeight: 800,
      fontSize,
      lineHeight: 1,
      letterSpacing: mono ? '0.02em' : '0.04em',
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {text}
  </div>
);

/**
 * Z1 (Arriba Izquierda) + Z2 (Arriba Derecha) del Patrón Z.
 */
export const ZTopBar: React.FC<{
  layout: InvitacionLayout;
  leftText?: string;
  leftBg?: string;
  leftFg?: string;
  rightText: string;
  rightBg?: string;
  rightFg?: string;
  rightBorder?: string;
  rightMono?: boolean;
  enterFrame?: number;
}> = ({
  layout,
  leftText = 'CAMVER 2027',
  leftBg = CITRICO.INK,
  leftFg = CITRICO.LIME,
  rightText,
  rightBg = CITRICO.CORAL,
  rightFg = CITRICO.WHITE,
  rightBorder = CITRICO.INK,
  rightMono = false,
  enterFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, frame - enterFrame),
    fps,
    config: { damping: 14, stiffness: 200 },
  });
  const fs = layout.isPortrait ? 24 : 22;

  return (
    <div
      style={{
        position: 'absolute',
        top: layout.padTop,
        left: layout.padX,
        right: layout.padX,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        zIndex: 20,
        transform: `translateY(${interpolate(pop, [0, 1], [-18, 0])}px)`,
        opacity: interpolate(pop, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' }),
      }}
    >
      <EditorialPill text={leftText} bg={leftBg} fg={leftFg} fontSize={fs} shadow />
      <EditorialPill
        text={rightText}
        bg={rightBg}
        fg={rightFg}
        borderColor={rightBorder}
        fontSize={fs}
        mono={rightMono}
        shadow
      />
    </div>
  );
};

/**
 * Ancla inferior izquierda + Z4 Terminal (Abajo Derecha) del Patrón Z.
 */
export const ZBottomBar: React.FC<{
  layout: InvitacionLayout;
  leftNode?: React.ReactNode;
  ctaText: string;
  ctaBg?: string;
  ctaFg?: string;
  diagonalArrow?: boolean;
  pulse?: boolean;
}> = ({
  layout,
  leftNode,
  ctaText,
  ctaBg = CITRICO.INK,
  ctaFg = CITRICO.LIME,
  diagonalArrow = false,
  pulse = false,
}) => {
  const frame = useCurrentFrame();
  const scalePulse = pulse ? 1 + Math.sin(frame * 0.22) * 0.032 : 1;
  const fs = layout.isPortrait ? 24 : 23;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: layout.padBottom,
        left: layout.padX,
        right: layout.padX,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 16,
        zIndex: 20,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>{leftNode}</div>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          padding: `${Math.round(fs * 0.56)}px ${Math.round(fs * 1.1)}px`,
          borderRadius: 999,
          backgroundColor: ctaBg,
          color: ctaFg,
          border: `3.5px solid ${CITRICO.INK}`,
          boxShadow: `6px 6px 0 ${CITRICO.INK}`,
          fontFamily: INVITACION_FONTS.DISPLAY,
          fontWeight: 800,
          fontSize: fs,
          lineHeight: 1,
          whiteSpace: 'nowrap',
          transform: `scale(${scalePulse})`,
        }}
      >
        <span>{ctaText}</span>
        <ArrowIcon color={ctaFg} size={fs} diagonal={diagonalArrow} />
      </div>
    </div>
  );
};

/**
 * Formas gráficas veraniegas frescas y geométricas (anti-IA, limpias y dinámicas).
 */
export const SummerShapes: React.FC<{
  dark?: boolean;
  accentA?: string;
  accentB?: string;
}> = ({ dark = false, accentA = CITRICO.BG_LIME, accentB = CITRICO.BG_SKY }) => {
  const frame = useCurrentFrame();
  const drift1 = Math.sin(frame * 0.05) * 14;
  const drift2 = Math.cos(frame * 0.045) * 16;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -140 + drift1,
          right: -130,
          width: 480,
          height: 480,
          borderRadius: '50%',
          backgroundColor: accentA,
          opacity: dark ? 0.16 : 0.92,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -150 + drift2,
          left: -140,
          width: 440,
          height: 440,
          borderRadius: '50%',
          backgroundColor: accentB,
          opacity: dark ? 0.14 : 0.88,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '38%',
          right: -80,
          width: 220,
          height: 220,
          borderRadius: 48,
          transform: `rotate(${18 + Math.sin(frame * 0.04) * 5}deg)`,
          border: `4px solid ${dark ? 'rgba(180,245,86,0.22)' : 'rgba(18,24,38,0.07)'}`,
        }}
      />
    </div>
  );
};

/**
 * Etiqueta estilo máquina de escribir con revelado por caracter y cursor parpadeante.
 */
export const TypewriterPlate: React.FC<{
  text: string;
  localFrame: number;
  charsPerFrame?: number;
  fontSize?: number;
  maxWidth?: number | string;
}> = ({ text, localFrame, charsPerFrame = 2.4, fontSize = 34, maxWidth = '90%' }) => {
  const visibleCount = Math.min(text.length, Math.max(1, Math.floor(localFrame * charsPerFrame)));
  const shown = text.slice(0, visibleCount);
  const blink = Math.floor(localFrame / 4) % 2 === 0;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        maxWidth,
        padding: '14px 28px',
        borderRadius: 18,
        backgroundColor: CITRICO.WHITE,
        border: `4px solid ${CITRICO.INK}`,
        boxShadow: `7px 7px 0 ${CITRICO.INK}`,
        fontFamily: INVITACION_FONTS.MONO,
        fontWeight: 700,
        fontSize,
        lineHeight: 1.15,
        color: CITRICO.INK,
        textAlign: 'center',
      }}
    >
      <span>
        &gt; {shown}
        <span style={{ color: CITRICO.CORAL, opacity: blink ? 1 : 0.15 }}>_</span>
      </span>
    </div>
  );
};
