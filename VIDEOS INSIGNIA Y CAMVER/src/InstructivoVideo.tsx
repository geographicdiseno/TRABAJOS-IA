import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  ASSET_PATHS,
  COLORS,
  FONTS,
  RADIUS,
  REMOTE_BASE_URL,
  ensureBrandFontsLoaded,
} from './config/theme';
import {
  INSTRUCTIVO_FPS,
  INSTRUCTIVO_TIMING,
  INSTRUCTIVO_TOTAL_FRAMES,
  INSTRUCTIVO_WORD_FRAMES,
} from './config/instructivoVoiceTiming';

export { INSTRUCTIVO_FPS, INSTRUCTIVO_TOTAL_FRAMES };

const PORTAL_DISPLAY_URL = REMOTE_BASE_URL.replace(/^https?:\/\//, '');
const DEMO_EMAIL = 'scout@gruposantaisabel.cl';
const EASE_OUT_EXPO = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_SPRING_MODAL = Easing.bezier(0.34, 1.56, 0.64, 1);

const SURFACE = {
  MODAL_BG: 'rgba(28, 28, 28, 0.98)',
  MODAL_BORDER: 'rgba(255, 255, 255, 0.1)',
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

/* ============================================================================
 * ICONOS SVG FIELES A BOOTSTRAP ICONS / FONTAWESOME DEL SITIO
 * ============================================================================ */
const IconArrowRight: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = 'currentColor',
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M2.5 8h11m0 0L9.5 4m4 4-4 4"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconUpload: React.FC<{ size?: number; color?: string }> = ({
  size = 20,
  color = 'currentColor',
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M8 10V2.5m0 0L4.8 5.7M8 2.5l3.2 3.2M2.5 11.5v1.2A1.3 1.3 0 0 0 3.8 14h8.4a1.3 1.3 0 0 0 1.3-1.3v-1.2"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconCloudUpload: React.FC<{ size?: number; color?: string }> = ({
  size = 54,
  color = COLORS.LIME,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M7.5 18h9a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 8.4 3.8 3.8 0 0 0 7.5 18Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 16v-5.5m0 0-2.5 2.5M12 10.5l2.5 2.5"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconFolderOpen: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = 'currentColor',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H5.5a2 2 0 0 0-1.9 1.37L3 13V7Zm1.6 5h16.2a1 1 0 0 1 .96 1.28l-1.5 5A2 2 0 0 1 18.34 19H5a2 2 0 0 1-2-2v-3.8A1.2 1.2 0 0 1 4.6 12Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </svg>
);

const IconSend: React.FC<{ size?: number; color?: string }> = ({
  size = 18,
  color = 'currentColor',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="M21 3 10 14m11-11-7 18-4-7-7-4 18-7Z"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconCheckCircle: React.FC<{ size?: number; color?: string }> = ({
  size = 56,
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

const IconHeart: React.FC<{ size?: number; color?: string; filled?: boolean }> = ({
  size = 16,
  color = 'currentColor',
  filled = false,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? color : 'none'}>
    <path
      d="M12 20.4s-7.5-4.7-9.4-9.1C1.3 8.1 3.3 4.8 6.8 4.8c2 0 3.7 1.1 5.2 2.8 1.5-1.7 3.2-2.8 5.2-2.8 3.5 0 5.5 3.3 4.2 6.5-1.9 4.4-9.4 9.1-9.4 9.1Z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </svg>
);

const IconRankingStar: React.FC<{ size?: number; color?: string }> = ({
  size = 28,
  color = COLORS.LIME,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path
      d="m12 2.6 1.7 3.4 3.8.6-2.7 2.7.6 3.7-3.4-1.8L8.6 13l.6-3.7L6.5 6.6l3.8-.6L12 2.6Z"
      fill={color}
    />
    <rect x={3} y={16} width={5} height={5} rx={1} fill={color} opacity={0.85} />
    <rect x={9.5} y={14} width={5} height={7} rx={1} fill={color} />
    <rect x={16} y={17.5} width={5} height={3.5} rx={1} fill={color} opacity={0.85} />
  </svg>
);

const IconChevron: React.FC<{ dir: 'left' | 'right'; size?: number; color?: string }> = ({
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

const IconClose: React.FC<{ size?: number; color?: string }> = ({
  size = 16,
  color = COLORS.PAPER,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M4 4l8 8m0-8-8 8"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </svg>
);

/* ============================================================================
 * CURSOR ANIMADO PARA GUIAR CADA CLIC EN PANTALLA (PUNTERO ESTÁNDAR PRECISO)
 * ============================================================================ */
const AnimatedCursor: React.FC<{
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
        zIndex: 90,
        pointerEvents: 'none',
      }}
    >
      {clicking && (
        <div
          style={{
            position: 'absolute',
            left: -15,
            top: -15,
            width: 34,
            height: 34,
            borderRadius: '50%',
            border: `3px solid ${COLORS.LIME}`,
            backgroundColor: 'rgba(180, 245, 86, 0.24)',
          }}
        />
      )}
      <svg
        width={38}
        height={42}
        viewBox="0 0 26 30"
        fill="none"
        style={{
          filter: 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.52))',
          overflow: 'visible',
        }}
      >
        <path
          d="M 2 2 L 2 22 L 6.8 17.5 L 10.8 26.5 L 13.8 25.2 L 9.8 16.2 L 17.6 15.8 Z"
          fill="#FFFFFF"
          stroke="#151515"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
 * BARRA SUPERIOR DE CONTEXTO FIEL AL HEADER DE INDEX.HTML
 * ============================================================================ */
const SiteHeaderBar: React.FC<{
  stepLabel: string;
  isPortrait: boolean;
}> = ({ stepLabel, isPortrait }) => (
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
          height: isPortrait ? 44 : 42,
          width: 'auto',
          objectFit: 'contain',
        }}
      />
      <span
        style={{
          fontFamily: FONTS.HUD,
          fontWeight: 700,
          fontSize: isPortrait ? 22 : 21,
          color: COLORS.PAPER,
          letterSpacing: '-0.01em',
        }}
      >
        Grupo Santa Isabel de Hungría
      </span>
    </div>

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
);

/* ============================================================================
 * FONDO REAL DE LA PÁGINA (HERO ATENUADO PARA MODALES)
 * ============================================================================ */
const SiteHeroBackdrop: React.FC<{ isPortrait: boolean; dimOpacity?: number }> = ({
  isPortrait,
  dimOpacity = 0.78,
}) => (
  <AbsoluteFill style={{ backgroundColor: COLORS.INK, overflow: 'hidden' }}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        padding: isPortrait ? '130px 64px' : '110px 96px',
        display: 'flex',
        flexDirection: isPortrait ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isPortrait ? 'flex-start' : 'center',
        gap: 32,
        opacity: 0.45,
      }}
    >
      <div style={{ maxWidth: isPortrait ? '100%' : '56%' }}>
        <div
          style={{
            fontFamily: FONTS.DISPLAY,
            fontWeight: 800,
            fontSize: isPortrait ? 68 : 74,
            lineHeight: 1.06,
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
        <div
          style={{
            display: 'inline-block',
            backgroundColor: COLORS.PAPER,
            color: COLORS.INK,
            padding: '13px 26px',
            borderRadius: RADIUS.PILL,
            fontFamily: FONTS.HUD,
            fontWeight: 700,
            fontSize: 18,
          }}
        >
          Subir mi diseño
        </div>
      </div>

      {!isPortrait && (
        <div
          style={{
            width: '44%',
            height: 560,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 20,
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

    {/* Superposición oscura exacta (.superposicion-voto) */}
    <AbsoluteFill style={{ backgroundColor: `rgba(0, 0, 0, ${dimOpacity})` }} />
  </AbsoluteFill>
);

/* ============================================================================
 * ESCENA 1: LOGIN INICIAL (#loginModal)
 * ============================================================================ */
const Scene1Login: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const modalEnter = interpolate(frame, [6, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  // Escritura progresiva del correo sincronizada con INSTRUCTIVO_WORD_FRAMES.s1
  const wCorreo = INSTRUCTIVO_WORD_FRAMES.s1.correo;
  const wContinuar = INSTRUCTIVO_WORD_FRAMES.s1.Continuar;
  const typedCount = Math.floor(
    interpolate(frame, [wCorreo - 40, wCorreo + 22], [0, DEMO_EMAIL.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const emailValue = DEMO_EMAIL.slice(0, typedCount);
  const isTyping = frame >= wCorreo - 45 && frame <= wCorreo + 28;
  const cursorBlink = Math.floor(frame / 10) % 2 === 0;

  // Cursor moviéndose al botón "Continuar"
  const btnHover = frame >= wContinuar - 14 && frame < wContinuar + 32;
  const btnClick = frame >= wContinuar - 2 && frame <= wContinuar + 10;
  const cursorOpacity = interpolate(
    frame,
    [wContinuar - 36, wContinuar - 24, wContinuar + 26, wContinuar + 38],
    [0, 1, 1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );
  const cursorMoveT = interpolate(frame, [wContinuar - 34, wContinuar - 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const modalWidth = isPortrait ? 860 : 620;
  const btnCenterX = width * 0.5 + (isPortrait ? 45 : 35);
  const btnCenterY = isPortrait ? height * 0.6 : height * 0.652;
  const cursorX = interpolate(cursorMoveT, [0, 1], [btnCenterX - 180, btnCenterX]);
  const cursorY = interpolate(cursorMoveT, [0, 1], [btnCenterY - 90, btnCenterY]);

  // Chips de propósito ("subir tu diseño" / "votar por tu favorito")
  const designChipOn = frame >= INSTRUCTIVO_WORD_FRAMES.s1.diseño - 8;
  const voteChipOn = frame >= INSTRUCTIVO_WORD_FRAMES.s1.votar - 8;

  const designChipSpring = spring({
    frame: Math.max(0, frame - (INSTRUCTIVO_WORD_FRAMES.s1.diseño - 8)),
    fps,
    config: { damping: 14, stiffness: 180 },
  });
  const voteChipSpring = spring({
    frame: Math.max(0, frame - (INSTRUCTIVO_WORD_FRAMES.s1.votar - 8)),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <SiteHeroBackdrop isPortrait={isPortrait} dimOpacity={0.78} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '74px 60px' : '44px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <SiteHeaderBar
          stepLabel="PASO INICIAL · IDENTIFICACIÓN"
          isPortrait={isPortrait}
        />

        {/* Modal Login Inicial exacto (#loginModal / .modal-voto) */}
        <div
          style={{
            width: modalWidth,
            backgroundColor: SURFACE.MODAL_BG,
            border: `1px solid ${SURFACE.MODAL_BORDER}`,
            borderRadius: 24,
            padding: isPortrait ? '48px 46px' : '40px 44px',
            boxShadow: '0 25px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.04)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `scale(${interpolate(modalEnter, [0, 1], [0.88, 1])})`,
            opacity: modalEnter,
          }}
        >
          {/* .icono-modal-voto */}
          <div
            style={{
              width: isPortrait ? 116 : 96,
              height: isPortrait ? 116 : 96,
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Img
              src={staticFile(ASSET_PATHS.LOGO_SANTA)}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>

          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 44 : 34,
              color: COLORS.PAPER,
              marginBottom: 10,
            }}
          >
            Bienvenido
          </h2>

          <p
            style={{
              margin: '0 0 8px 0',
              fontFamily: FONTS.HUD,
              fontSize: isPortrait ? 23 : 18,
              color: SURFACE.TEXT_SUB,
              lineHeight: 1.4,
            }}
          >
            Escribe tu correo para identificarte en la plataforma.
          </p>

          <p
            style={{
              margin: '0 0 26px 0',
              fontFamily: FONTS.HUD,
              fontSize: isPortrait ? 19 : 15,
              color: SURFACE.TEXT_HINT,
              lineHeight: 1.4,
            }}
          >
            Usaremos este correo para registrar tus propuestas y validar tus votos.
          </p>

          {/* .campo-voto */}
          <div
            style={{
              width: '100%',
              backgroundColor: SURFACE.INPUT_BG,
              border: `2px solid ${isTyping ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
              borderRadius: 12,
              padding: isPortrait ? '18px 22px' : '15px 18px',
              textAlign: 'left',
              fontFamily: FONTS.HUD,
              fontSize: isPortrait ? 23 : 18,
              color: emailValue ? COLORS.PAPER : SURFACE.TEXT_HINT,
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              minHeight: isPortrait ? 64 : 52,
            }}
          >
            <span>
              {emailValue || 'nombre@ejemplo.com'}
              {isTyping && cursorBlink && (
                <span style={{ color: COLORS.LIME, fontWeight: 700 }}>|</span>
              )}
            </span>
          </div>

          {/* .btn-confirmar-voto */}
          <div
            style={{
              width: '100%',
              backgroundColor: btnHover ? COLORS.LIME_HOVER : COLORS.LIME,
              color: COLORS.INK,
              borderRadius: RADIUS.PILL,
              padding: isPortrait ? '19px 28px' : '16px 24px',
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 24 : 19,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              transform: `scale(${btnClick ? 0.96 : 1})`,
              boxShadow: btnHover ? '0 0 28px rgba(180, 245, 86, 0.35)' : 'none',
            }}
          >
            <span>Continuar</span>
            <IconArrowRight size={isPortrait ? 22 : 18} color={COLORS.INK} />
          </div>
        </div>

        {/* Confirmación inferior de para qué sirve el correo */}
        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            gap: isPortrait ? 14 : 22,
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
          }}
        >
          <div
            style={{
              opacity: designChipOn ? designChipSpring : 0.28,
              transform: `scale(${designChipOn ? interpolate(designChipSpring, [0, 1], [0.92, 1]) : 1})`,
              backgroundColor: designChipOn ? COLORS.LIME : COLORS.CARD_DARK,
              color: designChipOn ? COLORS.INK : COLORS.PAPER,
              border: `1px solid ${designChipOn ? COLORS.LIME : COLORS.BORDER}`,
              borderRadius: RADIUS.PILL,
              padding: isPortrait ? '13px 26px' : '11px 22px',
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 21 : 17,
            }}
          >
            01 · Registrar tus diseños
          </div>

          <div
            style={{
              opacity: voteChipOn ? voteChipSpring : 0.28,
              transform: `scale(${voteChipOn ? interpolate(voteChipSpring, [0, 1], [0.92, 1]) : 1})`,
              backgroundColor: voteChipOn ? COLORS.LIME : COLORS.CARD_DARK,
              color: voteChipOn ? COLORS.INK : COLORS.PAPER,
              border: `1px solid ${voteChipOn ? COLORS.LIME : COLORS.BORDER}`,
              borderRadius: RADIUS.PILL,
              padding: isPortrait ? '13px 26px' : '11px 22px',
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 21 : 17,
            }}
          >
            02 · Validar tus votos
          </div>
        </div>
      </AbsoluteFill>

      <AnimatedCursor
        x={cursorX}
        y={cursorY}
        clicking={btnClick}
        opacity={cursorOpacity}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 2: TAREA 1 (PARTE A) - BOTONES DE SUBIDA + DROPZONE (#dropzoneOverlay)
 * ============================================================================ */
const Scene2OpenDropzone: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronizado con INSTRUCTIVO_WORD_FRAMES.s2 (Subir: 118, Enviar: 224, soltar: 296, equipo: 341, PNG: 356)
  const wSubir = INSTRUCTIVO_WORD_FRAMES.s2.Subir;
  const wEnviar = INSTRUCTIVO_WORD_FRAMES.s2.Enviar;
  const wSoltar = INSTRUCTIVO_WORD_FRAMES.s2.soltar;
  const wEquipo = INSTRUCTIVO_WORD_FRAMES.s2.equipo;
  const dropzoneOpenAt = wEnviar + 46;

  const showDropzone = frame >= dropzoneOpenAt;
  const dropzoneEnter = interpolate(frame, [dropzoneOpenAt, dropzoneOpenAt + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const heroBtnHover = frame >= wSubir - 22 && frame < wSubir + 46;
  const heroBtnClick = frame >= wSubir - 4 && frame <= wSubir + 8;

  const bannerBtnHover = frame >= wEnviar - 22 && frame < dropzoneOpenAt;
  const bannerBtnClick = frame >= wEnviar - 4 && frame <= wEnviar + 8;

  // Drag-over file entering dropzone at "soltar"
  const fileDropProgress = spring({
    frame: Math.max(0, frame - (wSoltar - 8)),
    fps,
    config: { damping: 14, stiffness: 160 },
  });
  const fileDropped = frame >= wSoltar - 8 && frame < wEquipo - 12;
  const exploreHover = frame >= wEquipo - 10 && frame < wEquipo + 36;
  const formatsHighlight = frame >= INSTRUCTIVO_WORD_FRAMES.s2.PNG - 8;

  // Cursor path exacto sobre "Subir mi diseño" y "Enviar mi insignia ahora"
  const cursorPhase1X = interpolate(
    frame,
    [wSubir - 44, wSubir - 8, wEnviar - 56, wEnviar - 8],
    [
      isPortrait ? width * 0.56 : width * 0.34,
      isPortrait ? width * 0.19 : width * 0.125,
      isPortrait ? width * 0.42 : width * 0.44,
      isPortrait ? width * 0.25 : width * 0.61,
    ],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_OUT_EXPO,
    }
  );

  const cursorPhase1Y = interpolate(
    frame,
    [wSubir - 44, wSubir - 8, wEnviar - 56, wEnviar - 8],
    [
      isPortrait ? height * 0.28 : height * 0.56,
      isPortrait ? height * 0.48 : height * 0.845,
      isPortrait ? height * 0.68 : height * 0.72,
      isPortrait ? height * 0.896 : height * 0.845,
    ],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: EASE_OUT_EXPO,
    }
  );

  const cursorPhase2X = interpolate(frame, [wEquipo - 30, wEquipo], [
    width * 0.64,
    width * 0.52,
  ], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const cursorPhase2Y = interpolate(frame, [wEquipo - 30, wEquipo], [
    height * 0.44,
    isPortrait ? height * 0.555 : height * 0.605,
  ], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const cursorOpacity = showDropzone
    ? interpolate(frame, [wEquipo - 34, wEquipo - 22, wEquipo + 26, wEquipo + 38], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [wSubir - 48, wSubir - 38, dropzoneOpenAt - 12, dropzoneOpenAt - 2], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <AbsoluteFill
        style={{
          padding: isPortrait ? '74px 60px' : '44px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isPortrait ? 28 : 26,
        }}
      >
        <SiteHeaderBar
          stepLabel="INSTRUCTIVO 01 · CÓMO ENVIAR TU INSIGNIA"
          isPortrait={isPortrait}
        />

        {/* Vista de los 2 botones reales para subir diseño */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'stretch',
            justifyContent: 'center',
            gap: isPortrait ? 30 : 32,
          }}
        >
          {/* Opción A: Botón del Hero "Subir mi diseño" */}
          <div
            style={{
              flex: 1,
              backgroundColor: COLORS.CARD_DARK,
              border: `2px solid ${heroBtnHover ? COLORS.LIME : COLORS.BORDER}`,
              borderRadius: RADIUS.CARD,
              padding: isPortrait ? '36px 34px' : '42px 44px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  backgroundColor: COLORS.LIME,
                  color: COLORS.INK,
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: isPortrait ? 16 : 14,
                  padding: '5px 12px',
                  borderRadius: RADIUS.TAG,
                  width: 'fit-content',
                }}
              >
                OPCIÓN 1 · EN EL INICIO
              </div>
              <div
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: isPortrait ? 46 : 48,
                  lineHeight: 1.08,
                  color: COLORS.PAPER,
                }}
              >
                <span style={{ fontStyle: 'italic' }}>Diseña</span> la insignia
                <br />
                de campamento
              </div>
              <p
                style={{
                  margin: 0,
                  fontFamily: FONTS.HUD,
                  fontSize: isPortrait ? 21 : 18,
                  color: COLORS.MUTED,
                  lineHeight: 1.5,
                  maxWidth: 480,
                }}
              >
                Buscamos el diseño oficial para la insignia del campamento de verano 2027.
              </p>
            </div>

            <div style={{ marginTop: 28 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: heroBtnHover ? COLORS.LIME : COLORS.PAPER,
                  color: COLORS.INK,
                  padding: isPortrait ? '16px 30px' : '15px 30px',
                  borderRadius: RADIUS.PILL,
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: isPortrait ? 22 : 19,
                  transform: `scale(${heroBtnClick ? 0.94 : heroBtnHover ? 1.03 : 1})`,
                  boxShadow: heroBtnHover
                    ? '0 10px 26px rgba(180, 245, 86, 0.35)'
                    : 'none',
                }}
              >
                Subir mi diseño
              </div>
            </div>
          </div>

          {/* Opción B: Banner #subir (.banner-llamada-accion) */}
          <div
            style={{
              flex: 1,
              backgroundColor: COLORS.CARD_LIGHT,
              color: COLORS.INK,
              borderRadius: RADIUS.CARD,
              border: `3px solid ${bannerBtnHover ? COLORS.LIME : 'rgba(255,255,255,0.14)'}`,
              padding: isPortrait ? '36px 34px' : '42px 44px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontFamily: FONTS.HUD,
                  fontSize: isPortrait ? 16 : 14,
                  fontWeight: 700,
                  color: COLORS.INK,
                  backgroundColor: 'rgba(21, 21, 21, 0.08)',
                  border: '1px solid rgba(21, 21, 21, 0.12)',
                  padding: '6px 14px',
                  borderRadius: 999,
                  width: 'fit-content',
                }}
              >
                OPCIÓN 2 · SECCIÓN INFERIOR · PNG, JPG O PDF
              </div>

              <div
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: 800,
                  fontSize: isPortrait ? 44 : 46,
                  lineHeight: 1.08,
                  letterSpacing: '-0.025em',
                  color: COLORS.INK,
                }}
              >
                Haz que las cosas sucedan
              </div>

              <p
                style={{
                  margin: 0,
                  fontFamily: FONTS.HUD,
                  fontSize: isPortrait ? 21 : 18,
                  color: 'rgba(21, 21, 21, 0.78)',
                  lineHeight: 1.5,
                }}
              >
                ¿Ya tienes tu diseño listo? Sube tu archivo, completa tus datos y entra oficialmente al concurso.
              </p>
            </div>

            <div style={{ marginTop: 28 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  backgroundColor: bannerBtnHover ? COLORS.LIME : COLORS.INK,
                  color: bannerBtnHover ? COLORS.INK : COLORS.PAPER,
                  padding: isPortrait ? '16px 30px' : '16px 30px',
                  borderRadius: RADIUS.PILL,
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: isPortrait ? 22 : 19,
                  transform: `scale(${bannerBtnClick ? 0.94 : bannerBtnHover ? 1.03 : 1})`,
                  boxShadow: bannerBtnHover
                    ? '0 10px 24px rgba(21, 21, 21, 0.25)'
                    : 'none',
                }}
              >
                <IconUpload
                  size={isPortrait ? 22 : 20}
                  color={bannerBtnHover ? COLORS.INK : COLORS.PAPER}
                />
                <span>Enviar mi insignia ahora</span>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            fontFamily: FONTS.HUD,
            fontWeight: 600,
            fontSize: isPortrait ? 20 : 17,
            color: COLORS.MUTED,
            textAlign: 'center',
          }}
        >
          Cualquiera de los dos botones abre la ventana para cargar tu archivo
        </div>
      </AbsoluteFill>

      {/* FASE B: #dropzoneOverlay (.superposicion-zona-soltar) */}
      {showDropzone && (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(0, 0, 0, ${0.84 * dropzoneEnter})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 40,
            opacity: dropzoneEnter,
            zIndex: 40,
          }}
        >
          <div
            style={{
              width: isPortrait ? 820 : 620,
              backgroundColor: fileDropped
                ? 'rgba(38, 52, 24, 0.95)'
                : 'rgba(30, 30, 30, 0.94)',
              border: `3px dashed ${fileDropped ? COLORS.LIME : 'rgba(180, 245, 86, 0.55)'}`,
              borderRadius: 28,
              padding: isPortrait ? '60px 44px' : '54px 48px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.65)',
              transform: `scale(${interpolate(dropzoneEnter, [0, 1], [0.9, 1]) * (fileDropped ? 1.03 : 1)})`,
            }}
          >
            <div
              style={{
                marginBottom: 20,
                transform: `translateY(${Math.sin(frame * 0.14) * 5}px)`,
              }}
            >
              <IconCloudUpload size={isPortrait ? 78 : 68} color={COLORS.LIME} />
            </div>

            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: isPortrait ? 40 : 34,
                color: COLORS.PAPER,
                marginBottom: 10,
              }}
            >
              Suelta tu diseño aquí
            </div>

            <div
              style={{
                fontFamily: FONTS.HUD,
                fontSize: isPortrait ? 22 : 18,
                color: SURFACE.TEXT_HINT,
                marginBottom: 22,
              }}
            >
              Formatos aceptados: PNG, JPG o PDF
            </div>

            {/* Píldoras de formatos reales */}
            <div
              style={{
                display: 'flex',
                gap: 12,
                marginBottom: 26,
              }}
            >
              {['PNG', 'JPG', 'PDF'].map((fmt) => (
                <span
                  key={fmt}
                  style={{
                    backgroundColor: formatsHighlight
                      ? COLORS.LIME
                      : 'rgba(255, 255, 255, 0.08)',
                    color: formatsHighlight ? COLORS.INK : COLORS.PAPER,
                    border: `1px solid ${formatsHighlight ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
                    borderRadius: 8,
                    padding: isPortrait ? '8px 18px' : '6px 16px',
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: isPortrait ? 20 : 16,
                  }}
                >
                  {fmt}
                </span>
              ))}
            </div>

            {/* .explorar-zona-soltar */}
            <div
              style={{
                backgroundColor: exploreHover
                  ? COLORS.LIME
                  : 'rgba(255, 255, 255, 0.08)',
                border: `1px solid ${exploreHover ? COLORS.LIME : 'rgba(255, 255, 255, 0.18)'}`,
                color: exploreHover ? COLORS.INK : COLORS.PAPER,
                padding: isPortrait ? '16px 32px' : '14px 28px',
                borderRadius: RADIUS.PILL,
                fontFamily: FONTS.HUD,
                fontWeight: 700,
                fontSize: isPortrait ? 22 : 18,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <IconFolderOpen
                size={isPortrait ? 22 : 19}
                color={exploreHover ? COLORS.INK : COLORS.PAPER}
              />
              <span>O busca en tu equipo</span>
            </div>

            {/* Chip de archivo siendo arrastrado/seleccionado */}
            {frame >= 265 && (
              <div
                style={{
                  marginTop: 26,
                  opacity: fileDropProgress,
                  transform: `translateY(${interpolate(fileDropProgress, [0, 1], [-24, 0])}px)`,
                  backgroundColor: COLORS.INK,
                  border: `2px solid ${COLORS.LIME}`,
                  borderRadius: 14,
                  padding: '12px 22px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span
                  style={{
                    backgroundColor: COLORS.LIME,
                    color: COLORS.INK,
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: 13,
                    padding: '4px 8px',
                    borderRadius: 6,
                  }}
                >
                  PNG
                </span>
                <span
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: isPortrait ? 20 : 17,
                    color: COLORS.PAPER,
                  }}
                >
                  mi_insignia_camver2027.png
                </span>
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      <AnimatedCursor
        x={showDropzone ? cursorPhase2X : cursorPhase1X}
        y={showDropzone ? cursorPhase2Y : cursorPhase1Y}
        clicking={heroBtnClick || bannerBtnClick}
        opacity={cursorOpacity}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 3: TAREA 1 (PARTE B) - FORMULARIO #uploadFormModal Y CATEGORÍAS
 * ============================================================================ */
const Scene3UploadFormCategories: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronizado con INSTRUCTIVO_WORD_FRAMES.s3 (nombre: 112, título: 149, Rama: 205, Mano: 279, Digital: 307, IA: 334, Enviar: 370)
  const wNombre = INSTRUCTIVO_WORD_FRAMES.s3.nombre;
  const wTitulo = INSTRUCTIVO_WORD_FRAMES.s3.título;
  const wRama = INSTRUCTIVO_WORD_FRAMES.s3.Rama;
  const wMano = INSTRUCTIVO_WORD_FRAMES.s3.Mano;
  const wDigital = INSTRUCTIVO_WORD_FRAMES.s3.Digital;
  const wIA = INSTRUCTIVO_WORD_FRAMES.s3.IA;
  const wEnviar = INSTRUCTIVO_WORD_FRAMES.s3.Enviar;

  const modalEnter = interpolate(frame, [4, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  const nameFull = 'Camila Pérez';
  const titleFull = 'Fuego y Estrella 2027';

  const nameChars = Math.floor(
    interpolate(frame, [wNombre - 18, wNombre + 22], [0, nameFull.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const titleChars = Math.floor(
    interpolate(frame, [wTitulo - 14, wTitulo + 28], [0, titleFull.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );

  const ramaOpen = frame >= wRama - 16 && frame < wMano - 24;
  const ramaSelected = frame >= wRama + 30 ? 'Tropa' : '';

  const catOpen = frame >= wMano - 24 && frame < wEnviar - 14;
  const catHighlightIdx =
    frame >= wIA - 8 ? 2 : frame >= wDigital - 8 ? 1 : frame >= wMano - 8 ? 0 : -1;
  const catSelected = frame >= wEnviar - 16 ? 'A MANO' : '';

  const submitHover = frame >= wEnviar - 12 && frame < wEnviar + 20;
  const submitClick = frame >= wEnviar - 2 && frame <= wEnviar + 10;
  const showSuccess = frame >= wEnviar + 20;
  const successSpring = spring({
    frame: Math.max(0, frame - (wEnviar + 20)),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const RAMAS_OPTIONS = [
    'Golondrinas',
    'Manada',
    'Compañia',
    'Tropa',
    'Avanzada',
    'Clan',
    'Apoderados',
  ];

  const UPLOAD_CATEGORIES = [
    {
      label: 'A MANO',
      hint: 'Dibujo físico o pintura escaneada / foto',
      badgeBg: SURFACE.CAT_AMANO,
      badgeFg: '#FFFFFF',
    },
    {
      label: 'Talento Digital (Software)',
      hint: 'Illustrator, Canva, Photoshop, Figma, etc.',
      badgeBg: SURFACE.CAT_DIGITAL,
      badgeFg: '#FFFFFF',
    },
    {
      label: 'Talento IA (Generado por IA)',
      hint: 'Propuestas asistidas por Inteligencia Artificial',
      badgeBg: SURFACE.CAT_IA,
      badgeFg: COLORS.INK,
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <SiteHeroBackdrop isPortrait={isPortrait} dimOpacity={0.82} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '70px 56px' : '40px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <SiteHeaderBar
          stepLabel="INSTRUCTIVO 01 · CÓMO ENVIAR TU INSIGNIA"
          isPortrait={isPortrait}
        />

        <div
          style={{
            flex: 1,
            width: '100%',
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isPortrait ? 24 : 38,
          }}
        >
          {/* Modal exacto #uploadFormModal */}
          <div
            style={{
              width: isPortrait ? 880 : 620,
              backgroundColor: SURFACE.MODAL_BG,
              border: `1px solid ${SURFACE.MODAL_BORDER}`,
              borderRadius: 24,
              padding: isPortrait ? '34px 38px' : '32px 38px',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.6)',
              textAlign: 'center',
              position: 'relative',
              transform: `scale(${interpolate(modalEnter, [0, 1], [0.9, 1])})`,
              opacity: modalEnter,
            }}
          >
            {/* Botón cerrar */}
            <div
              style={{
                position: 'absolute',
                top: 20,
                right: 20,
                width: 36,
                height: 36,
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconClose size={15} color={COLORS.PAPER} />
            </div>

            {!showSuccess ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  style={{
                    backgroundColor: COLORS.LIME,
                    color: COLORS.INK,
                    padding: '5px 12px',
                    borderRadius: RADIUS.TAG,
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 15 : 13,
                    fontWeight: 700,
                    marginBottom: 12,
                  }}
                >
                  Completar Datos
                </div>

                <h2
                  style={{
                    margin: '0 0 6px 0',
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: isPortrait ? 38 : 30,
                    color: COLORS.PAPER,
                  }}
                >
                  Sube tu diseño
                </h2>

                <p
                  style={{
                    margin: '0 0 20px 0',
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 19 : 15,
                    color: SURFACE.TEXT_SUB,
                  }}
                >
                  Estás enviando desde:{' '}
                  <strong style={{ color: COLORS.PAPER }}>{DEMO_EMAIL}</strong>
                </p>

                {/* Inputs del formulario */}
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 13 }}>
                  {/* upNombre */}
                  <div
                    style={{
                      backgroundColor: SURFACE.INPUT_BG,
                      border: `2px solid ${frame >= wNombre - 22 && frame < wTitulo - 14 ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
                      borderRadius: 12,
                      padding: isPortrait ? '14px 18px' : '12px 16px',
                      textAlign: 'left',
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 20 : 16,
                      color: nameChars > 0 ? COLORS.PAPER : SURFACE.TEXT_HINT,
                    }}
                  >
                    {nameChars > 0 ? nameFull.slice(0, nameChars) : 'Tu Nombre Completo'}
                  </div>

                  {/* upTitulo */}
                  <div
                    style={{
                      backgroundColor: SURFACE.INPUT_BG,
                      border: `2px solid ${frame >= wTitulo - 14 && frame < wRama - 16 ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
                      borderRadius: 12,
                      padding: isPortrait ? '14px 18px' : '12px 16px',
                      textAlign: 'left',
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 20 : 16,
                      color: titleChars > 0 ? COLORS.PAPER : SURFACE.TEXT_HINT,
                    }}
                  >
                    {titleChars > 0
                      ? titleFull.slice(0, titleChars)
                      : 'Título de tu diseño (se mostrará en la galería)'}
                  </div>

                  {/* upUnidad */}
                  <div
                    style={{
                      backgroundColor: SURFACE.INPUT_BG,
                      border: `2px solid ${ramaOpen ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
                      borderRadius: 12,
                      padding: isPortrait ? '14px 18px' : '12px 16px',
                      textAlign: 'left',
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 20 : 16,
                      color: ramaSelected ? COLORS.PAPER : SURFACE.TEXT_HINT,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>
                      {ramaSelected || 'Selecciona tu Rama / Unidad...'}
                    </span>
                    <span style={{ color: COLORS.LIME, fontSize: 13 }}>▼</span>
                  </div>

                  {/* upCategoria */}
                  <div
                    style={{
                      backgroundColor: SURFACE.INPUT_BG,
                      border: `2px solid ${catOpen ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
                      borderRadius: 12,
                      padding: isPortrait ? '14px 18px' : '12px 16px',
                      textAlign: 'left',
                      fontFamily: FONTS.HUD,
                      fontSize: isPortrait ? 20 : 16,
                      color: catSelected ? COLORS.PAPER : SURFACE.TEXT_HINT,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>
                      {catSelected || 'Elige la categoría a la que deseas subir...'}
                    </span>
                    <span style={{ color: COLORS.LIME, fontSize: 13 }}>▼</span>
                  </div>

                  {/* Botón Enviar propuesta */}
                  <div
                    style={{
                      marginTop: 6,
                      width: '100%',
                      backgroundColor: submitHover ? COLORS.LIME_HOVER : COLORS.LIME,
                      color: COLORS.INK,
                      borderRadius: RADIUS.PILL,
                      padding: isPortrait ? '16px 24px' : '14px 22px',
                      fontFamily: FONTS.HUD,
                      fontWeight: 700,
                      fontSize: isPortrait ? 22 : 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      transform: `scale(${submitClick ? 0.96 : 1})`,
                      boxShadow: submitHover
                        ? '0 0 28px rgba(180, 245, 86, 0.38)'
                        : 'none',
                    }}
                  >
                    <IconSend size={isPortrait ? 20 : 17} color={COLORS.INK} />
                    <span>Enviar propuesta</span>
                  </div>
                </div>
              </div>
            ) : (
              /* #uploadSuccess (.exito-voto) */
              <div
                style={{
                  padding: isPortrait ? '44px 20px' : '48px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                  transform: `scale(${interpolate(successSpring, [0, 1], [0.85, 1])})`,
                  opacity: successSpring,
                }}
              >
                <IconCheckCircle size={74} color={COLORS.LIME} />
                <div
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: isPortrait ? 34 : 28,
                    color: COLORS.PAPER,
                  }}
                >
                  ¡Insignia recibida!
                </div>
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 600,
                    fontSize: isPortrait ? 22 : 18,
                    color: SURFACE.TEXT_SUB,
                  }}
                >
                  Revisa tu correo de confirmación.
                </div>
              </div>
            )}
          </div>

          {/* Panel de Desplegable Activo (Rama / Unidad o Categorías) */}
          <div
            style={{
              width: isPortrait ? 880 : 620,
              backgroundColor: COLORS.CARD_DARK,
              border: `2px solid ${catOpen || ramaOpen ? COLORS.LIME : COLORS.BORDER}`,
              borderRadius: 24,
              padding: isPortrait ? '28px 34px' : '32px 36px',
              display: 'flex',
              flexDirection: 'column',
              gap: isPortrait ? 16 : 18,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div
                style={{
                  backgroundColor: COLORS.LIME,
                  color: COLORS.INK,
                  padding: '5px 12px',
                  borderRadius: RADIUS.TAG,
                  fontFamily: FONTS.HUD,
                  fontSize: isPortrait ? 15 : 13,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                }}
              >
                {ramaOpen
                  ? 'Paso 3 · Tu Rama / Unidad'
                  : 'Paso 4 · Elige la categoría'}
              </div>
              <span
                style={{
                  fontFamily: FONTS.HUD,
                  fontSize: isPortrait ? 16 : 14,
                  color: COLORS.MUTED,
                  fontWeight: 600,
                }}
              >
                Opciones del formulario
              </span>
            </div>

            {ramaOpen ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                {RAMAS_OPTIONS.map((rama) => {
                  const isActive = rama === 'Tropa' && frame >= wRama + 16;
                  return (
                    <div
                      key={rama}
                      style={{
                        backgroundColor: isActive ? COLORS.LIME : SURFACE.ITEM_BG,
                        color: isActive ? COLORS.INK : COLORS.PAPER,
                        border: `1.5px solid ${isActive ? COLORS.LIME : SURFACE.INPUT_BORDER}`,
                        borderRadius: 12,
                        padding: isPortrait ? '13px 22px' : '12px 20px',
                        fontFamily: FONTS.HUD,
                        fontWeight: 700,
                        fontSize: isPortrait ? 21 : 17,
                      }}
                    >
                      {rama}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {UPLOAD_CATEGORIES.map((cat, idx) => {
                  const active = catHighlightIdx === idx;
                  return (
                    <div
                      key={cat.label}
                      style={{
                        backgroundColor: active
                          ? 'rgba(180, 245, 86, 0.12)'
                          : SURFACE.ITEM_BG,
                        border: `2px solid ${active ? COLORS.LIME : SURFACE.ITEM_BORDER}`,
                        borderRadius: 16,
                        padding: isPortrait ? '16px 20px' : '16px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        transform: `scale(${active ? 1.02 : 1})`,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <span
                          style={{
                            backgroundColor: cat.badgeBg,
                            color: cat.badgeFg,
                            padding: '5px 12px',
                            borderRadius: RADIUS.TAG,
                            fontFamily: FONTS.HUD,
                            fontWeight: 800,
                            fontSize: isPortrait ? 18 : 15,
                          }}
                        >
                          {cat.label}
                        </span>
                        {active && (
                          <span
                            style={{
                              fontFamily: FONTS.HUD,
                              fontWeight: 700,
                              fontSize: isPortrait ? 16 : 14,
                              color: COLORS.LIME,
                            }}
                          >
                            ● Categoría disponible
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.HUD,
                          fontSize: isPortrait ? 18 : 15,
                          color: active ? COLORS.PAPER : SURFACE.TEXT_SUB,
                        }}
                      >
                        {cat.hint}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 4: TAREA 2 (PARTE A) - TARJETA "ELIGE TU FAVORITA" + MODAL CATEGORÍAS
 * ============================================================================ */
const Scene4VoteCardAndCategories: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronizado con INSTRUCTIVO_WORD_FRAMES.s4 (favorita: 130, categorías: 163, Mano: 251, Digital: 280, IA: 307)
  const wFavorita = INSTRUCTIVO_WORD_FRAMES.s4.favorita;
  const wCats = INSTRUCTIVO_WORD_FRAMES.s4.categorías;
  const modalOpenAt = wCats + 28;

  const showModal = frame >= modalOpenAt;
  const modalEnter = interpolate(frame, [modalOpenAt, modalOpenAt + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  const voteCardFocus = frame >= wFavorita - 35 && frame < modalOpenAt;
  const linkHover = frame >= wCats - 18 && frame < modalOpenAt;
  const linkClick = frame >= wCats - 4 && frame <= wCats + 8;

  const activeCatIdx =
    frame >= INSTRUCTIVO_WORD_FRAMES.s4.IA - 6
      ? 2
      : frame >= INSTRUCTIVO_WORD_FRAMES.s4.Digital - 6
        ? 1
        : frame >= INSTRUCTIVO_WORD_FRAMES.s4.Mano - 6
          ? 0
          : -1;

  const BASE_CARDS = [
    {
      title: 'Dibuja a mano o en digital',
      desc: 'Usa la técnica que prefieras. Si es a mano, asegúrate de tomarle una foto bien iluminada.',
      link: 'Leer más ↗',
      dark: true,
    },
    {
      title: 'Colores y Forma',
      desc: 'Máximo 5 colores para que pueda ser bordada o impresa. La forma es totalmente libre.',
      link: 'Leer más ↗',
      dark: false,
    },
    {
      title: 'Temática',
      desc: 'Debe representar el espíritu del campamento de verano y los valores de nuestro Grupo Scout.',
      link: 'Leer más ↗',
      dark: false,
    },
    {
      title: 'Fechas Clave',
      desc: 'Tienes hasta el 18 de Diciembre para enviar tu propuesta a través de nuestra página.',
      link: 'Leer más ↗',
      dark: true,
    },
    {
      title: 'Inspiración',
      desc: 'Revisa los diseños de años anteriores y encuentra ideas para tu propuesta.',
      link: 'Ver galería ↗',
      dark: false,
    },
    {
      title: 'Elige tu favorita',
      desc: 'Vota por la insignia ganadora en cada categoría: A MANO, Digital o IA. Un voto por categoría, que puedes cambiar en cualquier momento.',
      link: 'Ver categorías ↗',
      dark: true,
      isVoteCard: true,
    },
  ];

  const MODAL_CATEGORIES = [
    {
      key: 'innato',
      label: 'A MANO',
      desc: 'Diseños a mano alzada, con lápiz, pincel u otra técnica tradicional.',
      color: SURFACE.CAT_AMANO,
      fg: '#FFFFFF',
      img: ASSET_PATHS.INSIGNIA_2021,
      count: '12 diseño(s)',
    },
    {
      key: 'digital',
      label: 'Talento Digital',
      desc: 'Diseños con herramientas digitales: Illustrator, Canva, Photoshop, etc.',
      color: SURFACE.CAT_DIGITAL,
      fg: '#FFFFFF',
      img: ASSET_PATHS.INSIGNIA_2024,
      count: '9 diseño(s)',
    },
    {
      key: 'ia',
      label: 'Talento IA',
      desc: 'Diseños asistidos por IA: Gemini, Chatgpt, Claude, etc.',
      color: SURFACE.CAT_IA,
      fg: COLORS.INK,
      img: ASSET_PATHS.INSIGNIA_2026,
      count: '14 diseño(s)',
    },
  ];

  // Cursor Phase A: moves to "Ver categorías ↗" on card 6
  const cX = interpolate(frame, [wCats - 42, wCats - 6], [
    width * 0.5,
    isPortrait ? width * 0.62 : width * 0.72,
  ], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const cY = interpolate(frame, [wCats - 42, wCats - 6], [
    height * 0.5,
    isPortrait ? height * 0.855 : height * 0.76,
  ], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const cOpacity = !showModal
    ? interpolate(frame, [wCats - 46, wCats - 34, modalOpenAt - 12, modalOpenAt - 2], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <AbsoluteFill
        style={{
          padding: isPortrait ? '70px 54px' : '40px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isPortrait ? 20 : 20,
        }}
      >
        <SiteHeaderBar
          stepLabel="INSTRUCTIVO 02 · CÓMO VOTAR POR CATEGORÍA"
          isPortrait={isPortrait}
        />

        {/* Sección #bases */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div
            style={{
              backgroundColor: COLORS.LIME,
              color: COLORS.INK,
              padding: '6px 16px',
              borderRadius: RADIUS.TAG,
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 20 : 17,
              width: 'fit-content',
              marginBottom: isPortrait ? 20 : 18,
            }}
          >
            En que consiste...
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isPortrait ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
              gap: isPortrait ? 18 : 20,
              width: '100%',
            }}
          >
            {BASE_CARDS.map((card) => {
              const isTarget = Boolean(card.isVoteCard);
              const dimmed = voteCardFocus && !isTarget;
              const lifted = voteCardFocus && isTarget;

              return (
                <div
                  key={card.title}
                  style={{
                    backgroundColor: card.dark ? COLORS.CARD_DARK : COLORS.CARD_LIGHT,
                    color: card.dark ? COLORS.PAPER : COLORS.INK,
                    border: lifted
                      ? `3px solid ${COLORS.LIME}`
                      : card.dark
                        ? `1px solid ${COLORS.BORDER}`
                        : '1px solid transparent',
                    borderRadius: RADIUS.CARD,
                    padding: isPortrait ? '24px 22px' : '26px 26px',
                    minHeight: isPortrait ? 270 : 250,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: dimmed ? 0.32 : 1,
                    transform: `scale(${lifted ? 1.04 : 1}) translateY(${lifted ? -6 : 0}px)`,
                    boxShadow: lifted
                      ? '0 22px 48px rgba(180, 245, 86, 0.24)'
                      : 'none',
                  }}
                >
                  <div>
                    <div style={{ marginBottom: 12 }}>
                      {isTarget ? (
                        <IconRankingStar size={32} color={COLORS.LIME} />
                      ) : (
                        <div
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 6,
                            backgroundColor: card.dark ? COLORS.LIME : COLORS.INK,
                            opacity: 0.85,
                          }}
                        />
                      )}
                    </div>
                    <h3
                      style={{
                        margin: '0 0 10px 0',
                        fontFamily: FONTS.DISPLAY,
                        fontWeight: 800,
                        fontSize: isPortrait ? 25 : 24,
                        lineHeight: 1.15,
                      }}
                    >
                      {card.title}
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        fontFamily: FONTS.HUD,
                        fontSize: isPortrait ? 17 : 15,
                        lineHeight: 1.45,
                        color: card.dark ? '#CCCCCC' : '#3A3A3A',
                      }}
                    >
                      {card.desc}
                    </p>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      fontFamily: FONTS.HUD,
                      fontWeight: 700,
                      fontSize: isPortrait ? 19 : 16,
                      color: isTarget && linkHover ? COLORS.LIME : 'inherit',
                      backgroundColor:
                        isTarget && linkHover
                          ? 'rgba(180, 245, 86, 0.14)'
                          : 'transparent',
                      padding: isTarget && linkHover ? '6px 12px' : '0px',
                      borderRadius: 999,
                      width: 'fit-content',
                      transform: `scale(${isTarget && linkClick ? 0.94 : 1})`,
                    }}
                  >
                    {card.link}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>

      {/* FASE B: Modal "Elige tu categoría" (.detalle-card--oscura) */}
      {showModal && (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(0, 0, 0, ${0.78 * modalEnter})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 40,
            opacity: modalEnter,
            zIndex: 40,
          }}
        >
          <div
            style={{
              width: isPortrait ? 880 : 720,
              backgroundColor: SURFACE.MODAL_BG,
              border: `1px solid ${SURFACE.MODAL_BORDER}`,
              borderRadius: 24,
              padding: isPortrait ? '40px 38px' : '38px 44px',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.6)',
              position: 'relative',
              transform: `scale(${interpolate(modalEnter, [0, 1], [0.88, 1])})`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 22,
                right: 22,
                width: 38,
                height: 38,
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconClose size={16} color={COLORS.PAPER} />
            </div>

            <div
              style={{
                backgroundColor: COLORS.LIME,
                color: COLORS.INK,
                padding: '5px 12px',
                borderRadius: RADIUS.TAG,
                fontFamily: FONTS.HUD,
                fontSize: isPortrait ? 16 : 13,
                fontWeight: 700,
                width: 'fit-content',
                marginBottom: 14,
              }}
            >
              Vota
            </div>

            <h2
              style={{
                margin: '0 0 10px 0',
                fontFamily: FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: isPortrait ? 40 : 34,
                color: COLORS.PAPER,
              }}
            >
              Elige tu categoría
            </h2>

            <p
              style={{
                margin: '0 0 24px 0',
                fontFamily: FONTS.HUD,
                fontSize: isPortrait ? 20 : 16,
                color: SURFACE.TEXT_SUB,
                lineHeight: 1.5,
              }}
            >
              Selecciona una categoría para ver los diseños y elegir tu favorito. Un voto por categoría, que puedes cambiar en cualquier momento.
            </p>

            {/* .categorias-voto */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {MODAL_CATEGORIES.map((cat, idx) => {
                const isActive = activeCatIdx === idx;
                return (
                  <div
                    key={cat.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 18,
                      backgroundColor: isActive
                        ? 'rgba(255, 255, 255, 0.12)'
                        : SURFACE.ITEM_BG,
                      border: `2px solid ${isActive ? cat.color : SURFACE.ITEM_BORDER}`,
                      borderRadius: 16,
                      padding: isPortrait ? '18px 20px' : '16px 18px',
                      transform: `scale(${isActive ? 1.025 : 1})`,
                    }}
                  >
                    <div
                      style={{
                        width: isPortrait ? 90 : 80,
                        height: isPortrait ? 90 : 80,
                        borderRadius: 12,
                        overflow: 'hidden',
                        flexShrink: 0,
                        backgroundColor: '#222',
                      }}
                    >
                      <Img
                        src={staticFile(cat.img)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div
                        style={{
                          backgroundColor: cat.color,
                          color: cat.fg,
                          padding: '4px 10px',
                          borderRadius: RADIUS.TAG,
                          fontFamily: FONTS.HUD,
                          fontSize: isPortrait ? 15 : 13,
                          fontWeight: 700,
                          width: 'fit-content',
                        }}
                      >
                        {cat.label}
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.HUD,
                          fontSize: isPortrait ? 18 : 14,
                          color: SURFACE.TEXT_SUB,
                          lineHeight: 1.38,
                        }}
                      >
                        {cat.desc}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 2,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: FONTS.HUD,
                            fontSize: isPortrait ? 15 : 13,
                            color: SURFACE.TEXT_HINT,
                          }}
                        >
                          {cat.count}
                        </span>
                        <span
                          style={{
                            fontFamily: FONTS.HUD,
                            fontWeight: 700,
                            fontSize: isPortrait ? 17 : 14,
                            color: cat.color,
                          }}
                        >
                          Ver ↗
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}

      <AnimatedCursor
        x={cX}
        y={cY}
        clicking={linkClick}
        opacity={cOpacity}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 5: TAREA 2 (PARTE B) - CARRUSEL DE DISEÑOS + CONFIRMAR VOTO (#voteModal)
 * ============================================================================ */
const Scene5VoteCarouselAndConfirm: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Sincronizado con INSTRUCTIVO_WORD_FRAMES.s5 (carrusel: 24, Votar: 114, Confirmar: 146, categoría: 237, cambiarlo: 264)
  const wCarrusel = INSTRUCTIVO_WORD_FRAMES.s5.carrusel;
  const wVotar = INSTRUCTIVO_WORD_FRAMES.s5.Votar;
  const wConfirmar = INSTRUCTIVO_WORD_FRAMES.s5.Confirmar;
  const wCat = INSTRUCTIVO_WORD_FRAMES.s5.categoría;

  const SLIDES = [
    { title: 'Propuesta Campamento 01', img: ASSET_PATHS.INSIGNIA_2021 },
    { title: 'Fuego y Estrella 2027', img: ASSET_PATHS.INSIGNIA_2026 },
    { title: 'Sendero Austral', img: ASSET_PATHS.INSIGNIA_2024 },
  ];

  // Desliza de slide 0 -> slide 1 justo al decir "carrusel"
  const slideOffset = interpolate(frame, [wCarrusel + 2, wCarrusel + 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const activeDot = slideOffset >= 0.5 ? 1 : 0;

  // Clic en flecha derecha en wCarrusel, clic en Votar en wVotar
  const rightArrowClick = frame >= wCarrusel - 2 && frame <= wCarrusel + 8;
  const voteModalOpenAt = wVotar + 12;
  const voteModalCloseAt = wCat - 12;
  const voteBtnHover = frame >= wVotar - 18 && frame < voteModalOpenAt;
  const voteBtnClick = frame >= wVotar - 4 && frame <= wVotar + 6;

  // Fase B: #voteModal abre después de pulsar Votar hasta mostrar Tu voto
  const showVoteModal = frame >= voteModalOpenAt && frame < voteModalCloseAt;
  const voteModalEnter = interpolate(frame, [voteModalOpenAt, voteModalOpenAt + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_SPRING_MODAL,
  });

  const confirmHover = frame >= wConfirmar - 12 && frame < wConfirmar + 20;
  const confirmClick = frame >= wConfirmar - 2 && frame <= wConfirmar + 10;
  const voteSuccess = frame >= wConfirmar + 18;
  const voteSuccessSpring = spring({
    frame: Math.max(0, frame - (wConfirmar + 18)),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  // Fase C: Regresa al carrusel mostrando la insignia marcada con "♥ Tu voto" y "♥ Votado"
  const isVotedState = frame >= wConfirmar + 18;
  const showChangePill = frame >= wCat - 10;

  const cursorX = showVoteModal
    ? interpolate(frame, [voteModalOpenAt + 2, wConfirmar - 4], [width * 0.62, width * 0.51], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: EASE_OUT_EXPO,
      })
    : interpolate(frame, [4, wCarrusel - 2, wCarrusel + 32, wVotar - 6], [
        width * 0.5,
        isPortrait ? width * 0.86 : width * 0.69,
        isPortrait ? width * 0.72 : width * 0.6,
        isPortrait ? width * 0.81 : width * 0.64,
      ], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: EASE_OUT_EXPO,
      });

  const cursorY = showVoteModal
    ? interpolate(frame, [voteModalOpenAt + 2, wConfirmar - 4], [height * 0.55, isPortrait ? height * 0.588 : height * 0.645], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: EASE_OUT_EXPO,
      })
    : interpolate(frame, [4, wCarrusel - 2, wCarrusel + 32, wVotar - 6], [
        height * 0.48,
        isPortrait ? height * 0.53 : height * 0.55,
        isPortrait ? height * 0.6 : height * 0.62,
        isPortrait ? height * 0.678 : height * 0.73,
      ], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: EASE_OUT_EXPO,
      });

  const cursorOpacity = showVoteModal
    ? interpolate(frame, [voteModalOpenAt, voteModalOpenAt + 8, wConfirmar + 14, wConfirmar + 22], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : frame < voteModalOpenAt
      ? interpolate(frame, [2, 10, voteModalOpenAt - 8, voteModalOpenAt], [0, 1, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <SiteHeroBackdrop isPortrait={isPortrait} dimOpacity={0.82} />

      <AbsoluteFill
        style={{
          padding: isPortrait ? '70px 56px' : '40px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <SiteHeaderBar
          stepLabel="INSTRUCTIVO 02 · CÓMO VOTAR POR CATEGORÍA"
          isPortrait={isPortrait}
        />

        {/* Modal openVoteCategory */}
        <div
          style={{
            width: isPortrait ? 880 : 720,
            backgroundColor: SURFACE.MODAL_BG,
            border: `1px solid ${SURFACE.MODAL_BORDER}`,
            borderRadius: 24,
            padding: isPortrait ? '36px 38px' : '34px 42px',
            boxShadow: '0 25px 80px rgba(0, 0, 0, 0.6)',
            position: 'relative',
          }}
        >
          <div
            style={{
              fontFamily: FONTS.HUD,
              fontSize: isPortrait ? 18 : 15,
              color: SURFACE.TEXT_SUB,
              marginBottom: 14,
            }}
          >
            ← Volver a categorías
          </div>

          <div
            style={{
              backgroundColor: SURFACE.CAT_AMANO,
              color: '#FFFFFF',
              padding: '5px 12px',
              borderRadius: RADIUS.TAG,
              fontFamily: FONTS.HUD,
              fontSize: isPortrait ? 16 : 13,
              fontWeight: 700,
              width: 'fit-content',
              marginBottom: 12,
            }}
          >
            A MANO
          </div>

          <h2
            style={{
              margin: '0 0 8px 0',
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 38 : 31,
              color: COLORS.PAPER,
            }}
          >
            Diseños en competencia
          </h2>

          <p
            style={{
              margin: '0 0 22px 0',
              fontFamily: FONTS.HUD,
              fontSize: isPortrait ? 19 : 15,
              color: SURFACE.TEXT_SUB,
              lineHeight: 1.45,
            }}
          >
            Desliza o usa las flechas para ver todas las opciones. Haz clic en la imagen para ampliarla o pulsa votar.
          </p>

          {/* .contenedor-carrusel */}
          <div style={{ position: 'relative', width: '100%' }}>
            {/* Botón Izquierda */}
            <div
              style={{
                position: 'absolute',
                left: -18,
                top: '44%',
                transform: 'translateY(-50%)',
                width: 40,
                height: 40,
                borderRadius: '50%',
                backgroundColor: COLORS.CARD_LIGHT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                zIndex: 10,
              }}
            >
              <IconChevron dir="left" size={20} color={COLORS.INK} />
            </div>

            {/* Pista Carrusel con deslizamiento real */}
            <div style={{ overflow: 'hidden', borderRadius: 18 }}>
              <div
                style={{
                  display: 'flex',
                  width: `${SLIDES.length * 100}%`,
                  transform: `translateX(-${(slideOffset * 100) / SLIDES.length}%)`,
                }}
              >
                {SLIDES.map((slide, idx) => {
                  const marked = isVotedState && idx === 1;
                  return (
                    <div
                      key={slide.title}
                      style={{
                        width: `${100 / SLIDES.length}%`,
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          height: isPortrait ? 430 : 310,
                          borderRadius: 16,
                          backgroundColor: '#121212',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: marked
                            ? `3px solid ${COLORS.LIME}`
                            : '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        {marked && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 14,
                              right: 14,
                              backgroundColor: COLORS.LIME,
                              color: COLORS.INK,
                              padding: '6px 14px',
                              borderRadius: 20,
                              fontFamily: FONTS.HUD,
                              fontWeight: 700,
                              fontSize: isPortrait ? 16 : 14,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              zIndex: 5,
                            }}
                          >
                            <IconHeart size={14} color={COLORS.INK} filled />
                            <span>Tu voto</span>
                          </div>
                        )}
                        <Img
                          src={staticFile(slide.img)}
                          style={{
                            width: '90%',
                            height: '90%',
                            objectFit: 'contain',
                          }}
                        />
                      </div>

                      {/* Pie de cada slide: Título + Botón Votar */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 16,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: FONTS.HUD,
                            fontWeight: 700,
                            fontSize: isPortrait ? 22 : 18,
                            color: COLORS.PAPER,
                          }}
                        >
                          {slide.title}
                        </span>

                        <div
                          style={{
                            backgroundColor: marked
                              ? 'rgba(255, 255, 255, 0.14)'
                              : voteBtnHover && idx === 1
                                ? COLORS.LIME_HOVER
                                : COLORS.LIME,
                            color: marked ? '#999999' : COLORS.INK,
                            padding: isPortrait ? '10px 22px' : '9px 18px',
                            borderRadius: RADIUS.PILL,
                            fontFamily: FONTS.HUD,
                            fontWeight: 700,
                            fontSize: isPortrait ? 19 : 16,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            transform: `scale(${voteBtnClick && idx === 1 ? 0.92 : 1})`,
                          }}
                        >
                          <IconHeart
                            size={16}
                            color={marked ? '#999999' : COLORS.INK}
                            filled={marked}
                          />
                          <span>{marked ? 'Votado' : 'Votar'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Botón Derecha */}
            <div
              style={{
                position: 'absolute',
                right: -18,
                top: '44%',
                transform: `translateY(-50%) scale(${rightArrowClick ? 0.88 : 1})`,
                width: 40,
                height: 40,
                borderRadius: '50%',
                backgroundColor: rightArrowClick ? COLORS.LIME : COLORS.CARD_LIGHT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                zIndex: 10,
              }}
            >
              <IconChevron dir="right" size={20} color={COLORS.INK} />
            </div>
          </div>

          {/* .carrusel-dots */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 10,
              marginTop: 18,
            }}
          >
            {SLIDES.map((s, idx) => (
              <div
                key={s.title}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor:
                    idx === activeDot ? COLORS.LIME : 'rgba(255, 255, 255, 0.25)',
                  transform: `scale(${idx === activeDot ? 1.3 : 1})`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Regla oficial de votación */}
        <div
          style={{
            opacity: showChangePill ? 1 : 0.35,
            backgroundColor: showChangePill ? COLORS.LIME : COLORS.CARD_DARK,
            color: showChangePill ? COLORS.INK : COLORS.PAPER,
            border: `1px solid ${showChangePill ? COLORS.LIME : COLORS.BORDER}`,
            borderRadius: RADIUS.PILL,
            padding: isPortrait ? '13px 26px' : '11px 24px',
            fontFamily: FONTS.HUD,
            fontWeight: 700,
            fontSize: isPortrait ? 20 : 17,
            textAlign: 'center',
          }}
        >
          1 voto por categoría · Puedes cambiarlo en cualquier momento
        </div>
      </AbsoluteFill>

      {/* FASE B: #voteModal (.modal-voto) */}
      {showVoteModal && (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(0, 0, 0, ${0.78 * voteModalEnter})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 40,
            opacity: voteModalEnter,
            zIndex: 40,
          }}
        >
          <div
            style={{
              width: isPortrait ? 760 : 520,
              backgroundColor: SURFACE.MODAL_BG,
              border: `1px solid ${SURFACE.MODAL_BORDER}`,
              borderRadius: 24,
              padding: isPortrait ? '44px 40px' : '38px 36px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              boxShadow: '0 25px 80px rgba(0, 0, 0, 0.65)',
              position: 'relative',
              transform: `scale(${interpolate(voteModalEnter, [0, 1], [0.88, 1])})`,
            }}
          >
            <div
              style={{
                width: isPortrait ? 114 : 98,
                height: isPortrait ? 114 : 98,
                borderRadius: '50%',
                overflow: 'hidden',
                marginBottom: 18,
                border: '3px solid rgba(255, 255, 255, 0.14)',
                backgroundColor: '#121212',
              }}
            >
              <Img
                src={staticFile(ASSET_PATHS.INSIGNIA_2026)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {!voteSuccess ? (
              <>
                <div
                  style={{
                    backgroundColor: SURFACE.CAT_AMANO,
                    color: '#FFFFFF',
                    padding: '5px 12px',
                    borderRadius: RADIUS.TAG,
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 15 : 13,
                    fontWeight: 700,
                    marginBottom: 12,
                  }}
                >
                  A MANO
                </div>

                <h2
                  style={{
                    margin: '0 0 10px 0',
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: 800,
                    fontSize: isPortrait ? 33 : 26,
                    color: COLORS.PAPER,
                    lineHeight: 1.15,
                  }}
                >
                  Votar por &quot;Fuego y Estrella 2027&quot;
                </h2>

                <p
                  style={{
                    margin: '0 0 24px 0',
                    fontFamily: FONTS.HUD,
                    fontSize: isPortrait ? 19 : 15,
                    color: SURFACE.TEXT_SUB,
                    lineHeight: 1.5,
                  }}
                >
                  Confirmarás tu voto con tu cuenta de correo asociada. Si ya habías votado en esta categoría, tu voto anterior será reemplazado por este diseño.
                </p>

                <div
                  style={{
                    width: '100%',
                    backgroundColor: confirmHover ? COLORS.LIME_HOVER : COLORS.LIME,
                    color: COLORS.INK,
                    borderRadius: RADIUS.PILL,
                    padding: isPortrait ? '17px 24px' : '14px 22px',
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: isPortrait ? 22 : 18,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 9,
                    transform: `scale(${confirmClick ? 0.95 : 1})`,
                  }}
                >
                  <IconHeart size={18} color={COLORS.INK} filled />
                  <span>Confirmar voto</span>
                </div>
              </>
            ) : (
              /* #voteSuccess */
              <div
                style={{
                  padding: '24px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 16,
                  transform: `scale(${interpolate(voteSuccessSpring, [0, 1], [0.85, 1])})`,
                  opacity: voteSuccessSpring,
                }}
              >
                <IconCheckCircle size={68} color={COLORS.LIME} />
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: isPortrait ? 24 : 20,
                    color: COLORS.PAPER,
                  }}
                >
                  ¡Voto registrado! Gracias por participar.
                </div>
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      <AnimatedCursor
        x={cursorX}
        y={cursorY}
        clicking={rightArrowClick || voteBtnClick || confirmClick}
        opacity={cursorOpacity}
      />
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 6: CIERRE OFICIAL Y PLAZO (18 DE DICIEMBRE)
 * ============================================================================ */
const Scene6OutroSummary: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // Keywords: dieciocho: 39, diciembre: 55, concurso: 114, Participa: 250
  const enter = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const datePulse = spring({
    frame: Math.max(0, frame - (INSTRUCTIVO_WORD_FRAMES.s6.dieciocho - 4)),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const urlPulse = spring({
    frame: Math.max(0, frame - (INSTRUCTIVO_WORD_FRAMES.s6.concurso - 4)),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const ctaPulse = spring({
    frame: Math.max(0, frame - (INSTRUCTIVO_WORD_FRAMES.s6.Participa - 4)),
    fps,
    config: { damping: 13, stiffness: 200 },
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <AbsoluteFill
        style={{
          padding: isPortrait ? '76px 60px' : '46px 88px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          opacity: enter,
        }}
      >
        <SiteHeaderBar
          stepLabel="PLAZO OFICIAL · HASTA EL 18 DE DICIEMBRE"
          isPortrait={isPortrait}
        />

        {/* Tarjeta Fecha Clave */}
        <div
          style={{
            width: '100%',
            maxWidth: isPortrait ? 920 : 1280,
            backgroundColor: COLORS.CARD_DARK,
            border: `2px solid ${COLORS.LIME}`,
            borderRadius: RADIUS.CARD,
            padding: isPortrait ? '34px 36px' : '28px 44px',
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: isPortrait ? 'flex-start' : 'center',
            justifyContent: 'space-between',
            gap: 20,
            transform: `scale(${1 + 0.02 * (datePulse > 0 ? Math.sin(datePulse * Math.PI) : 0)})`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                backgroundColor: COLORS.LIME,
                color: COLORS.INK,
                padding: '5px 12px',
                borderRadius: RADIUS.TAG,
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 16 : 14,
                width: 'fit-content',
              }}
            >
              FECHAS CLAVE
            </div>
            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: isPortrait ? 46 : 48,
                lineHeight: 1.04,
                color: COLORS.PAPER,
              }}
            >
              Hasta el <span style={{ color: COLORS.LIME }}>18 de diciembre</span>
            </div>
          </div>

          <div
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 600,
              fontSize: isPortrait ? 21 : 18,
              color: SURFACE.TEXT_SUB,
              maxWidth: isPortrait ? '100%' : 420,
              lineHeight: 1.45,
            }}
          >
            Anuncio del ganador: <strong style={{ color: COLORS.PAPER }}>19 de diciembre</strong> en nuestra Navidad Scout.
          </div>
        </div>

        {/* Resumen 2 Tareas con el diseño exacto .card-clara / .card-oscura */}
        <div
          style={{
            width: '100%',
            maxWidth: isPortrait ? 920 : 1280,
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : 'repeat(2, 1fr)',
            gap: isPortrait ? 20 : 26,
          }}
        >
          <div
            style={{
              backgroundColor: COLORS.CARD_LIGHT,
              color: COLORS.INK,
              borderRadius: RADIUS.CARD,
              padding: isPortrait ? '30px 32px' : '30px 34px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 16 : 14,
                letterSpacing: '0.06em',
                color: COLORS.INK,
                opacity: 0.65,
              }}
            >
              TAREA 01 · SUBIR DISEÑO
            </div>
            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: isPortrait ? 32 : 28,
                lineHeight: 1.12,
              }}
            >
              Envía en tu categoría
            </div>
            <div
              style={{
                fontFamily: FONTS.HUD,
                fontSize: isPortrait ? 20 : 17,
                lineHeight: 1.45,
                color: '#333333',
              }}
            >
              Sube tu archivo PNG, JPG o PDF y elige A MANO, Talento Digital o Talento IA.
            </div>
          </div>

          <div
            style={{
              backgroundColor: COLORS.CARD_DARK,
              color: COLORS.PAPER,
              border: `1px solid ${COLORS.BORDER}`,
              borderRadius: RADIUS.CARD,
              padding: isPortrait ? '30px 32px' : '30px 34px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 16 : 14,
                letterSpacing: '0.06em',
                color: COLORS.LIME,
              }}
            >
              TAREA 02 · VOTACIONES
            </div>
            <div
              style={{
                fontFamily: FONTS.DISPLAY,
                fontWeight: 800,
                fontSize: isPortrait ? 32 : 28,
                lineHeight: 1.12,
              }}
            >
              Elige tu favorita
            </div>
            <div
              style={{
                fontFamily: FONTS.HUD,
                fontSize: isPortrait ? 20 : 17,
                lineHeight: 1.45,
                color: '#CCCCCC',
              }}
            >
              Ingresa a Ver categorías, desliza el carrusel y confirma 1 voto por categoría.
            </div>
          </div>
        </div>

        {/* Barra de URL Oficial + CTA */}
        <div
          style={{
            width: '100%',
            maxWidth: isPortrait ? 920 : 1280,
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div
            style={{
              flex: 1,
              width: isPortrait ? '100%' : 'auto',
              backgroundColor: COLORS.CARD_DARK,
              border: `2px solid ${COLORS.LIME}`,
              borderRadius: 16,
              padding: isPortrait ? '20px 26px' : '18px 30px',
              fontFamily: FONTS.HUD,
              fontWeight: 800,
              fontSize: isPortrait ? 28 : 26,
              color: COLORS.PAPER,
              textAlign: isPortrait ? 'center' : 'left',
              transform: `scale(${1 + 0.03 * (urlPulse > 0 ? Math.sin(urlPulse * Math.PI) : 0)})`,
            }}
          >
            {PORTAL_DISPLAY_URL}
          </div>

          <div
            style={{
              backgroundColor: COLORS.LIME,
              color: COLORS.INK,
              borderRadius: RADIUS.PILL,
              padding: isPortrait ? '20px 44px' : '20px 42px',
              fontFamily: FONTS.DISPLAY,
              fontWeight: 800,
              fontSize: isPortrait ? 30 : 26,
              whiteSpace: 'nowrap',
              transform: `scale(${1 + 0.06 * (ctaPulse > 0 ? Math.sin(ctaPulse * Math.PI) : 0)})`,
            }}
          >
            ¡Participa!
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * COMPOSICIÓN MAESTRA: VOZ FEMENINA DINÁMICA + MÚSICA VINYL JAZZ HIPHOP SUTIL
 * ============================================================================ */
const INSTRUCTIVO_SCENES = [
  {
    id: 's1',
    from: INSTRUCTIVO_TIMING.S1_FROM,
    dur: INSTRUCTIVO_TIMING.S1_DUR,
    delay: INSTRUCTIVO_TIMING.S1_VOICE_DELAY,
    audio: 'assets/voiceover/instructivo-s1.mp3',
    Component: Scene1Login,
  },
  {
    id: 's2',
    from: INSTRUCTIVO_TIMING.S2_FROM,
    dur: INSTRUCTIVO_TIMING.S2_DUR,
    delay: INSTRUCTIVO_TIMING.S2_VOICE_DELAY,
    audio: 'assets/voiceover/instructivo-s2.mp3',
    Component: Scene2OpenDropzone,
  },
  {
    id: 's3',
    from: INSTRUCTIVO_TIMING.S3_FROM,
    dur: INSTRUCTIVO_TIMING.S3_DUR,
    delay: INSTRUCTIVO_TIMING.S3_VOICE_DELAY,
    audio: 'assets/voiceover/instructivo-s3.mp3',
    Component: Scene3UploadFormCategories,
  },
  {
    id: 's4',
    from: INSTRUCTIVO_TIMING.S4_FROM,
    dur: INSTRUCTIVO_TIMING.S4_DUR,
    delay: INSTRUCTIVO_TIMING.S4_VOICE_DELAY,
    audio: 'assets/voiceover/instructivo-s4.mp3',
    Component: Scene4VoteCardAndCategories,
  },
  {
    id: 's5',
    from: INSTRUCTIVO_TIMING.S5_FROM,
    dur: INSTRUCTIVO_TIMING.S5_DUR,
    delay: INSTRUCTIVO_TIMING.S5_VOICE_DELAY,
    audio: 'assets/voiceover/instructivo-s5.mp3',
    Component: Scene5VoteCarouselAndConfirm,
  },
  {
    id: 's6',
    from: INSTRUCTIVO_TIMING.S6_FROM,
    dur: INSTRUCTIVO_TIMING.S6_DUR,
    delay: INSTRUCTIVO_TIMING.S6_VOICE_DELAY,
    audio: 'assets/voiceover/instructivo-s6.mp3',
    Component: Scene6OutroSummary,
  },
] as const;

function getInstructivoMusicVolume(globalFrame: number): number {
  const keys: number[] = [];
  const vols: number[] = [];

  INSTRUCTIVO_SCENES.forEach((sc, idx) => {
    const isLast = idx === INSTRUCTIVO_SCENES.length - 1;
    const vStart = sc.from + sc.delay;
    const vEnd = isLast ? sc.from + sc.dur - 26 : sc.from + sc.dur - 16;
    if (idx === 0) {
      keys.push(0, vStart);
      vols.push(0, 0.26);
    } else {
      keys.push(sc.from + 2, vStart);
      vols.push(0.4, 0.26);
    }
    if (!isLast) {
      keys.push(vEnd, sc.from + sc.dur - 4);
      vols.push(0.26, 0.4);
    } else {
      keys.push(vEnd, INSTRUCTIVO_TOTAL_FRAMES - 14, INSTRUCTIVO_TOTAL_FRAMES);
      vols.push(0.26, 0.38, 0);
    }
  });

  return interpolate(globalFrame, keys, vols, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

export const InstructivoVideo: React.FC = () => {
  ensureBrandFontsLoaded();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      <Audio
        src={staticFile('assets/audio/instructivo-jazz-bg.mp3')}
        volume={(f) => getInstructivoMusicVolume(f)}
      />

      {INSTRUCTIVO_SCENES.map(({ id, from, dur, delay, audio, Component }) => (
        <React.Fragment key={id}>
          <Sequence from={from} durationInFrames={dur}>
            <Component />
          </Sequence>
          <Sequence from={from + delay} durationInFrames={dur - delay}>
            <Audio src={staticFile(audio)} volume={1} />
          </Sequence>
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
