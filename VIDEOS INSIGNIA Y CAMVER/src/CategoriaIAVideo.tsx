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
  fontFamily as spaceGroteskFamily,
  loadFont as loadSpaceGrotesk,
} from '@remotion/google-fonts/SpaceGrotesk';
import {
  fontFamily as robotoFamily,
  loadFont as loadRoboto,
} from '@remotion/google-fonts/Roboto';
import {
  fontFamily as spaceMonoFamily,
  loadFont as loadSpaceMono,
} from '@remotion/google-fonts/SpaceMono';
import { ASSET_PATHS } from './config/theme';

let iaFontsLoaded = false;

const ensureIAFontsLoaded = (): void => {
  if (iaFontsLoaded || typeof window === 'undefined') {
    return;
  }
  iaFontsLoaded = true;
  loadSpaceGrotesk('normal', {
    weights: ['300', '400', '500', '600', '700'],
    subsets: ['latin'],
  });
  loadRoboto('normal', {
    weights: ['100', '300', '400', '500', '700'],
    subsets: ['latin'],
  });
  loadSpaceMono('normal', {
    weights: ['400', '700'],
    subsets: ['latin'],
  });
};

/**
 * Paleta Editorial No-Genérica:
 * Combinación de Anthropic Brand Guidelines + Sunset Boulevard (Theme Factory)
 */
const IA_PALETTE = {
  OBSIDIAN: '#141413',
  CHARCOAL_PANEL: '#1D1C1A',
  SURFACE_ELEVATED: '#252320',
  IVORY: '#FAF9F5',
  SAND_SOFT: '#E8E6DC',
  MUTED_STONE: '#B0AEA5',
  TERRACOTTA: '#D97757',
  CORAL_WARM: '#E76F51',
  SOLAR_SAND: '#E9C46A',
  STEEL_BLUE: '#6A9BCC',
  BOTANICAL_SAGE: '#788C5D',
  CYBER_TEAL: '#2A9D8F',
} as const;

/**
 * Tiempos exactos sincronizados con las locuciones generadas en public/assets/voiceover/ia-s1..s5.mp3:
 * - ia-s1.mp3: 10.70s (321f) -> 342 frames (11.40s)
 * - ia-s2.mp3: 10.20s (306f) -> 327 frames (10.90s)
 * - ia-s3.mp3: 13.06s (392f) -> 414 frames (13.80s)
 * - ia-s4.mp3: 8.02s  (240f) -> 261 frames (8.70s)
 * - ia-s5.mp3: 10.06s (302f) -> 326 frames (10.87s)
 * Total: 1670 frames (55.67s @ 30fps)
 */
export const IA_SCENE_TIMING = {
  S1_FROM: 0,
  S1_DUR: 342,
  S2_FROM: 342,
  S2_DUR: 327,
  S3_FROM: 669,
  S3_DUR: 414,
  S4_FROM: 1083,
  S4_DUR: 261,
  S5_FROM: 1344,
  S5_DUR: 326,
  TOTAL_FRAMES: 1670,
} as const;

type CornerPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/**
 * Fondo de interfaz de IA futurista cálida (Sin textos ni contadores en las esquinas)
 */
const AIWorkspaceBackdrop: React.FC<{
  readonly isPortrait: boolean;
  readonly accentMode: number;
}> = ({ isPortrait, accentMode }) => {
  const frame = useCurrentFrame();

  const orbShiftX = Math.sin(frame * 0.025) * 35;
  const orbShiftY = Math.cos(frame * 0.02) * 25;

  const accentColors = [
    [IA_PALETTE.TERRACOTTA, IA_PALETTE.STEEL_BLUE, IA_PALETTE.SOLAR_SAND],
    [IA_PALETTE.STEEL_BLUE, IA_PALETTE.TERRACOTTA, IA_PALETTE.CYBER_TEAL],
    [IA_PALETTE.SOLAR_SAND, IA_PALETTE.BOTANICAL_SAGE, IA_PALETTE.TERRACOTTA],
    [IA_PALETTE.BOTANICAL_SAGE, IA_PALETTE.SOLAR_SAND, IA_PALETTE.STEEL_BLUE],
    [IA_PALETTE.TERRACOTTA, IA_PALETTE.SOLAR_SAND, IA_PALETTE.CYBER_TEAL],
  ][accentMode % 5];

  const pad = isPortrait ? 34 : 44;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: IA_PALETTE.OBSIDIAN,
        overflow: 'hidden',
      }}
    >
      {/* Halos atmosféricos multicapa no monótonos */}
      <div
        style={{
          position: 'absolute',
          inset: -120,
          background: `
            radial-gradient(circle at ${22 + orbShiftX * 0.2}% ${24 + orbShiftY * 0.2}%, ${accentColors[0]}33 0%, transparent 46%),
            radial-gradient(circle at ${78 - orbShiftX * 0.2}% ${76 - orbShiftY * 0.2}%, ${accentColors[1]}30 0%, transparent 48%),
            radial-gradient(circle at 50% 50%, ${accentColors[2]}18 0%, transparent 58%)
          `,
        }}
      />

      {/* Matriz de puntos sutil de lienzo IA */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `radial-gradient(${IA_PALETTE.IVORY}22 1.25px, transparent 1.25px)`,
          backgroundSize: isPortrait ? '32px 32px' : '36px 36px',
          opacity: 0.55,
        }}
      />

      {/* Contenedor central de la página de IA (Dejando las esquinas limpias de HUD) */}
      <div
        style={{
          position: 'absolute',
          top: pad,
          bottom: pad,
          left: pad,
          right: pad,
          borderRadius: 32,
          border: `1.5px solid ${IA_PALETTE.IVORY}1F`,
          backgroundColor: 'rgba(29, 28, 26, 0.72)',
          boxShadow: '0 32px 80px rgba(0, 0, 0, 0.55)',
          overflow: 'hidden',
        }}
      >
        {/* Barra superior de navegador de IA */}
        <div
          style={{
            height: isPortrait ? 64 : 58,
            borderBottom: `1px solid ${IA_PALETTE.IVORY}18`,
            backgroundColor: 'rgba(20, 20, 19, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 28px',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                backgroundColor: IA_PALETTE.TERRACOTTA,
              }}
            />
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                backgroundColor: IA_PALETTE.SOLAR_SAND,
              }}
            />
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                backgroundColor: IA_PALETTE.BOTANICAL_SAGE,
              }}
            />
          </div>

          <div
            style={{
              padding: '6px 22px',
              borderRadius: 999,
              backgroundColor: 'rgba(250, 249, 245, 0.06)',
              border: `1px solid ${IA_PALETTE.IVORY}22`,
              fontFamily: spaceMonoFamily,
              fontSize: isPortrait ? 15 : 16,
              color: IA_PALETTE.SAND_SOFT,
              letterSpacing: '0.04em',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: IA_PALETTE.CYBER_TEAL,
                boxShadow: `0 0 10px ${IA_PALETTE.CYBER_TEAL}`,
              }}
            />
            <span>santabot.ggssih.ai // camver-2027</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Barra inferior de Prompt en vivo dentro de la interfaz de IA
 */
const LivePromptBar: React.FC<{
  readonly promptText: string;
  readonly isPortrait: boolean;
  readonly accentColor?: string;
}> = ({ promptText, isPortrait, accentColor = IA_PALETTE.TERRACOTTA }) => {
  const frame = useCurrentFrame();
  const typedCount = Math.min(
    promptText.length,
    Math.max(1, Math.floor(frame * 1.45))
  );
  const visiblePrompt = promptText.slice(0, typedCount);
  const cursorVisible = Math.floor(frame / 12) % 2 === 0;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: isPortrait ? 66 : 68,
        left: '50%',
        transform: 'translateX(-50%)',
        width: isPortrait ? '84%' : '72%',
        maxWidth: 1220,
        padding: isPortrait ? '16px 22px' : '15px 26px',
        borderRadius: 999,
        backgroundColor: 'rgba(20, 20, 19, 0.90)',
        border: `1.5px solid ${accentColor}77`,
        boxShadow: `0 16px 40px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(250, 249, 245, 0.06)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        zIndex: 25,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          overflow: 'hidden',
          flex: 1,
        }}
      >
        <div
          style={{
            padding: '6px 14px',
            borderRadius: 999,
            backgroundColor: accentColor,
            color: IA_PALETTE.IVORY,
            fontFamily: spaceMonoFamily,
            fontWeight: 700,
            fontSize: isPortrait ? 13 : 14,
            letterSpacing: '0.06em',
            flexShrink: 0,
          }}
        >
          SANTABOT PROMPT
        </div>
        <div
          style={{
            fontFamily: robotoFamily,
            fontWeight: 300,
            fontSize: isPortrait ? 19 : 21,
            color: IA_PALETTE.IVORY,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            letterSpacing: '0.01em',
          }}
        >
          {visiblePrompt}
          <span
            style={{
              display: 'inline-block',
              width: 9,
              height: 20,
              marginLeft: 4,
              verticalAlign: 'middle',
              backgroundColor: cursorVisible ? IA_PALETTE.SOLAR_SAND : 'transparent',
            }}
          />
        </div>
      </div>

      <div
        style={{
          padding: '6px 14px',
          borderRadius: 999,
          backgroundColor: 'rgba(233, 196, 106, 0.14)',
          border: `1px solid ${IA_PALETTE.SOLAR_SAND}55`,
          fontFamily: spaceMonoFamily,
          fontSize: 13,
          color: IA_PALETTE.SOLAR_SAND,
          flexShrink: 0,
        }}
      >
        IA ACTIVA ✦
      </div>
    </div>
  );
};

/**
 * SANTABOT: Personaje Robot estilo Claude + Nube estilo Cómic que aparece desde las esquinas
 */
const SantaBotCornerRig: React.FC<{
  readonly corner: CornerPosition;
  readonly speechText: string;
  readonly badgeLabel?: string;
  readonly isPortrait: boolean;
  readonly accentColor?: string;
}> = ({
  corner,
  speechText,
  badgeLabel = 'SANTABOT · AGENTE IA',
  isPortrait,
  accentColor = IA_PALETTE.TERRACOTTA,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const popIn = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.8 },
  });

  const floatY = Math.sin(frame * 0.14) * 7;
  const waveAngle = Math.sin(frame * 0.25) * 12;
  const isBlinking = frame % 78 >= 73;
  const mouthOpen = 3 + Math.abs(Math.sin(frame * 0.42)) * 7;

  // Texto de la nube cómic apareciendo progresivamente
  const charsToShow = Math.min(
    speechText.length,
    Math.max(8, Math.floor(frame * 2.1))
  );
  const visibleSpeech = speechText.slice(0, charsToShow);

  const isLeft = corner === 'top-left' || corner === 'bottom-left';
  const isTop = corner === 'top-left' || corner === 'top-right';

  const edgeInsetX = isPortrait ? 52 : 68;
  const edgeInsetTop = isPortrait ? 114 : 112;
  const edgeInsetBottom = isPortrait ? 148 : 136;

  const posStyle: React.CSSProperties = {
    position: 'absolute',
    zIndex: 45,
    top: isTop ? edgeInsetTop : undefined,
    bottom: !isTop ? edgeInsetBottom : undefined,
    left: isLeft ? edgeInsetX : undefined,
    right: !isLeft ? edgeInsetX : undefined,
    display: 'flex',
    flexDirection: isLeft ? 'row' : 'row-reverse',
    alignItems: 'center',
    gap: isPortrait ? 16 : 20,
    transform: `translateY(${floatY}px) scale(${interpolate(popIn, [0, 1], [0.85, 1])})`,
    opacity: interpolate(popIn, [0, 0.6], [0, 1], {
      extrapolateRight: 'clamp',
    }),
  };

  const botSize = isPortrait ? 128 : 138;

  return (
    <div style={posStyle}>
      {/* SVG de SantaBot (Inspirado en mascota robot estilo Claude en Terracota + Crema) */}
      <div
        style={{
          width: botSize,
          height: botSize * 1.05,
          flexShrink: 0,
          filter: 'drop-shadow(0 16px 26px rgba(0, 0, 0, 0.55))',
          transform: `scaleX(${isLeft ? 1 : -1})`,
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 120 128"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Antena luminosa superior */}
          <line
            x1="60"
            y1="24"
            x2="60"
            y2="9"
            stroke={IA_PALETTE.IVORY}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle
            cx="60"
            cy="9"
            r={6.5 + Math.sin(frame * 0.25) * 1.5}
            fill={IA_PALETTE.SOLAR_SAND}
            stroke={IA_PALETTE.OBSIDIAN}
            strokeWidth="3"
          />

          {/* Orejas / Sensores acústicos laterales */}
          <rect
            x="8"
            y="44"
            width="11"
            height="26"
            rx="5.5"
            fill={IA_PALETTE.STEEL_BLUE}
            stroke={IA_PALETTE.OBSIDIAN}
            strokeWidth="3.5"
          />
          <rect
            x="101"
            y="44"
            width="11"
            height="26"
            rx="5.5"
            fill={IA_PALETTE.STEEL_BLUE}
            stroke={IA_PALETTE.OBSIDIAN}
            strokeWidth="3.5"
          />

          {/* Cabeza principal Terracota estilo Claude */}
          <rect
            x="17"
            y="24"
            width="86"
            height="64"
            rx="22"
            fill={IA_PALETTE.TERRACOTTA}
            stroke={IA_PALETTE.OBSIDIAN}
            strokeWidth="4"
          />

          {/* Chispa estelar de IA en la frente */}
          <path
            d="M60 29L62.4 34.6L68 37L62.4 39.4L60 45L57.6 39.4L52 37L57.6 34.6L60 29Z"
            fill={IA_PALETTE.IVORY}
          />

          {/* Visor oscuro expresivo */}
          <rect
            x="28"
            y="44"
            width="64"
            height="34"
            rx="13"
            fill={IA_PALETTE.OBSIDIAN}
            stroke={IA_PALETTE.IVORY}
            strokeWidth="2.5"
          />

          {/* Ojos de Niño Robot con parpadeo */}
          <g
            style={{
              transform: `scaleY(${isBlinking ? 0.12 : 1})`,
              transformOrigin: '60px 58px',
            }}
          >
            <rect
              x="39"
              y="50"
              width="12"
              height="16"
              rx="6"
              fill={IA_PALETTE.SOLAR_SAND}
            />
            <circle cx="47" cy="55" r="2.8" fill={IA_PALETTE.IVORY} />

            <rect
              x="69"
              y="50"
              width="12"
              height="16"
              rx="6"
              fill={IA_PALETTE.SOLAR_SAND}
            />
            <circle cx="77" cy="55" r="2.8" fill={IA_PALETTE.IVORY} />
          </g>

          {/* Mejillas digitales cálidas */}
          <circle cx="34" cy="66" r="3.5" fill={IA_PALETTE.CORAL_WARM} opacity="0.8" />
          <circle cx="86" cy="66" r="3.5" fill={IA_PALETTE.CORAL_WARM} opacity="0.8" />

          {/* Boca animada sincronizada con el habla */}
          <rect
            x="52"
            y={70 - mouthOpen * 0.4}
            width="16"
            height={mouthOpen}
            rx="4"
            fill={IA_PALETTE.CYBER_TEAL}
          />

          {/* Torso compacto Marfil con núcleo Salvia */}
          <rect
            x="33"
            y="91"
            width="54"
            height="28"
            rx="11"
            fill={IA_PALETTE.IVORY}
            stroke={IA_PALETTE.OBSIDIAN}
            strokeWidth="4"
          />
          <rect
            x="46"
            y="98"
            width="28"
            height="14"
            rx="4"
            fill={IA_PALETTE.BOTANICAL_SAGE}
          />

          {/* Brazo saludando animadamente */}
          <g
            style={{
              transform: `rotate(${waveAngle}deg)`,
              transformOrigin: '87px 98px',
            }}
          >
            <path
              d="M87 98C98 92 106 83 110 73"
              stroke={IA_PALETTE.TERRACOTTA}
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle
              cx="110"
              cy="73"
              r="6.5"
              fill={IA_PALETTE.SOLAR_SAND}
              stroke={IA_PALETTE.OBSIDIAN}
              strokeWidth="3"
            />
          </g>
        </svg>
      </div>

      {/* NUBE DE DIÁLOGO ESTILO CÓMIC */}
      <div
        style={{
          position: 'relative',
          backgroundColor: IA_PALETTE.IVORY,
          color: IA_PALETTE.OBSIDIAN,
          border: `3.5px solid ${IA_PALETTE.OBSIDIAN}`,
          borderRadius: 34,
          padding: isPortrait ? '16px 22px' : '18px 26px',
          maxWidth: isPortrait ? 520 : 540,
          boxShadow: `8px 8px 0px ${accentColor}`,
        }}
      >
        {/* Burbujas conectoras estilo nube de cómic apuntando a SantaBot */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: isLeft ? -18 : undefined,
            right: !isLeft ? -18 : undefined,
            transform: 'translateY(-50%)',
            width: 20,
            height: 20,
            borderRadius: '50%',
            backgroundColor: IA_PALETTE.IVORY,
            border: `3.5px solid ${IA_PALETTE.OBSIDIAN}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '64%',
            left: isLeft ? -31 : undefined,
            right: !isLeft ? -31 : undefined,
            transform: 'translateY(-50%)',
            width: 12,
            height: 12,
            borderRadius: '50%',
            backgroundColor: accentColor,
            border: `3px solid ${IA_PALETTE.OBSIDIAN}`,
          }}
        />

        {/* Encabezado de la nube cómic con nombre SANTABOT y ondas de voz */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 6,
          }}
        >
          <span
            style={{
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: isPortrait ? 13 : 14,
              color: accentColor,
              letterSpacing: '0.06em',
            }}
          >
            {badgeLabel}
          </span>

          {/* Ecualizador de voz en tiempo real */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 16 }}>
            {[0, 1, 2, 3, 4].map((barIdx) => {
              const barH =
                5 + Math.abs(Math.sin(frame * 0.35 + barIdx * 0.9)) * 11;
              return (
                <span
                  key={barIdx}
                  style={{
                    width: 3.5,
                    height: barH,
                    borderRadius: 99,
                    backgroundColor:
                      barIdx % 2 === 0 ? accentColor : IA_PALETTE.CYBER_TEAL,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Texto de instrucción hablado por SantaBot (Tipografía Roboto delgada) */}
        <div
          style={{
            fontFamily: robotoFamily,
            fontWeight: 400,
            fontSize: isPortrait ? 22 : 23,
            lineHeight: 1.32,
            color: IA_PALETTE.OBSIDIAN,
            letterSpacing: '-0.01em',
          }}
        >
          “{visibleSpeech}”
        </div>
      </div>
    </div>
  );
};

/**
 * ESCENA 1: Bienvenida de SantaBot + Logo Oficial GGSSIH
 */
const Scene1_BienvenidaSantaBot: React.FC<{ readonly isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // SantaBot inicia en la esquina superior izquierda y a mitad de escena salta a la esquina inferior derecha
  const activeCorner: CornerPosition =
    frame < 175 ? 'top-left' : 'bottom-right';

  const cardIn = spring({
    frame: frame - 8,
    fps,
    config: { damping: 16, stiffness: 100 },
  });

  const ringAngle = frame * 0.8;

  return (
    <AbsoluteFill>
      <AIWorkspaceBackdrop isPortrait={isPortrait} accentMode={0} />

      <SantaBotCornerRig
        corner={activeCorner}
        speechText="¡Bip-bup! ¡Hola explorador! Soy SantaBot, tu agente digital. ¿Listo para crear la insignia CAMVER 2027 con inteligencia artificial?"
        badgeLabel="SANTABOT // CONECTADO"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.TERRACOTTA}
      />

      {/* Contenido Central de la Interfaz */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isPortrait ? '220px 64px 200px' : '150px 120px 140px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'center',
            gap: isPortrait ? 34 : 52,
            transform: `scale(${interpolate(cardIn, [0, 1], [0.92, 1])})`,
            opacity: interpolate(cardIn, [0, 1], [0, 1]),
          }}
        >
          {/* Emblema con Logo Oficial del Grupo (LOGO_SANTA.png) */}
          <div
            style={{
              position: 'relative',
              width: isPortrait ? 210 : 220,
              height: isPortrait ? 210 : 220,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {/* Anillo orbital punteado */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: `2px dashed ${IA_PALETTE.TERRACOTTA}88`,
                transform: `rotate(${ringAngle}deg)`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 14,
                borderRadius: '50%',
                border: `1.5px solid ${IA_PALETTE.STEEL_BLUE}66`,
              }}
            />
            <div
              style={{
                width: isPortrait ? 156 : 164,
                height: isPortrait ? 156 : 164,
                borderRadius: 36,
                backgroundColor: IA_PALETTE.IVORY,
                border: `4px solid ${IA_PALETTE.TERRACOTTA}`,
                boxShadow: '0 20px 45px rgba(0, 0, 0, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <Img
                src={staticFile(ASSET_PATHS.LOGO_SANTA)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            </div>
          </div>

          {/* Bloque Tipográfico Delgado (Space Grotesk Light + Roboto Thin/Light) */}
          <div
            style={{
              textAlign: isPortrait ? 'center' : 'left',
              maxWidth: isPortrait ? 820 : 860,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '7px 18px',
                borderRadius: 999,
                backgroundColor: `${IA_PALETTE.BOTANICAL_SAGE}33`,
                border: `1px solid ${IA_PALETTE.BOTANICAL_SAGE}`,
                fontFamily: spaceMonoFamily,
                fontSize: isPortrait ? 15 : 16,
                color: IA_PALETTE.SOLAR_SAND,
                marginBottom: 18,
              }}
            >
              <span>CONCURSO OFICIAL DE INSIGNIA · GGSSIH</span>
            </div>

            <div
              style={{
                fontFamily: spaceGroteskFamily,
                fontWeight: 300,
                fontSize: isPortrait ? 60 : 68,
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
                color: IA_PALETTE.IVORY,
                marginBottom: 18,
              }}
            >
              EL FUTURO DE{' '}
              <span
                style={{
                  fontWeight: 600,
                  color: IA_PALETTE.TERRACOTTA,
                }}
              >
                CAMVER 2027
              </span>{' '}
              COMIENZA CON TU{' '}
              <span
                style={{
                  fontWeight: 500,
                  color: IA_PALETTE.SOLAR_SAND,
                  textDecoration: 'underline',
                  textDecorationColor: IA_PALETTE.STEEL_BLUE,
                  textUnderlineOffset: 8,
                }}
              >
                IDEA
              </span>
            </div>

            <div
              style={{
                fontFamily: robotoFamily,
                fontWeight: 300,
                fontSize: isPortrait ? 26 : 28,
                lineHeight: 1.45,
                color: IA_PALETTE.SAND_SOFT,
              }}
            >
              Entra al estudio creativo de{' '}
              <strong style={{ fontWeight: 500, color: IA_PALETTE.IVORY }}>
                SantaBot
              </strong>{' '}
              y transforma tu imaginación scout en un diseño inolvidable.
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <LivePromptBar
        promptText="/iniciar sesion_creativa --agente SantaBot --concurso 'Insignia CAMVER 2027'"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.TERRACOTTA}
      />
    </AbsoluteFill>
  );
};

/**
 * ESCENA 2: Presentación de la Tercera Categoría Oficial (Creación con IA)
 */
const Scene2_ExplosionCategoriaIA: React.FC<{ readonly isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // SantaBot se asoma por la esquina superior derecha y luego baja a la inferior izquierda
  const activeCorner: CornerPosition =
    frame < 165 ? 'top-right' : 'bottom-left';

  const reveal = spring({
    frame: frame - 6,
    fps,
    config: { damping: 15, stiffness: 110 },
  });

  const tags = [
    { label: '✦ TUS PALABRAS DIBUJAN', color: IA_PALETTE.TERRACOTTA },
    { label: '✦ ESTILO FUTURISTA', color: IA_PALETTE.STEEL_BLUE },
    { label: '✦ IDENTIDAD SCOUT', color: IA_PALETTE.SOLAR_SAND },
    { label: '✦ CAMVER 2027', color: IA_PALETTE.BOTANICAL_SAGE },
  ];

  return (
    <AbsoluteFill>
      <AIWorkspaceBackdrop isPortrait={isPortrait} accentMode={1} />

      <SantaBotCornerRig
        corner={activeCorner}
        speechText="¡Atención! Te presento la tercera categoría oficial del concurso: ¡Creación con Inteligencia Artificial! Donde tus ideas y palabras se transforman en diseño."
        badgeLabel="SANTABOT // CATEGORÍA 03"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.STEEL_BLUE}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isPortrait ? '220px 56px 200px' : '150px 110px 140px',
        }}
      >
        <div
          style={{
            textAlign: 'center',
            maxWidth: 1280,
            transform: `translateY(${interpolate(reveal, [0, 1], [28, 0])}px)`,
            opacity: interpolate(reveal, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 24px',
              borderRadius: 999,
              backgroundColor: `${IA_PALETTE.SOLAR_SAND}22`,
              border: `1.5px solid ${IA_PALETTE.SOLAR_SAND}`,
              fontFamily: spaceMonoFamily,
              fontWeight: 700,
              fontSize: isPortrait ? 16 : 18,
              color: IA_PALETTE.SOLAR_SAND,
              letterSpacing: '0.08em',
              marginBottom: 22,
            }}
          >
            TERCERA CATEGORÍA OFICIAL DEL CONCURSO
          </div>

          <div
            style={{
              fontFamily: robotoFamily,
              fontWeight: 100,
              fontSize: isPortrait ? 44 : 52,
              letterSpacing: '0.12em',
              color: IA_PALETTE.SAND_SOFT,
              textTransform: 'uppercase',
              marginBottom: 8,
            }}
          >
            CATEGORÍA DE DISEÑO
          </div>

          <div
            style={{
              fontFamily: spaceGroteskFamily,
              fontWeight: 300,
              fontSize: isPortrait ? 76 : 96,
              lineHeight: 1.02,
              letterSpacing: '-0.035em',
              color: IA_PALETTE.IVORY,
              marginBottom: 28,
            }}
          >
            INTELIGENCIA{' '}
            <span
              style={{
                fontWeight: 600,
                color: IA_PALETTE.TERRACOTTA,
                padding: '0 18px',
                borderRadius: 20,
                backgroundColor: `${IA_PALETTE.TERRACOTTA}24`,
                border: `2px solid ${IA_PALETTE.TERRACOTTA}88`,
              }}
            >
              ARTIFICIAL
            </span>
          </div>

          {/* Chips de conceptos que reaccionan en secuencia */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 16,
              marginTop: 18,
            }}
          >
            {tags.map((t, i) => {
              const chipPop = spring({
                frame: frame - 24 - i * 10,
                fps,
                config: { damping: 14, stiffness: 130 },
              });
              return (
                <div
                  key={t.label}
                  style={{
                    padding: isPortrait ? '12px 22px' : '12px 26px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(20, 20, 19, 0.85)',
                    border: `2px solid ${t.color}`,
                    fontFamily: robotoFamily,
                    fontWeight: 300,
                    fontSize: isPortrait ? 20 : 22,
                    color: IA_PALETTE.IVORY,
                    transform: `scale(${interpolate(chipPop, [0, 1], [0.85, 1])})`,
                    opacity: interpolate(chipPop, [0, 1], [0, 1]),
                    boxShadow: `0 10px 24px rgba(0,0,0,0.35)`,
                  }}
                >
                  {t.label}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>

      <LivePromptBar
        promptText="/seleccionar_categoria --modo 'Creación con Inteligencia Artificial' --agente SantaBot"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.STEEL_BLUE}
      />
    </AbsoluteFill>
  );
};

/**
 * ESCENA 3: Los 3 Pasos para Participar (Guiados por SantaBot saltando de esquina)
 */
const Scene3_TresPasosIA: React.FC<{ readonly isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // SantaBot se cambia de esquina mientras explica cada paso
  const activeCorner: CornerPosition =
    frame < 140
      ? 'top-left'
      : frame < 275
      ? 'top-right'
      : 'bottom-right';

  const steps = [
    {
      num: 'PASO 01',
      title: 'IMAGINA Y ESCRIBE',
      desc: 'Redacta una instrucción creativa (prompt) describiendo los símbolos, aventura y espíritu de CAMVER 2027.',
      tag: 'TU IDEA EN PALABRAS',
      accent: IA_PALETTE.TERRACOTTA,
      bgTint: 'rgba(217, 119, 87, 0.16)',
      delay: 12,
    },
    {
      num: 'PASO 02',
      title: 'GENERA CON LA IA',
      desc: 'Usa tu generador de IA favorito para darle forma a tu insignia y ajusta los detalles hasta que luzca genial.',
      tag: 'CREACIÓN DIGITAL',
      accent: IA_PALETTE.STEEL_BLUE,
      bgTint: 'rgba(106, 155, 204, 0.16)',
      delay: 115,
    },
    {
      num: 'PASO 03',
      title: 'DESCARGA Y SÚBELA',
      desc: 'Guarda tu insignia en alta calidad y súbela directamente al portal web oficial del concurso.',
      tag: 'LISTA PARA VOTACIÓN',
      accent: IA_PALETTE.SOLAR_SAND,
      bgTint: 'rgba(120, 140, 93, 0.22)',
      delay: 225,
    },
  ];

  return (
    <AbsoluteFill>
      <AIWorkspaceBackdrop isPortrait={isPortrait} accentMode={2} />

      <SantaBotCornerRig
        corner={activeCorner}
        speechText="¡Participar es súper fácil! Paso uno: escribe una instrucción creativa con tu idea. Paso dos: genera tu insignia con IA. ¡Y paso tres: descárgala y súbela a la web!"
        badgeLabel="SANTABOT // 3 PASOS"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.SOLAR_SAND}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isPortrait ? '235px 54px 205px' : '170px 88px 150px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1520,
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            gap: isPortrait ? 22 : 28,
            alignItems: 'stretch',
            justifyContent: 'center',
          }}
        >
          {steps.map((st, idx) => {
            const cardSpring = spring({
              frame: frame - st.delay,
              fps,
              config: { damping: 15, stiffness: 115 },
            });
            const isHighlighted =
              (idx === 0 && frame >= 12 && frame < 115) ||
              (idx === 1 && frame >= 115 && frame < 225) ||
              (idx === 2 && frame >= 225);

            return (
              <div
                key={st.num}
                style={{
                  flex: 1,
                  borderRadius: 26,
                  padding: isPortrait ? '24px 28px' : '32px 30px',
                  backgroundColor: st.bgTint,
                  border: `2.5px solid ${
                    isHighlighted ? st.accent : `${st.accent}66`
                  }`,
                  boxShadow: isHighlighted
                    ? `0 22px 48px rgba(0,0,0,0.5), 6px 6px 0px ${st.accent}`
                    : '0 12px 30px rgba(0,0,0,0.3)',
                  transform: `translateY(${interpolate(
                    cardSpring,
                    [0, 1],
                    [35, 0]
                  )}px) scale(${isHighlighted ? 1.02 : 0.98})`,
                  opacity: interpolate(cardSpring, [0, 1], [0, 1]),
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: isPortrait ? 10 : 18,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: spaceMonoFamily,
                        fontWeight: 700,
                        fontSize: isPortrait ? 16 : 18,
                        color: st.accent,
                        padding: '4px 14px',
                        borderRadius: 999,
                        backgroundColor: 'rgba(20, 20, 19, 0.75)',
                        border: `1px solid ${st.accent}`,
                      }}
                    >
                      {st.num}
                    </span>
                    <span
                      style={{
                        fontFamily: spaceMonoFamily,
                        fontSize: 13,
                        color: IA_PALETTE.SAND_SOFT,
                      }}
                    >
                      {st.tag}
                    </span>
                  </div>

                  <div
                    style={{
                      fontFamily: spaceGroteskFamily,
                      fontWeight: 500,
                      fontSize: isPortrait ? 32 : 36,
                      letterSpacing: '-0.02em',
                      color: IA_PALETTE.IVORY,
                      marginBottom: 10,
                    }}
                  >
                    {st.title}
                  </div>

                  <div
                    style={{
                      fontFamily: robotoFamily,
                      fontWeight: 300,
                      fontSize: isPortrait ? 21 : 22,
                      lineHeight: 1.42,
                      color: IA_PALETTE.SAND_SOFT,
                    }}
                  >
                    {st.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      <LivePromptBar
        promptText="/flujo_santabot 1:Escribe_tu_Prompt -> 2:Genera_con_IA -> 3:Sube_a_la_Web_Oficial"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.SOLAR_SAND}
      />
    </AbsoluteFill>
  );
};

/**
 * ESCENA 4: Co-Creación (Circuitos de SantaBot + Corazón Scout 100% Tuyo)
 */
const Scene4_CorazonScoutIA: React.FC<{ readonly isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeCorner: CornerPosition =
    frame < 130 ? 'bottom-left' : 'top-right';

  const cardIn = spring({
    frame: frame - 6,
    fps,
    config: { damping: 14, stiffness: 110 },
  });

  const paletteSwatches = [
    { name: 'Terracota', hex: IA_PALETTE.TERRACOTTA },
    { name: 'Arena Solar', hex: IA_PALETTE.SOLAR_SAND },
    { name: 'Azul Acero', hex: IA_PALETTE.STEEL_BLUE },
    { name: 'Verde Salvia', hex: IA_PALETTE.BOTANICAL_SAGE },
    { name: 'Marfil Luz', hex: IA_PALETTE.IVORY },
  ];

  return (
    <AbsoluteFill>
      <AIWorkspaceBackdrop isPortrait={isPortrait} accentMode={3} />

      <SantaBotCornerRig
        corner={activeCorner}
        speechText="Recuerda: yo pongo los algoritmos y los circuitos... ¡pero la imaginación, las ideas y el corazón scout son cien por ciento tuyos!"
        badgeLabel="SANTABOT // CO-CREACIÓN"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.BOTANICAL_SAGE}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isPortrait ? '220px 56px 200px' : '150px 110px 145px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1220,
            borderRadius: 32,
            padding: isPortrait ? '38px 34px' : '46px 56px',
            backgroundColor: 'rgba(20, 20, 19, 0.84)',
            border: `2px solid ${IA_PALETTE.SOLAR_SAND}88`,
            boxShadow: `0 28px 65px rgba(0,0,0,0.55), 8px 8px 0px ${IA_PALETTE.TERRACOTTA}`,
            textAlign: 'center',
            transform: `scale(${interpolate(cardIn, [0, 1], [0.92, 1])})`,
            opacity: interpolate(cardIn, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              fontFamily: spaceMonoFamily,
              fontSize: isPortrait ? 15 : 17,
              color: IA_PALETTE.SOLAR_SAND,
              letterSpacing: '0.1em',
              marginBottom: 14,
            }}
          >
            FUSIÓN PERFECTA: TALENTO HUMANO + INTELIGENCIA ARTIFICIAL
          </div>

          <div
            style={{
              fontFamily: spaceGroteskFamily,
              fontWeight: 300,
              fontSize: isPortrait ? 52 : 66,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: IA_PALETTE.IVORY,
              marginBottom: 20,
            }}
          >
            LA IA PONE LOS{' '}
            <span style={{ fontWeight: 500, color: IA_PALETTE.STEEL_BLUE }}>
              CIRCUITOS
            </span>
            ,{' '}
            <br />
            ¡TÚ PONES EL{' '}
            <span style={{ fontWeight: 600, color: IA_PALETTE.TERRACOTTA }}>
              CORAZÓN SCOUT
            </span>
            !
          </div>

          <div
            style={{
              fontFamily: robotoFamily,
              fontWeight: 300,
              fontSize: isPortrait ? 24 : 26,
              color: IA_PALETTE.SAND_SOFT,
              maxWidth: 920,
              margin: '0 auto 28px',
              lineHeight: 1.4,
            }}
          >
            Cada gran imagen generada nace de una mente creativa que sabe qué
            historia contar para <strong style={{ color: IA_PALETTE.IVORY }}>CAMVER 2027</strong>.
          </div>

          {/* Muestras de color y armonía visual */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 14,
            }}
          >
            {paletteSwatches.map((sw, i) => {
              const swPop = spring({
                frame: frame - 18 - i * 8,
                fps,
                config: { damping: 14, stiffness: 130 },
              });
              return (
                <div
                  key={sw.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 18px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(250, 249, 245, 0.06)',
                    border: `1.5px solid ${sw.hex}`,
                    transform: `scale(${interpolate(swPop, [0, 1], [0.8, 1])})`,
                    opacity: interpolate(swPop, [0, 1], [0, 1]),
                  }}
                >
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: '50%',
                      backgroundColor: sw.hex,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: robotoFamily,
                      fontWeight: 300,
                      fontSize: 17,
                      color: IA_PALETTE.IVORY,
                    }}
                  >
                    {sw.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>

      <LivePromptBar
        promptText="/sintetizar --creatividad_humana 100% --espiritu_scout GGSSIH --agente SantaBot"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.BOTANICAL_SAGE}
      />
    </AbsoluteFill>
  );
};

/**
 * ESCENA 5: Cierre y Portal Oficial de Subida (CTA)
 */
const Scene5_CierrePortalWeb: React.FC<{ readonly isPortrait: boolean }> = ({
  isPortrait,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeCorner: CornerPosition =
    frame < 160 ? 'top-left' : 'bottom-right';

  const ctaIn = spring({
    frame: frame - 6,
    fps,
    config: { damping: 14, stiffness: 110 },
  });

  const pulseScale = 1 + Math.sin(frame * 0.16) * 0.018;

  return (
    <AbsoluteFill>
      <AIWorkspaceBackdrop isPortrait={isPortrait} accentMode={4} />

      <SantaBotCornerRig
        corner={activeCorner}
        speechText="¡Haz que tu idea llegue al futuro! Entra hoy a la página oficial, sube tu insignia y participa. ¡Cambio y fuera, nos vemos en CAMVER 2027!"
        badgeLabel="SANTABOT // SUBE TU DISEÑO"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.TERRACOTTA}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isPortrait ? '220px 52px 200px' : '150px 100px 140px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            maxWidth: 1240,
            transform: `scale(${interpolate(ctaIn, [0, 1], [0.9, 1])})`,
            opacity: interpolate(ctaIn, [0, 1], [0, 1]),
          }}
        >
          {/* Logo Oficial + Insignia de cierre */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: IA_PALETTE.IVORY,
              border: `3px solid ${IA_PALETTE.TERRACOTTA}`,
              boxShadow: '0 14px 32px rgba(0,0,0,0.4)',
              marginBottom: 24,
            }}
          >
            <Img
              src={staticFile(ASSET_PATHS.LOGO_SANTA)}
              style={{
                width: isPortrait ? 54 : 58,
                height: isPortrait ? 54 : 58,
                objectFit: 'contain',
              }}
            />
            <div style={{ textAlign: 'left' }}>
              <div
                style={{
                  fontFamily: spaceMonoFamily,
                  fontWeight: 700,
                  fontSize: 13,
                  color: IA_PALETTE.TERRACOTTA,
                }}
              >
                GRUPO GUÍAS Y SCOUTS SANTA INÉS · GGSSIH
              </div>
              <div
                style={{
                  fontFamily: spaceGroteskFamily,
                  fontWeight: 600,
                  fontSize: 22,
                  color: IA_PALETTE.OBSIDIAN,
                }}
              >
                CONCURSO OFICIAL INSIGNIA CAMVER 2027
              </div>
            </div>
          </div>

          <div
            style={{
              fontFamily: spaceGroteskFamily,
              fontWeight: 300,
              fontSize: isPortrait ? 52 : 64,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: IA_PALETTE.IVORY,
              marginBottom: 24,
            }}
          >
            ¡SUBE TU PROPUESTA EN LA{' '}
            <span style={{ fontWeight: 600, color: IA_PALETTE.SOLAR_SAND }}>
              PÁGINA OFICIAL
            </span>
            !
          </div>

          {/* Tarjeta Protagonista con la URL Oficial */}
          <div
            style={{
              transform: `scale(${pulseScale})`,
              padding: isPortrait ? '24px 32px' : '26px 48px',
              borderRadius: 28,
              backgroundColor: 'rgba(217, 119, 87, 0.20)',
              border: `3px solid ${IA_PALETTE.TERRACOTTA}`,
              boxShadow: `0 24px 55px rgba(0,0,0,0.55), 8px 8px 0px ${IA_PALETTE.SOLAR_SAND}`,
            }}
          >
            <div
              style={{
                fontFamily: robotoFamily,
                fontWeight: 300,
                fontSize: isPortrait ? 18 : 20,
                color: IA_PALETTE.SAND_SOFT,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: 8,
              }}
            >
              PORTAL WEB DE RECEPCIÓN DE TRABAJOS · CATEGORÍA IA
            </div>
            <div
              style={{
                fontFamily: spaceMonoFamily,
                fontWeight: 700,
                fontSize: isPortrait ? 30 : 44,
                color: IA_PALETTE.IVORY,
                letterSpacing: '-0.01em',
              }}
            >
              concurso-insignia-ggssih.netlify.app
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <LivePromptBar
        promptText="https://concurso-insignia-ggssih.netlify.app -> [SUBIR INSIGNIA CATEGORÍA IA]"
        isPortrait={isPortrait}
        accentColor={IA_PALETTE.TERRACOTTA}
      />
    </AbsoluteFill>
  );
};

/**
 * Composición Principal Adaptativa (16:9 y 9:16) — Categoría Inteligencia Artificial
 */
export const CategoriaIAVideo: React.FC = () => {
  ensureIAFontsLoaded();

  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  // Curva de música de fondo futurista abstracta calibrada (0.11) para dar estilo sin saturar la voz
  const bgMusicVolume = interpolate(
    frame,
    [0, 25, IA_SCENE_TIMING.TOTAL_FRAMES - 45, IA_SCENE_TIMING.TOTAL_FRAMES],
    [0, 0.11, 0.11, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  );

  return (
    <AbsoluteFill style={{ backgroundColor: IA_PALETTE.OBSIDIAN }}>
      {/* Música de fondo futurista abstracta */}
      <Audio
        src={staticFile(
          'assets/audio/comastudio-floating-abstract_reinvention-142819 (1).mp3'
        )}
        volume={bgMusicVolume}
      />

      {/* ESCENA 1: Bienvenida de SantaBot + Logo Oficial */}
      <Sequence
        from={IA_SCENE_TIMING.S1_FROM}
        durationInFrames={IA_SCENE_TIMING.S1_DUR}
      >
        <Scene1_BienvenidaSantaBot isPortrait={isPortrait} />
        <Sequence from={6}>
          <Audio src={staticFile('assets/voiceover/ia-s1.mp3')} volume={1} />
        </Sequence>
      </Sequence>

      {/* ESCENA 2: Presentación de la Categoría IA */}
      <Sequence
        from={IA_SCENE_TIMING.S2_FROM}
        durationInFrames={IA_SCENE_TIMING.S2_DUR}
      >
        <Scene2_ExplosionCategoriaIA isPortrait={isPortrait} />
        <Sequence from={6}>
          <Audio src={staticFile('assets/voiceover/ia-s2.mp3')} volume={1} />
        </Sequence>
      </Sequence>

      {/* ESCENA 3: Los 3 Pasos en la Interfaz IA */}
      <Sequence
        from={IA_SCENE_TIMING.S3_FROM}
        durationInFrames={IA_SCENE_TIMING.S3_DUR}
      >
        <Scene3_TresPasosIA isPortrait={isPortrait} />
        <Sequence from={6}>
          <Audio src={staticFile('assets/voiceover/ia-s3.mp3')} volume={1} />
        </Sequence>
      </Sequence>

      {/* ESCENA 4: Co-Creación (Circuitos + Corazón Scout) */}
      <Sequence
        from={IA_SCENE_TIMING.S4_FROM}
        durationInFrames={IA_SCENE_TIMING.S4_DUR}
      >
        <Scene4_CorazonScoutIA isPortrait={isPortrait} />
        <Sequence from={6}>
          <Audio src={staticFile('assets/voiceover/ia-s4.mp3')} volume={1} />
        </Sequence>
      </Sequence>

      {/* ESCENA 5: Cierre y Portal Oficial (CTA) */}
      <Sequence
        from={IA_SCENE_TIMING.S5_FROM}
        durationInFrames={IA_SCENE_TIMING.S5_DUR}
      >
        <Scene5_CierrePortalWeb isPortrait={isPortrait} />
        <Sequence from={6}>
          <Audio src={staticFile('assets/voiceover/ia-s5.mp3')} volume={1} />
        </Sequence>
      </Sequence>
    </AbsoluteFill>
  );
};

