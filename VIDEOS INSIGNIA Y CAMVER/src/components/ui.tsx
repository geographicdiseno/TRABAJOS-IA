import React, { useId } from 'react';
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { STOMP_BEZIER } from '../config/beatMap';
import {
  BrandColorHex,
  COLORS,
  FONTS,
  RADIUS,
} from '../config/theme';

/* ------------------------------------------------------------------ */
/* Tag: etiqueta lima del sitio (.etiqueta-card: radius 5px, bold)     */
/* ------------------------------------------------------------------ */
export interface TagProps {
  readonly children: React.ReactNode;
  readonly background?: BrandColorHex;
  readonly color?: BrandColorHex;
  readonly fontSize?: number;
  readonly style?: React.CSSProperties;
}

export const Tag: React.FC<TagProps> = ({
  children,
  background = COLORS.LIME,
  color = COLORS.INK,
  fontSize = 14,
  style,
}) => (
  <div
    style={{
      display: 'inline-block',
      backgroundColor: background,
      color,
      fontFamily: FONTS.HUD,
      fontWeight: 700,
      fontSize,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      padding: '6px 12px',
      borderRadius: RADIUS.TAG,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/* Pill: botón tipo píldora del sitio (.btn-solido, radius 50px)       */
/* ------------------------------------------------------------------ */
export interface PillProps {
  readonly children: React.ReactNode;
  readonly background?: BrandColorHex;
  readonly color?: BrandColorHex;
  readonly borderColor?: BrandColorHex;
  readonly fontSize?: number;
  readonly style?: React.CSSProperties;
}

export const Pill: React.FC<PillProps> = ({
  children,
  background = COLORS.PAPER,
  color = COLORS.INK,
  borderColor,
  fontSize = 28,
  style,
}) => (
  <div
    style={{
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      backgroundColor: background,
      color,
      border: borderColor ? `2px solid ${borderColor}` : 'none',
      fontFamily: FONTS.HUD,
      fontWeight: 700,
      fontSize,
      letterSpacing: '-0.01em',
      padding: '0.55em 1.5em',
      borderRadius: RADIUS.PILL,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/* HBlur: desenfoque direccional horizontal (ráfagas del video ref.)   */
/* ------------------------------------------------------------------ */
export interface HBlurProps {
  readonly stdDev: number;
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}

export const HBlur: React.FC<HBlurProps> = ({ stdDev, children, style }) => {
  const id = `hb-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const active = stdDev > 0.3;
  return (
    <div style={{ ...style, filter: active ? `url(#${id})` : 'none' }}>
      <svg
        width={0}
        height={0}
        style={{ position: 'absolute', pointerEvents: 'none' }}
      >
        <filter id={id} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={`${stdDev} 0`} />
        </filter>
      </svg>
      {children}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* IrisReveal: revelado circular blando (apertura del video ref.)      */
/* ------------------------------------------------------------------ */
export interface IrisRevealProps {
  readonly color: BrandColorHex;
  readonly startFrame?: number;
  readonly durationInFrames?: number;
  readonly originX?: string;
  readonly originY?: string;
  readonly feather?: number;
}

export const IrisReveal: React.FC<IrisRevealProps> = ({
  color,
  startFrame = 0,
  durationInFrames = 9,
  originX = '50%',
  originY = '50%',
  feather = 160,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const maxRadius = Math.hypot(width, height) + feather;
  const radius = interpolate(
    frame,
    [startFrame, startFrame + durationInFrames],
    [0, maxRadius],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: STOMP_BEZIER,
    }
  );
  const mask = `radial-gradient(circle at ${originX} ${originY}, #000 ${Math.max(
    0,
    radius - feather
  )}px, transparent ${radius}px)`;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: color,
        WebkitMaskImage: mask,
        maskImage: mask,
      }}
    />
  );
};

/* ------------------------------------------------------------------ */
/* CleanOutlineText: calado estilo "5C" aplicado SOLAMENTE a los      */
/* bordes exteriores de la letra (interior 100% hueco y sin líneas    */
/* internas de superposición en V, A, N, M)                           */
/* ------------------------------------------------------------------ */
export interface CleanOutlineTextProps {
  readonly lines: readonly string[];
  readonly fontSize: number;
  readonly strokeColor: BrandColorHex;
  readonly strokeWidth?: number;
  readonly lineHeight?: number;
  readonly letterSpacing?: string;
  readonly textAlign?: 'center' | 'left' | 'right';
  readonly fontFamily?: string;
  readonly fontWeight?: number;
  readonly textTransform?: 'uppercase' | 'lowercase' | 'none';
}

export const CleanOutlineText: React.FC<CleanOutlineTextProps> = ({
  lines,
  fontSize,
  strokeColor,
  strokeWidth = 5,
  lineHeight = 0.84,
  letterSpacing = '-0.05em',
  textAlign = 'center',
  fontFamily = FONTS.DISPLAY,
  fontWeight = 800,
  textTransform = 'uppercase',
}) => {
  const { width, height } = useVideoConfig();
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const maskId = `clean-outline-${rawId}`;

  const lineGap = fontSize * lineHeight;
  const totalBlockHeight = (lines.length - 1) * lineGap;
  const startY = height * 0.5 - totalBlockHeight * 0.5;

  const anchorX =
    textAlign === 'left'
      ? width * 0.06
      : textAlign === 'right'
        ? width * 0.94
        : width * 0.5;

  const textAnchor =
    textAlign === 'left'
      ? 'start'
      : textAlign === 'right'
        ? 'end'
        : 'middle';

  const sharedStyle: React.CSSProperties = {
    fontFamily,
    fontWeight,
    fontSize,
    letterSpacing,
    textTransform,
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <mask id={maskId}>
          <rect x={0} y={0} width={width} height={height} fill="black" />
          {/* Capa exterior expandida */}
          {lines.map((line, idx) => (
            <text
              key={`out-${line}-${idx}`}
              x={anchorX}
              y={startY + idx * lineGap}
              textAnchor={textAnchor}
              dominantBaseline="central"
              fill="white"
              stroke="white"
              strokeWidth={strokeWidth * 2}
              strokeLinejoin="round"
              style={sharedStyle}
            >
              {line}
            </text>
          ))}
          {/* Capa interior que vacía el cuerpo y borra los cruces internos de Syne */}
          {lines.map((line, idx) => (
            <text
              key={`in-${line}-${idx}`}
              x={anchorX}
              y={startY + idx * lineGap}
              textAnchor={textAnchor}
              dominantBaseline="central"
              fill="black"
              stroke="none"
              style={sharedStyle}
            >
              {line}
            </text>
          ))}
        </mask>
      </defs>

      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={strokeColor}
        mask={`url(#${maskId})`}
      />
    </svg>
  );
};

/* ------------------------------------------------------------------ */
/* Ticker: banda de texto repetido que se desplaza                     */
/* ------------------------------------------------------------------ */
export interface TickerProps {
  readonly text: string;
  readonly fontSize: number;
  readonly color: BrandColorHex;
  readonly outline?: boolean;
  readonly speed?: number;
  readonly reverse?: boolean;
  readonly offset?: number;
  readonly blurPx?: number;
  readonly fontFamily?: string;
}

export const Ticker: React.FC<TickerProps> = ({
  text,
  fontSize,
  color,
  outline = false,
  speed = 8,
  reverse = false,
  offset = 0,
  blurPx = 0,
  fontFamily = FONTS.HUD,
}) => {
  const frame = useCurrentFrame();
  const shift = reverse ? offset + frame * speed : offset - frame * speed;
  return (
    <HBlur stdDev={blurPx} style={{ overflow: 'hidden', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          whiteSpace: 'nowrap',
          transform: `translateX(${shift}px)`,
          fontFamily,
          fontWeight: 800,
          fontSize,
          lineHeight: 1,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: outline ? 'transparent' : color,
          WebkitTextStroke: outline ? `1.5px ${color}` : '0px transparent',
        }}
      >
        {Array.from({ length: 14 }, (_, i) => (
          <span key={`tk-${i}`} style={{ paddingRight: '0.9em' }}>
            {text}
          </span>
        ))}
      </div>
    </HBlur>
  );
};

