import React from 'react';
import { AbsoluteFill, Easing, Img, staticFile } from 'remotion';
import { ASSET_PATHS, COLORS, FONTS, RADIUS, REMOTE_BASE_URL } from '../config/theme';

export const PORTAL_DISPLAY_URL = REMOTE_BASE_URL.replace(/^https?:\/\//, '');
export const DEMO_EMAIL = 'tu.correo@ejemplo.com';

export const EASE_OUT_EXPO = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_SPRING_MODAL = Easing.bezier(0.34, 1.56, 0.64, 1);

export const VOTE_SURFACE = {
  MODAL_BG: 'rgba(28, 28, 28, 0.96)',
  MODAL_BORDER: 'rgba(255, 255, 255, 0.10)',
  INPUT_BG: 'rgba(255, 255, 255, 0.07)',
  INPUT_BORDER: 'rgba(255, 255, 255, 0.16)',
  ITEM_BG: 'rgba(255, 255, 255, 0.05)',
  ITEM_BORDER: 'rgba(255, 255, 255, 0.08)',
  TEXT_SUB: '#AAAAAA',
  TEXT_HINT: '#888888',
  CAT_AMANO: '#C9920A',
  CAT_DIGITAL: '#0A7FC9',
  CAT_IA: '#B4F556',
} as const;

export interface VoteCategorySpec {
  readonly key: 'innato' | 'digital' | 'ia';
  readonly label: string;
  readonly desc: string;
  readonly color: string;
  readonly fg: string;
  readonly thumb: string;
  readonly sampleDesigns: readonly {
    readonly title: string;
    readonly img: string;
    readonly yearLabel: string;
  }[];
}

export const VOTE_CATEGORIES: readonly VoteCategorySpec[] = [
  {
    key: 'innato',
    label: 'A MANO',
    desc: 'Diseños a mano alzada, con lápiz, pincel u otra técnica tradicional.',
    color: VOTE_SURFACE.CAT_AMANO,
    fg: '#FFFFFF',
    thumb: ASSET_PATHS.INSIGNIA_2021,
    sampleDesigns: [
      { title: 'Diseño de muestra #1', img: ASSET_PATHS.INSIGNIA_2021, yearLabel: 'A MANO' },
      { title: 'Diseño de muestra #2', img: ASSET_PATHS.INSIGNIA_2022, yearLabel: 'A MANO' },
      { title: 'Diseño de muestra #3', img: ASSET_PATHS.INSIGNIA_2023, yearLabel: 'A MANO' },
    ],
  },
  {
    key: 'digital',
    label: 'Talento Digital',
    desc: 'Diseños con herramientas digitales: Illustrator, Canva, Photoshop, etc.',
    color: VOTE_SURFACE.CAT_DIGITAL,
    fg: '#FFFFFF',
    thumb: ASSET_PATHS.INSIGNIA_2024,
    sampleDesigns: [
      { title: 'Diseño de muestra #1', img: ASSET_PATHS.INSIGNIA_2024, yearLabel: 'DIGITAL' },
      { title: 'Diseño de muestra #2', img: ASSET_PATHS.INSIGNIA_2023, yearLabel: 'DIGITAL' },
    ],
  },
  {
    key: 'ia',
    label: 'Talento IA',
    desc: 'Diseños asistidos por IA: Gemini, Chatgpt, Claude, etc.',
    color: VOTE_SURFACE.CAT_IA,
    fg: COLORS.INK,
    thumb: ASSET_PATHS.INSIGNIA_2026,
    sampleDesigns: [
      { title: 'Diseño de muestra #1', img: ASSET_PATHS.INSIGNIA_2026, yearLabel: 'IA' },
      { title: 'Diseño de muestra #2', img: ASSET_PATHS.INSIGNIA_2024, yearLabel: 'IA' },
    ],
  },
] as const;

/* ============================================================================
 * ICONOS SVG FIELES AL SITIO (FontAwesome / Bootstrap Icons)
 * ============================================================================ */
export const IconRankingStar: React.FC<{ size?: number; color?: string }> = ({
  size = 24,
  color = COLORS.INK,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="m12 2.4 1.75 3.55 3.92.57-2.83 2.76.67 3.9L12 11.34l-3.51 1.84.67-3.9-2.83-2.76 3.92-.57L12 2.4Z"
      fill={color}
    />
    <rect x={2.6} y={16} width={5.1} height={5.2} rx={1.1} fill={color} opacity={0.88} />
    <rect x={9.45} y={13.8} width={5.1} height={7.4} rx={1.1} fill={color} />
    <rect x={16.3} y={17.4} width={5.1} height={3.8} rx={1.1} fill={color} opacity={0.88} />
  </svg>
);

export const IconUpload: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = 'currentColor',
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M8 10V2.5m0 0L4.8 5.7M8 2.5l3.2 3.2M2.5 11.5v1.2A1.3 1.3 0 0 0 3.8 14h8.4a1.3 1.3 0 0 0 1.3-1.3v-1.2"
      stroke={color}
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconHeart: React.FC<{ size?: number; color?: string; filled?: boolean }> = ({
  size = 18,
  color = 'currentColor',
  filled = false,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <path
      d="M12 20.4s-7.5-4.7-9.4-9.1C1.3 8.1 3.3 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.8 1.5-1.7 3.2-2.8 5.2-2.8 3.5 0 5.5 3.3 4.2 6.5-1.9 4.4-9.4 9.1-9.4 9.1Z"
      stroke={color}
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
  </svg>
);

export const IconCheckCircle: React.FC<{ size?: number; color?: string }> = ({
  size = 48,
  color = COLORS.LIME,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx={12} cy={12} r={10} fill={color} />
    <path
      d="m8 12.4 2.7 2.7 5.5-5.8"
      stroke={COLORS.INK}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconArrowRight: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = 'currentColor',
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M2.5 8h11m0 0L9.5 4m4 4-4 4"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconChevron: React.FC<{ dir: 'left' | 'right'; size?: number; color?: string }> = ({
  dir,
  size = 18,
  color = COLORS.INK,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d={dir === 'left' ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'}
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconClose: React.FC<{ size?: number; color?: string }> = ({
  size = 16,
  color = COLORS.PAPER,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path d="M4 4l8 8m0-8-8 8" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </svg>
);

export const IconMail: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = COLORS.LIME,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x={3} y={5} width={18} height={14} rx={3} stroke={color} strokeWidth={2} />
    <path
      d="m4 7 8 6 8-6"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconLockCheck: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = COLORS.LIME,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x={4} y={11} width={16} height={10} rx={2.5} stroke={color} strokeWidth={2} />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <path
      d="m9.5 16 1.8 1.8 3.5-3.6"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* ============================================================================
 * CURSOR ANIMADO CON ONDA DE CLIC LIMA
 * ============================================================================ */
export const AnimatedCursor: React.FC<{
  x: number;
  y: number;
  clicking?: boolean;
  opacity?: number;
}> = ({ x, y, clicking = false, opacity = 1 }) => {
  if (opacity <= 0.02) return null;
  const scale = clicking ? 0.86 : 1;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-3px, -3px) scale(${scale})`,
        transformOrigin: '3px 3px',
        opacity,
        zIndex: 95,
        pointerEvents: 'none',
      }}
    >
      {clicking && (
        <div
          style={{
            position: 'absolute',
            left: -17,
            top: -17,
            width: 38,
            height: 38,
            borderRadius: '50%',
            border: `3px solid ${COLORS.LIME}`,
            backgroundColor: 'rgba(180, 245, 86, 0.28)',
          }}
        />
      )}
      <svg
        width={40}
        height={44}
        viewBox="0 0 26 30"
        fill="none"
        style={{
          filter: 'drop-shadow(0 5px 10px rgba(0, 0, 0, 0.55))',
          overflow: 'visible',
        }}
      >
        <path
          d="M 2 2 L 2 22 L 6.8 17.5 L 10.8 26.5 L 13.8 25.2 L 9.8 16.2 L 17.6 15.8 Z"
          fill="#FFFFFF"
          stroke={COLORS.INK}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
 * HEADER FIEL AL PORTAL ACTUAL + PASTILLA DE PASO
 * ============================================================================ */
export const VoteHeaderBar: React.FC<{
  stepLabel: string;
  isPortrait: boolean;
  rightBadge?: string;
}> = ({ stepLabel, isPortrait, rightBadge }) => (
  <div
    style={{
      width: '100%',
      display: 'flex',
      flexDirection: isPortrait ? 'column' : 'row',
      alignItems: isPortrait ? 'flex-start' : 'center',
      justifyContent: 'space-between',
      gap: isPortrait ? 14 : 24,
      paddingBottom: isPortrait ? 18 : 20,
      borderBottom: `1px solid ${COLORS.BORDER}`,
      flexShrink: 0,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Img
        src={staticFile(ASSET_PATHS.LOGO_SANTA)}
        style={{
          height: isPortrait ? 46 : 44,
          width: 'auto',
          objectFit: 'contain',
        }}
      />
      <span
        style={{
          fontFamily: FONTS.HUD,
          fontWeight: 700,
          fontSize: isPortrait ? 24 : 22,
          color: COLORS.PAPER,
          letterSpacing: '-0.01em',
        }}
      >
        Grupo Santa Isabel de Hungría
      </span>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      {rightBadge && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: isPortrait ? '8px 14px' : '7px 14px',
            borderRadius: RADIUS.PILL,
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            border: `1px solid ${VOTE_SURFACE.MODAL_BORDER}`,
            fontFamily: FONTS.HUD,
            fontWeight: 600,
            fontSize: isPortrait ? 16 : 14,
            color: COLORS.PAPER,
          }}
        >
          <IconLockCheck size={16} color={COLORS.LIME} />
          <span>{rightBadge}</span>
        </div>
      )}
      <div
        style={{
          backgroundColor: COLORS.LIME,
          color: COLORS.INK,
          fontFamily: FONTS.HUD,
          fontWeight: 800,
          fontSize: isPortrait ? 17 : 15,
          letterSpacing: '0.06em',
          padding: isPortrait ? '8px 16px' : '7px 16px',
          borderRadius: RADIUS.TAG,
          textTransform: 'uppercase',
        }}
      >
        {stepLabel}
      </div>
    </div>
  </div>
);

/* ============================================================================
 * FONDO DEL HERO ACTUALIZADO CON BOTÓN "ELIGE TU FAVORITA"
 * ============================================================================ */
export const UpdatedHeroBackdrop: React.FC<{
  isPortrait: boolean;
  dimOpacity?: number;
}> = ({ isPortrait, dimOpacity = 0.78 }) => (
  <AbsoluteFill style={{ backgroundColor: COLORS.INK, overflow: 'hidden' }}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        padding: isPortrait ? '250px 56px 150px' : '120px 96px',
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isPortrait ? 'flex-start' : 'center',
        gap: 32,
        opacity: 0.48,
      }}
    >
      <div style={{ maxWidth: isPortrait ? '100%' : '56%' }}>
        <div
          style={{
            fontFamily: FONTS.DISPLAY,
            fontWeight: 800,
            fontSize: isPortrait ? 66 : 74,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
            color: COLORS.PAPER,
            marginBottom: 20,
          }}
        >
          <span style={{ fontStyle: 'italic' }}>Diseña</span> la insignia
          <br />
          de campamento
        </div>
        <div
          style={{
            fontFamily: FONTS.HUD,
            fontSize: isPortrait ? 22 : 20,
            color: COLORS.MUTED,
            lineHeight: 1.5,
            marginBottom: 28,
          }}
        >
          Buscamos el diseño oficial para la insignia del campamento de verano 2027.
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              backgroundColor: COLORS.LIME,
              color: COLORS.INK,
              padding: '13px 26px',
              borderRadius: RADIUS.PILL,
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            <IconRankingStar size={20} color={COLORS.INK} />
            <span>Elige tu favorita</span>
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              color: COLORS.PAPER,
              border: '1px solid rgba(255, 255, 255, 0.26)',
              padding: '13px 26px',
              borderRadius: RADIUS.PILL,
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            <IconUpload size={18} color={COLORS.PAPER} />
            <span>Subir mi diseño</span>
          </div>
        </div>
      </div>

      {!isPortrait && (
        <div
          style={{
            width: '44%',
            height: 540,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: RADIUS.CARD,
          }}
        >
          <Img
            src={staticFile(ASSET_PATHS.HERO_SCOUT)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 35%',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 35%)',
              maskImage: 'linear-gradient(to right, transparent 0%, #000 35%)',
            }}
          />
        </div>
      )}
    </div>

    <AbsoluteFill style={{ backgroundColor: `rgba(0, 0, 0, ${dimOpacity})` }} />
  </AbsoluteFill>
);

/* ============================================================================
 * BARRA INFERIOR DE PROGRESO POR ESCENA (RESPETA SAFE ZONE)
 * ============================================================================ */
export const SceneStepFooter: React.FC<{
  activeStep: 1 | 2 | 3 | 4 | 5;
  isPortrait: boolean;
}> = ({ activeStep, isPortrait }) => (
  <div
    style={{
      width: '100%',
      display: 'flex',
      flexDirection: isPortrait ? 'column' : 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: isPortrait ? 14 : 20,
      paddingTop: 14,
      borderTop: `1px solid ${COLORS.BORDER}`,
      flexShrink: 0,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {[1, 2, 3, 4, 5].map((step) => {
        const isCurrent = step === activeStep;
        const isDone = step < activeStep;
        return (
          <div
            key={step}
            style={{
              width: isCurrent ? 44 : 20,
              height: 8,
              borderRadius: RADIUS.PILL,
              backgroundColor: isCurrent
                ? COLORS.LIME
                : isDone
                  ? 'rgba(180, 245, 86, 0.45)'
                  : 'rgba(255, 255, 255, 0.16)',
            }}
          />
        );
      })}
      <span
        style={{
          marginLeft: 8,
          fontFamily: FONTS.HUD,
          fontWeight: 700,
          fontSize: isPortrait ? 17 : 15,
          color: VOTE_SURFACE.TEXT_SUB,
          letterSpacing: '0.04em',
        }}
      >
        {activeStep} / 5
      </span>
    </div>

    <div
      style={{
        fontFamily: FONTS.HUD,
        fontWeight: 600,
        fontSize: isPortrait ? 18 : 16,
        color: COLORS.MUTED,
        letterSpacing: '0.01em',
      }}
    >
      {PORTAL_DISPLAY_URL}
    </div>
  </div>
);
