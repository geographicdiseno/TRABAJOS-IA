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
import { loadFont as loadBangers } from '@remotion/google-fonts/Bangers';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { CameraRig } from '../../bus/components/CameraRig';
import { AnimatedBroomLeader } from '../components/AnimatedBroomLeader';
import { ComicFrame } from '../components/ComicFrame';
import { ComicSpeechCloud } from '../components/ComicSpeechCloud';
import { YellowComicExplosion } from '../components/YellowComicExplosion';
import { ENDIRA_ASSETS, ENDIRA_COLORS, ENDIRA_FLAGS } from '../config/endiraConfig';
import { buildOutroSfxCues } from '../config/endiraSfx';
import { ENDIRA_OUTRO_FRAMES, ENDIRA_OUTRO_TIMING } from '../config/endiraVoiceTiming';

const { fontFamily: BANGERS_FONT } = loadBangers();
const { fontFamily: MONTSERRAT_FONT } = loadMontserrat('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
});

export interface Scene07OutroProps {
  /** True en composiciones aisladas (`EndiraOutro`); False dentro de `EndiraMasterVideo` */
  standaloneAudio?: boolean;
}

interface AccentStar {
  dx: number;
  dy: number;
  size: number;
  color: string;
  delay: number;
  rotSpeed: number;
}

const ENDIRA_ACCENT_STARS: readonly AccentStar[] = [
  { dx: 158, dy: -132, size: 52, color: ENDIRA_COLORS.heroYellow, delay: 14, rotSpeed: 1.5 },
  { dx: 176, dy: 112, size: 40, color: ENDIRA_COLORS.memeMagenta, delay: 20, rotSpeed: -1.8 },
  { dx: -124, dy: -146, size: 34, color: ENDIRA_COLORS.scoutBurgundy, delay: 25, rotSpeed: 1.2 },
];

/**
 * Audio autocontenido cuando el Outro se previsualiza o exporta de forma independiente (`EndiraOutro`).
 * Continúa *Take on Me* exactamente donde termina `Scene07_MapaRuta`, aplica ducking bajo el grito
 * del líder y sincroniza todos los SFX `earshot` por pico.
 */
const StandaloneOutroAudio: React.FC = () => {
  const t = ENDIRA_OUTRO_TIMING;
  const voiceStart = t.voiceDelay;
  const voiceEnd = t.voiceDelay + t.audioFrames;
  const sfxCues = buildOutroSfxCues(0);

  return (
    <>
      {ENDIRA_FLAGS.enableMusic ? (
        <Audio
          src={staticFile(ENDIRA_FLAGS.musicTrackOutro)}
          volume={(f) => {
            const masterEnv = interpolate(
              f,
              [0, 6, ENDIRA_OUTRO_FRAMES - 48, ENDIRA_OUTRO_FRAMES - 4],
              [0, 1, 1, 0],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );
            const voiceDuck =
              f >= voiceStart - 8 && f <= voiceEnd + 14
                ? interpolate(
                    f,
                    [voiceStart - 8, voiceStart - 1, voiceEnd + 2, voiceEnd + 14],
                    [1.0, 0.48, 0.48, 1.0],
                    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                  )
                : 1.0;
            return masterEnv * ENDIRA_FLAGS.musicVolume * 1.38 * voiceDuck;
          }}
        />
      ) : null}

      {ENDIRA_FLAGS.enableVoices ? (
        <Sequence from={voiceStart} durationInFrames={t.audioFrames + 12}>
          <Audio
            src={staticFile(t.voiceFile)}
            volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * 1.12)}
          />
        </Sequence>
      ) : null}

      {ENDIRA_FLAGS.enableSfx
        ? sfxCues.map((cue) => (
            <Sequence
              key={cue.id}
              from={cue.from}
              durationInFrames={cue.asset.durFrames + 2}
            >
              <Audio
                src={staticFile(cue.asset.file)}
                volume={Math.min(1, cue.volume * ENDIRA_FLAGS.sfxVolume)}
              />
            </Sequence>
          ))
        : null}
    </>
  );
};

/**
 * Escena final (Outro oficial ENDIRA):
 * 1) Entrada cómic del banner "¡NOS VEMOS EN EL ENDIRA!", escudo Santa Isabel centrado y bloque
 *    institucional actualizado ("Distrito Pila del Ganso." bajo la línea y derechos reservados abajo).
 * 2) Giro lento horario (hacia la derecha) del Logo Santa mientras se desplaza a la izquierda,
 *    revelando a su derecha la insignia ENDIRA con física elástica, destello y estrellas cómic
 *    para dejar ambos emblemas visibles a la vez.
 * 3) Pausa limpia de lectura (~2.5s).
 * 4) Irrupción eufórica del líder con escoba desde esquina inferior izquierda (9:16) o derecha (16:9),
 *    con su voz original (`Endira Hype Leader CL`) y nube cómic recordando el sábado 28 de noviembre.
 */
export const Scene07_Outro: React.FC<Scene07OutroProps> = ({
  standaloneAudio = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;
  const t = ENDIRA_OUTRO_TIMING;

  const voiceStart = t.voiceDelay;
  const voiceEnd = t.voiceDelay + t.audioFrames;

  // --- Fase 1: Entradas elásticas de apertura ---
  const badgeSpring = spring({
    frame: Math.max(0, frame - t.bannerEnter),
    fps,
    config: { damping: 9.5, stiffness: 220, mass: 0.8 },
  });
  const santaEnterSpring = spring({
    frame: Math.max(0, frame - t.santaLogoEnter),
    fps,
    config: { damping: 7.8, stiffness: 195, mass: 0.88 },
  });
  const textSpring = spring({
    frame: Math.max(0, frame - t.creditsEnter),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.85 },
  });
  const districtSpring = spring({
    frame: Math.max(0, frame - (t.creditsEnter + 12)),
    fps,
    config: { damping: 14, stiffness: 185, mass: 0.82 },
  });

  const badgeScale = interpolate(badgeSpring, [0, 1], [0.58, 1]);
  const badgeOpacity = interpolate(frame, [t.bannerEnter, t.bannerEnter + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // --- Fase 2: Logo Santa gira lentamente hacia la derecha (+360°) y se desplaza a la izquierda ---
  const logoSize = isLandscape ? 276 : 318;
  const slotHalfDist = isLandscape ? 172 : 186;

  const spinProgress = interpolate(
    frame,
    [t.santaSpinStart, t.santaSpinEnd],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.77, 0, 0.175, 1),
    },
  );
  const santaEnterScale = interpolate(santaEnterSpring, [0, 1], [0.46, 1]);
  const santaDropY = interpolate(santaEnterSpring, [0, 1], [-120, 0]);
  const santaOpacity = interpolate(frame, [t.santaLogoEnter, t.santaLogoEnter + 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const santaSoloToPairScale = interpolate(spinProgress, [0, 1], [1.08, 1.0]);
  const santaGlideX = interpolate(spinProgress, [0, 1], [0, -slotHalfDist]);
  const santaSpinDeg = interpolate(spinProgress, [0, 1], [0, 360]);
  const santaFloatY =
    frame >= t.santaSpinEnd
      ? Math.sin((frame - t.santaSpinEnd) * 0.055) * 3.0
      : 0;

  // --- Fase 2b: Insignia ENDIRA entra a la derecha con física elástica acorde al Logo Santa ---
  const endiraSpring = spring({
    frame: Math.max(0, frame - t.endiraEnter),
    fps,
    config: { damping: 8.2, stiffness: 190, mass: 0.88 },
  });
  const endiraOpacity = interpolate(frame, [t.endiraEnter, t.endiraEnter + 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const endiraDropY = interpolate(endiraSpring, [0, 1], [-115, 0]);
  const endiraScale = interpolate(endiraSpring, [0, 1], [0.46, 1]);
  const endiraTiltDeg = interpolate(endiraSpring, [0, 1], [-14, 0]);
  const endiraFloatY =
    frame >= t.endiraEnter + 44
      ? Math.sin((frame - (t.endiraEnter + 44)) * 0.055 + 1.45) * 3.0
      : 0;

  // Destello diagonal sutil cruzando la insignia ENDIRA al asentarse
  const sheenX = interpolate(
    frame,
    [t.endiraSheenStart, t.endiraSheenEnd],
    [-145, 165],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    },
  );
  const sheenOpacity = interpolate(
    frame,
    [t.endiraSheenStart, t.endiraSheenStart + 6, t.endiraSheenEnd - 6, t.endiraSheenEnd],
    [0, 0.78, 0.78, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // --- Bloque institucional y créditos ---
  const textOpacity = interpolate(frame, [t.creditsEnter, t.creditsEnter + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const textY = interpolate(textSpring, [0, 1], [26, 0]);
  const ruleScaleX = interpolate(frame, [t.creditsEnter + 8, t.creditsEnter + 22], [0.15, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.23, 1, 0.32, 1),
  });
  const districtOpacity = interpolate(
    frame,
    [t.creditsEnter + 12, t.creditsEnter + 24],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const districtY = interpolate(districtSpring, [0, 1], [18, 0]);
  const copyrightOpacity = interpolate(
    frame,
    [t.creditsEnter + 20, t.creditsEnter + 34],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // --- Fase 4: Reencuadre cinematográfico al irrumpir el líder ---
  // En 16:9 desliza a la izquierda para dar aire a la esquina inferior derecha;
  // en 9:16 el bloque parte centrado verticalmente (+340px) y sube suavemente al entrar el líder abajo-izquierda.
  const landscapeShiftX = isLandscape
    ? interpolate(frame, [t.leaderEnter, t.leaderEnter + 28], [0, -255], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.bezier(0.23, 1, 0.32, 1),
      })
    : 0;
  const portraitShiftY = !isLandscape
    ? interpolate(frame, [t.leaderEnter, t.leaderEnter + 28], [340, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.bezier(0.23, 1, 0.32, 1),
      })
    : 0;

  // --- Cámara: respiración lenta + sacudida breve al irrumpir el líder ---
  const camZoom = interpolate(frame, [0, ENDIRA_OUTRO_FRAMES], [1.0, 1.032], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const leaderShake =
    frame >= t.leaderEnter + 1 && frame <= t.leaderEnter + 17
      ? interpolate(frame, [t.leaderEnter + 1, t.leaderEnter + 17], [4.6, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  // Ráfaga amarilla muy breve de entrada para empalme limpio tras el mapa
  const introFlashOpacity = interpolate(frame, [0, 4, 14], [0.34, 0.14, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const emblemShadow =
    '0 18px 42px rgba(11, 11, 12, 0.14), 0 4px 12px rgba(11, 11, 12, 0.08), 0 0 0 6px #FFD600';

  return (
    <AbsoluteFill>
      {standaloneAudio ? <StandaloneOutroAudio /> : null}

      <ComicFrame
        panelBg={ENDIRA_COLORS.panelBg}
        showGround={false}
        actionLinesOpacity={frame >= t.leaderEnter ? 0.075 : 0.05}
        entryTiltDeg={-0.7}
        climaxAccent
      >
        <CameraRig zoom={camZoom} shakeIntensity={leaderShake}>
          {/* Bloque institucional principal (Banner + Dúo de logos + Grupo + Distrito) */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: isLandscape ? 'center' : 'flex-start',
              paddingTop: isLandscape ? 0 : 72,
              paddingBottom: isLandscape ? 58 : 0,
              paddingLeft: isLandscape ? 110 : 54,
              paddingRight: isLandscape ? 110 : 54,
              textAlign: 'center',
              transform: `translate3d(${landscapeShiftX}px, ${portraitShiftY}px, 0)`,
              willChange: 'transform',
              zIndex: 20,
            }}
          >
            {/* Banner cómic superior */}
            <div
              style={{
                fontFamily: BANGERS_FONT,
                backgroundColor: ENDIRA_COLORS.heroYellow,
                color: ENDIRA_COLORS.inkBlack,
                border: `7px solid ${ENDIRA_COLORS.pureBlack}`,
                boxShadow: `10px 10px 0 ${ENDIRA_COLORS.scoutBurgundy}`,
                padding: isLandscape ? '12px 44px' : '16px 40px',
                fontSize: isLandscape ? 66 : 76,
                letterSpacing: '0.06em',
                opacity: badgeOpacity,
                transform: `scale(${badgeScale}) rotate(-1.8deg)`,
                marginBottom: isLandscape ? 32 : 42,
                whiteSpace: 'nowrap',
              }}
            >
              ¡NOS VEMOS EN EL ENDIRA!
            </div>

            {/* Escenario de emblemas: Logo Santa gira a la derecha + desliza a la izquierda, ENDIRA aparece a la derecha */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: logoSize,
                marginBottom: isLandscape ? 30 : 38,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Logo Santa Isabel (protagonista inicial -> gira lentamente hacia la derecha y se ubica a la izquierda) */}
              <div
                style={{
                  position: 'absolute',
                  width: logoSize,
                  height: logoSize,
                  borderRadius: '50%',
                  backgroundColor: ENDIRA_COLORS.heroYellow,
                  padding: isLandscape ? 10 : 12,
                  boxSizing: 'border-box',
                  boxShadow: emblemShadow,
                  opacity: santaOpacity,
                  transform: `translate3d(${santaGlideX}px, ${santaDropY + santaFloatY}px, 0) scale(${santaEnterScale * santaSoloToPairScale}) rotate(${santaSpinDeg}deg)`,
                  transformOrigin: 'center center',
                  willChange: 'transform, opacity',
                  overflow: 'hidden',
                  zIndex: 22,
                }}
              >
                <Img
                  src={staticFile(ENDIRA_ASSETS.logoScout)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </div>

              {/* Insignia ENDIRA (aparece a la derecha con física elástica y acabado acorde al Logo Santa) */}
              {frame >= t.endiraEnter ? (
                <div
                  style={{
                    position: 'absolute',
                    width: logoSize,
                    height: logoSize,
                    transform: `translate3d(${slotHalfDist}px, ${endiraDropY + endiraFloatY}px, 0)`,
                    willChange: 'transform',
                    zIndex: 24,
                  }}
                >
                  {/* Estrellas cómic de acento alrededor de la insignia ENDIRA */}
                  {ENDIRA_ACCENT_STARS.map((st, idx) => {
                    const starStart = t.endiraEnter + st.delay;
                    const sp = spring({
                      frame: Math.max(0, frame - starStart),
                      fps,
                      config: { damping: 8, stiffness: 230, mass: 0.72 },
                    });
                    const stScale = interpolate(sp, [0, 1], [0.35, 1]);
                    const stOpacity = interpolate(frame, [starStart, starStart + 5], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    });
                    const stRot = (frame - starStart) * st.rotSpeed;
                    const scaleFactor = isLandscape ? 0.86 : 1;
                    const sz = st.size * scaleFactor;
                    return (
                      <svg
                        key={`outro-star-${idx}`}
                        viewBox="0 0 60 60"
                        style={{
                          position: 'absolute',
                          left: logoSize * 0.5 + st.dx * scaleFactor - sz * 0.5,
                          top: logoSize * 0.5 + st.dy * scaleFactor - sz * 0.5,
                          width: sz,
                          height: sz,
                          opacity: stOpacity,
                          transform: `scale(${stScale}) rotate(${stRot}deg)`,
                          pointerEvents: 'none',
                          zIndex: 30,
                        }}
                      >
                        <polygon
                          points="30,4 37,21 56,22 41,34 46,53 30,42 14,53 19,34 4,22 23,21"
                          fill={st.color}
                          stroke={ENDIRA_COLORS.pureBlack}
                          strokeWidth={4.5}
                          strokeLinejoin="round"
                        />
                      </svg>
                    );
                  })}

                  {/* Medallón circular ENDIRA con el mismo halo amarillo que el Logo Santa */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      backgroundColor: ENDIRA_COLORS.heroYellow,
                      padding: isLandscape ? 9 : 11,
                      boxSizing: 'border-box',
                      boxShadow: emblemShadow,
                      opacity: endiraOpacity,
                      transform: `scale(${endiraScale}) rotate(${endiraTiltDeg}deg)`,
                      transformOrigin: 'center center',
                      willChange: 'transform, opacity',
                      overflow: 'hidden',
                    }}
                  >
                    <Img
                      src={staticFile(ENDIRA_ASSETS.logoEndira)}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />

                    {/* Destello especular diagonal al asentarse */}
                    {sheenOpacity > 0.01 ? (
                      <div
                        style={{
                          position: 'absolute',
                          inset: -24,
                          background:
                            'linear-gradient(112deg, transparent 32%, rgba(255, 255, 255, 0.72) 50%, transparent 68%)',
                          opacity: sheenOpacity,
                          transform: `translate3d(${sheenX}%, 0, 0)`,
                          pointerEvents: 'none',
                        }}
                      />
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Créditos institucionales + Distrito Pila del Ganso. bajo la línea */}
            <div
              style={{
                opacity: textOpacity,
                transform: `translate3d(0, ${textY}px, 0)`,
                fontFamily: MONTSERRAT_FONT,
              }}
            >
              <div
                style={{
                  fontWeight: 800,
                  fontSize: isLandscape ? 40 : 44,
                  lineHeight: 1.14,
                  letterSpacing: '-0.025em',
                  color: ENDIRA_COLORS.inkBlack,
                }}
              >
                Grupo Guías y Scout
              </div>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: isLandscape ? 44 : 48,
                  lineHeight: 1.14,
                  letterSpacing: '-0.025em',
                  color: ENDIRA_COLORS.scoutBurgundy,
                  marginTop: 4,
                }}
              >
                Santa Isabel de Hungría
              </div>

              {/* Línea separadora amarilla con contorno negro */}
              <div
                style={{
                  width: isLandscape ? 104 : 112,
                  height: 7,
                  borderRadius: 999,
                  backgroundColor: ENDIRA_COLORS.heroYellow,
                  border: `2.5px solid ${ENDIRA_COLORS.pureBlack}`,
                  margin: isLandscape ? '18px auto 15px' : '20px auto 16px',
                  transform: `scaleX(${ruleScaleX})`,
                  transformOrigin: 'center center',
                }}
              />

              {/* Distrito Pila del Ganso. justo bajo la línea */}
              <div
                style={{
                  fontWeight: 800,
                  fontSize: isLandscape ? 28 : 34,
                  lineHeight: 1.2,
                  letterSpacing: '0.01em',
                  color: ENDIRA_COLORS.inkBlack,
                  opacity: districtOpacity,
                  transform: `translate3d(0, ${districtY}px, 0)`,
                }}
              >
                Distrito Pila del Ganso.
              </div>
            </div>
          </div>

          {/* Derechos reservados bajado al pie del cuadro (en zona segura ante zoom 1.032x) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: isLandscape ? 32 : 48,
              textAlign: 'center',
              fontFamily: MONTSERRAT_FONT,
              fontWeight: 600,
              fontSize: isLandscape ? 16 : 19,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'rgba(11, 11, 12, 0.54)',
              opacity: copyrightOpacity,
              transform: `translate3d(${landscapeShiftX}px, 0, 0)`,
              pointerEvents: 'none',
              zIndex: 21,
            }}
          >
            Todos los derechos reservados
          </div>

          {/* Fase 4: Irrupción cómic del líder con escoba desde la esquina + voz eufórica */}
          {frame >= t.leaderEnter ? (
            <>
              <Sequence from={t.leaderEnter} layout="none">
                {/* Explosión amarilla cómic detrás del líder en la esquina */}
                <YellowComicExplosion
                  variant="broom-original"
                  enterFrame={0}
                  baseScale={isLandscape ? 0.88 : 0.9}
                  shoutStartFrame={voiceStart - t.leaderEnter}
                  shoutEndFrame={voiceEnd - t.leaderEnter}
                  style={
                    isLandscape
                      ? {
                          position: 'absolute',
                          right: -52,
                          bottom: -14,
                          width: 540,
                          zIndex: 26,
                        }
                      : {
                          position: 'absolute',
                          left: -72,
                          bottom: 72,
                          width: 545,
                          zIndex: 26,
                        }
                  }
                />

                {/* Personaje de la escoba irrumpiendo desde esquina inferior izquierda (9:16) o derecha (16:9) */}
                <div
                  style={
                    isLandscape
                      ? {
                          position: 'absolute',
                          right: 6,
                          bottom: 2,
                          zIndex: 30,
                        }
                      : {
                          position: 'absolute',
                          left: -10,
                          bottom: 88,
                          zIndex: 30,
                        }
                  }
                >
                  <AnimatedBroomLeader
                    widthPx={isLandscape ? 405 : 435}
                    baseScale={1}
                    baseTiltDeg={isLandscape ? -9 : 8}
                    hypeIntensity={1.25}
                    enterFromX={isLandscape ? 150 : -150}
                    enterFromY={160}
                    mirrorX={isLandscape}
                    shoutStartFrame={voiceStart - t.leaderEnter}
                    shoutEndFrame={voiceEnd - t.leaderEnter}
                  />
                </div>
              </Sequence>

              {/* Nube cómic de picos gritando el recordatorio del sábado 28 de noviembre */}
              <div
                style={
                  isLandscape
                    ? {
                        position: 'absolute',
                        top: 48,
                        right: 30,
                        width: 755,
                        height: 448,
                        zIndex: 36,
                      }
                    : {
                        position: 'absolute',
                        top: 884,
                        left: 88,
                        right: 22,
                        height: 392,
                        zIndex: 36,
                      }
                }
              >
                <ComicSpeechCloud
                  variant="spiky"
                  tailDir={isLandscape ? 'right-down' : 'left-down'}
                  fillColor="#FFFFFF"
                  yellowOuterHalo
                  rotateDeg={isLandscape ? 1.5 : -1.5}
                  enterFrame={t.cloudEnter}
                  shoutStartFrame={voiceStart}
                  shoutEndFrame={voiceEnd}
                >
                  <span
                    style={{
                      fontSize: isLandscape ? 43 : 45,
                      color: ENDIRA_COLORS.inkBlack,
                      textShadow: `4px 4px 0 ${ENDIRA_COLORS.heroYellow}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ¡QUE NO SE TE OLVIDE
                  </span>
                  <span
                    style={{
                      fontSize: isLandscape ? 45 : 47,
                      color: ENDIRA_COLORS.inkBlack,
                      marginTop: 2,
                      textShadow: `4px 4px 0 ${ENDIRA_COLORS.heroYellow}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    QUE ES ESTE SÁBADO
                  </span>
                  <span
                    style={{
                      fontSize: isLandscape ? 60 : 63,
                      color: ENDIRA_COLORS.scoutRedBright,
                      marginTop: 3,
                      marginBottom: 6,
                      letterSpacing: '0.03em',
                      WebkitTextStroke: '3px #000000',
                      textShadow: `6px 6px 0 ${ENDIRA_COLORS.heroYellow}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    28 DE NOVIEMBRE!
                  </span>
                </ComicSpeechCloud>
              </div>
            </>
          ) : null}

          {/* Pulso amarillo sutil en la apertura para transición limpia desde Scene07_MapaRuta */}
          {introFlashOpacity > 0.005 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: ENDIRA_COLORS.heroYellow,
                opacity: introFlashOpacity,
                pointerEvents: 'none',
                zIndex: 42,
              }}
            />
          ) : null}
        </CameraRig>
      </ComicFrame>
    </AbsoluteFill>
  );
};
