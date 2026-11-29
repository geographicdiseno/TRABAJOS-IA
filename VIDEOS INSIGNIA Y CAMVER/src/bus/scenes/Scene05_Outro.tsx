import React, { useId } from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { CameraRig } from '../components/CameraRig';
import { SmartAsset } from '../components/SmartAsset';
import { ASSETS, COLORS } from '../config/projectConfig';

const { fontFamily: MONTSERRAT_FONT } = loadMontserrat('normal', {
  weights: ['500', '700', '800'],
  subsets: ['latin'],
});

const WIPE_OUT_END = 18;
const LOGO_ENTER_FRAME = 10;
const TITLE_ENTER_FRAME = 34;
const DIVIDER_ENTER_FRAME = 46;
const RIGHTS_ENTER_FRAME = 54;
const FINALE_PULSE_FRAME = 175;

/**
 * Escena 5 (1500–1740f | 0:25.0–0:29.0 | Responsiva 9:16 y 16:9):
 * Cierre institucional con transición limpia desde el mapa, entrada elástica
 * en rebote del logo Santa Isabel de Hungría y créditos finales.
 */
export const Scene05_Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const sheenId = `outro-sheen-${uid}`;

  // --- 1. Remate de la cortina de transición amarilla/negra entrando desde Escena 4 (0..18f) ---
  const wipeProgress = interpolate(frame, [0, WIPE_OUT_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // --- 2. Logo en rebote elástico (caída + squash & stretch sutil + pulso en remate musical) ---
  const logoBounce = spring({
    frame: Math.max(0, frame - LOGO_ENTER_FRAME),
    fps,
    config: { damping: 7.2, stiffness: 195, mass: 0.9 },
  });
  const logoOpacity = interpolate(frame, [LOGO_ENTER_FRAME, LOGO_ENTER_FRAME + 7], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const logoDropY = interpolate(logoBounce, [0, 1], [isLandscape ? -130 : -170, 0]);
  const logoBaseScale = interpolate(logoBounce, [0, 1], [0.28, 1]);

  // Micro squash-and-stretch táctil al aterrizar el primer rebote
  const squashEnvelope = interpolate(
    frame,
    [LOGO_ENTER_FRAME + 10, LOGO_ENTER_FRAME + 15, LOGO_ENTER_FRAME + 22, LOGO_ENTER_FRAME + 30],
    [0, 1, -0.45, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const scaleX = logoBaseScale * (1 + squashEnvelope * 0.085);
  const scaleY = logoBaseScale * (1 - squashEnvelope * 0.075);

  // Micro-pulso sincronizado con el remate final "WOO!" de la música (~f 175)
  const finalePulse = interpolate(
    frame,
    [FINALE_PULSE_FRAME - 2, FINALE_PULSE_FRAME + 5, FINALE_PULSE_FRAME + 22],
    [1, 1.045, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );

  // Anillo expansivo dorado al aterrizar el logo
  const ringProgress = interpolate(frame, [LOGO_ENTER_FRAME + 8, LOGO_ENTER_FRAME + 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ringOpacity = interpolate(ringProgress, [0, 0.18, 1], [0, 0.72, 0]);
  const ringScale = interpolate(ringProgress, [0, 1], [0.78, 1.46]);

  // Destello diagonal elegante sobre el escudo (coherente con Escena 2)
  const sheenPos = interpolate(frame, [66, 124], [-60, 175], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const sheenOpacity = interpolate(frame, [66, 80, 110, 124], [0, 0.75, 0.75, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // --- 3. Tipografía escalonada (Nombre del Grupo + barra acento + Derechos reservados) ---
  const titleSpring = spring({
    frame: Math.max(0, frame - TITLE_ENTER_FRAME),
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.85 },
  });
  const titleOpacity = interpolate(frame, [TITLE_ENTER_FRAME, TITLE_ENTER_FRAME + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titleY = interpolate(titleSpring, [0, 1], [28, 0]);

  const dividerScaleX = interpolate(frame, [DIVIDER_ENTER_FRAME, DIVIDER_ENTER_FRAME + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const rightsSpring = spring({
    frame: Math.max(0, frame - RIGHTS_ENTER_FRAME),
    fps,
    config: { damping: 16, stiffness: 150, mass: 0.9 },
  });
  const rightsOpacity = interpolate(frame, [RIGHTS_ENTER_FRAME, RIGHTS_ENTER_FRAME + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rightsY = interpolate(rightsSpring, [0, 1], [18, 0]);

  // Respiración muy sutil de cámara
  const camZoom = interpolate(frame, [0, 240], [1.0, 1.028], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Dimensiones responsivas calibradas para 9:16 y 16:9
  const logoSize = isLandscape ? 290 : 350;
  const titleFontSize = isLandscape ? 44 : 46;
  const rightsFontSize = isLandscape ? 20 : 22;

  return (
    <CameraRig zoom={camZoom}>
      <AbsoluteFill
        style={{
          backgroundColor: '#0B0B0C',
          overflow: 'hidden',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {/* Fondo editorial en capas: superficie carbón + halo cálido sutil + marco de precisión */}
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(255, 214, 0, 0.13) 0%, rgba(255, 214, 0, 0.03) 44%, rgba(11, 11, 12, 0) 76%)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: isLandscape ? 36 : 44,
            border: '1px solid rgba(255, 214, 0, 0.16)',
            borderRadius: 24,
            pointerEvents: 'none',
          }}
        />
        {/* Esquinas técnicas sutiles */}
        {[
          { top: isLandscape ? 36 : 44, left: isLandscape ? 36 : 44, bT: true, bL: true },
          { top: isLandscape ? 36 : 44, right: isLandscape ? 36 : 44, bT: true, bR: true },
          { bottom: isLandscape ? 36 : 44, left: isLandscape ? 36 : 44, bB: true, bL: true },
          { bottom: isLandscape ? 36 : 44, right: isLandscape ? 36 : 44, bB: true, bR: true },
        ].map((corner, i) => (
          <div
            key={`corner-${i}`}
            style={{
              position: 'absolute',
              top: corner.top,
              bottom: corner.bottom,
              left: corner.left,
              right: corner.right,
              width: 34,
              height: 34,
              borderTop: corner.bT ? `3px solid ${COLORS.heroYellow}` : undefined,
              borderBottom: corner.bB ? `3px solid ${COLORS.heroYellow}` : undefined,
              borderLeft: corner.bL ? `3px solid ${COLORS.heroYellow}` : undefined,
              borderRight: corner.bR ? `3px solid ${COLORS.heroYellow}` : undefined,
              opacity: 0.72,
              pointerEvents: 'none',
            }}
          />
        ))}

        {/* Bloque central: Logo en rebote + Nombre del Grupo + Derechos Reservados */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isLandscape ? '0 120px' : '0 76px',
            textAlign: 'center',
            zIndex: 10,
          }}
        >
          {/* Contenedor del logo con anillo expansivo y sombra multicapa */}
          <div
            style={{
              position: 'relative',
              width: logoSize,
              height: logoSize,
              marginBottom: isLandscape ? 42 : 54,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Onda de impacto dorada al rebotar el logo */}
            {ringOpacity > 0.01 ? (
              <div
                style={{
                  position: 'absolute',
                  inset: -8,
                  borderRadius: '50%',
                  border: `4px solid ${COLORS.heroYellow}`,
                  opacity: ringOpacity,
                  transform: `scale(${ringScale})`,
                  pointerEvents: 'none',
                }}
              />
            ) : null}

            {/* Escudo Santa con rebote elástico */}
            <div
              style={{
                position: 'relative',
                width: logoSize,
                height: logoSize,
                borderRadius: '50%',
                opacity: logoOpacity,
                transform: `translate3d(0, ${logoDropY}px, 0) scale(${scaleX * finalePulse}, ${scaleY * finalePulse})`,
                transformOrigin: 'center bottom',
                boxShadow:
                  '0 24px 60px rgba(0, 0, 0, 0.72), 0 0 0 5px rgba(255, 214, 0, 0.92), 0 0 36px rgba(255, 214, 0, 0.22)',
                overflow: 'hidden',
                backgroundColor: COLORS.heroYellow,
              }}
            >
              <SmartAsset
                src={ASSETS.logoScout.src}
                fallbackType="logo-scout"
                flipX={ASSETS.logoScout.flipX}
                scale={ASSETS.logoScout.scale}
                offsetX={ASSETS.logoScout.offsetX}
                offsetY={ASSETS.logoScout.offsetY}
                width="100%"
                height="100%"
              />

              {/* Destello diagonal de acabado estudio */}
              <svg
                viewBox="0 0 100 100"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: sheenOpacity,
                  mixBlendMode: 'screen',
                  pointerEvents: 'none',
                }}
              >
                <defs>
                  <linearGradient
                    id={sheenId}
                    x1={`${sheenPos - 35}%`}
                    y1={`${sheenPos - 35}%`}
                    x2={`${sheenPos + 35}%`}
                    y2={`${sheenPos + 35}%`}
                  >
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                    <stop offset="46%" stopColor={COLORS.heroYellow} stopOpacity="0.22" />
                    <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.72" />
                    <stop offset="54%" stopColor={COLORS.heroYellow} stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="50" fill={`url(#${sheenId})`} />
              </svg>
            </div>
          </div>

          {/* Nombre oficial del grupo */}
          <div
            style={{
              fontFamily: MONTSERRAT_FONT,
              fontWeight: 800,
              fontSize: titleFontSize,
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: '#F7F5EE',
              maxWidth: isLandscape ? 1240 : 880,
              opacity: titleOpacity,
              transform: `translate3d(0, ${titleY}px, 0)`,
              textShadow: '0 4px 20px rgba(0, 0, 0, 0.55)',
            }}
          >
            {isLandscape ? (
              <>
                Grupo Guías y Scout{' '}
                <span style={{ color: COLORS.heroYellow }}>Santa Isabel de Hungría</span>
              </>
            ) : (
              <>
                <div>Grupo Guías y Scout</div>
                <div style={{ color: COLORS.heroYellow, marginTop: 4 }}>
                  Santa Isabel de Hungría
                </div>
              </>
            )}
          </div>

          {/* Separador dorado de precisión */}
          <div
            style={{
              width: isLandscape ? 96 : 84,
              height: 4,
              borderRadius: 999,
              backgroundColor: COLORS.heroYellow,
              marginTop: isLandscape ? 26 : 30,
              marginBottom: isLandscape ? 22 : 26,
              transform: `scaleX(${dividerScaleX})`,
              transformOrigin: 'center center',
              opacity: 0.9,
            }}
          />

          {/* Leyenda inferior de derechos */}
          <div
            style={{
              fontFamily: MONTSERRAT_FONT,
              fontWeight: 500,
              fontSize: rightsFontSize,
              lineHeight: 1.4,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'rgba(247, 245, 238, 0.64)',
              opacity: rightsOpacity,
              transform: `translate3d(0, ${rightsY}px, 0)`,
            }}
          >
            Todos los derechos reservados
          </div>
        </div>

        {/* Salida de la cortina de transición amarilla/negra (0..18f) para empalme fluido desde Escena 4 */}
        {frame < WIPE_OUT_END ? (
          <AbsoluteFill style={{ zIndex: 40, pointerEvents: 'none', overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: COLORS.heroYellow,
                transform: `translate3d(${interpolate(wipeProgress, [0, 1], [0, width], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px, 0, 0)`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: '#0B0B0C',
                transform: `translate3d(${interpolate(wipeProgress, [0, 0.84], [0, width], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px, 0, 0)`,
              }}
            />
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>
    </CameraRig>
  );
};
