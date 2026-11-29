import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  fontFamily as interFontFamily,
  loadFont as loadInter,
} from '@remotion/google-fonts/Inter';
import { ASSET_PATHS } from './config/theme';

export const FLIP_IT_FPS = 30 as const;
const VOICE_DELAY_FRAMES = 8;
const VOICE_FRAMES = [270, 274, 257, 306] as const; // Duración real Opción B1 a 1.0x (9.00s, 9.14s, 8.57s, 10.19s)
const BLOCK_DURATIONS = [296, 300, 283, 338] as const; // Aire natural entre tarjetas sin acelerar voz
const BLOCK_STARTS = [
  0,
  BLOCK_DURATIONS[0],
  BLOCK_DURATIONS[0] + BLOCK_DURATIONS[1],
  BLOCK_DURATIONS[0] + BLOCK_DURATIONS[1] + BLOCK_DURATIONS[2],
] as const;
export const FLIP_IT_TOTAL_FRAMES =
  BLOCK_STARTS[3] + BLOCK_DURATIONS[3]; // 1217 frames = 40.57s totales

const FLIP_TRANSITION_FRAMES = 26;
const FLIP_EASE = Easing.bezier(0.65, 0.0, 0.35, 1.0);
const PHONK_LOOP_START = 543; // 18.10s en track base
const PHONK_LOOP_SPAN = 640; // 12 compases exactos @ 135 BPM (~21.33s)

function getPhonkDuckVolume(globalFrame: number): number {
  const keys: number[] = [0, 10];
  const vols: number[] = [0, 0.055];

  BLOCK_STARTS.forEach((bStart, i) => {
    const vEnd = bStart + VOICE_DELAY_FRAMES + VOICE_FRAMES[i];
    if (i > 0) {
      keys.push(bStart, bStart + VOICE_DELAY_FRAMES);
      vols.push(0.125, 0.055);
    }
    if (i < 3) {
      keys.push(vEnd - 4, vEnd + 8);
      vols.push(0.055, 0.125);
    } else {
      keys.push(vEnd - 4, vEnd + 6, FLIP_IT_TOTAL_FRAMES);
      vols.push(0.055, 0.1, 0);
    }
  });

  return interpolate(globalFrame, keys, vols, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

let interFontsLoaded = false;

const ensureInterLoaded = (): void => {
  if (interFontsLoaded || typeof window === 'undefined') {
    return;
  }
  interFontsLoaded = true;
  loadInter('normal', {
    weights: ['500', '600', '700', '800'],
    subsets: ['latin'],
  });
};

// Paleta Oficial "Flip It" (Cero Naranjado · Cero #FFFFFF / #000000 dentro de tarjetas)
const VARIANTS = {
  PINE: { bg: '#002B1B', text: '#EC9BAD' },
  INDIGO: { bg: '#3F0071', text: '#00D632' },
  YELLOW: { bg: '#FFE800', text: '#4E4700' },
  RED: { bg: '#C81E1E', text: '#E5E600' },
} as const;

interface RamaToken {
  readonly id: string;
  readonly label: string;
  readonly bg: string;
  readonly text: string;
}

const RAMAS: readonly RamaToken[] = [
  { id: 'golondrinas', label: 'GOLONDRINAS', bg: '#2563EB', text: '#F6F4EF' },
  { id: 'manada', label: 'MANADA', bg: '#D99B00', text: '#12161F' },
  { id: 'compania', label: 'COMPAÑÍA', bg: '#0891B2', text: '#F6F4EF' },
  { id: 'tropa', label: 'TROPA', bg: '#16A34A', text: '#F6F4EF' },
  { id: 'avanzada', label: 'AVANZADA', bg: '#4338CA', text: '#F6F4EF' },
  { id: 'clan', label: 'CLAN', bg: '#DC2626', text: '#F6F4EF' },
] as const;

const RamasSpectrumBar: React.FC<{ isPortrait: boolean }> = ({ isPortrait }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${RAMAS.length}, 1fr)`,
      gap: isPortrait ? 6 : 8,
      width: '100%',
      height: isPortrait ? 11 : 10,
    }}
  >
    {RAMAS.map((rama) => (
      <div
        key={rama.id}
        style={{
          backgroundColor: rama.bg,
          borderRadius: 99,
          height: '100%',
        }}
      />
    ))}
  </div>
);

const RamasBadgesGrid: React.FC<{ isPortrait: boolean; compact?: boolean }> = ({
  isPortrait,
  compact = false,
}) => (
  <div
    style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: isPortrait ? 6 : 6,
    }}
  >
    {RAMAS.map((rama) => (
      <span
        key={rama.id}
        style={{
          backgroundColor: rama.bg,
          color: rama.text,
          fontFamily: interFontFamily,
          fontWeight: 700,
          fontSize: isPortrait ? (compact ? 14 : 15) : compact ? 13 : 15,
          letterSpacing: '-0.01em',
          padding: isPortrait ? '5px 10px' : compact ? '4px 9px' : '5px 11px',
          borderRadius: 8,
          lineHeight: 1.1,
        }}
      >
        {rama.label}
      </span>
    ))}
  </div>
);

const Pill: React.FC<{
  label: string;
  fg: string;
  bg: string;
  solid?: boolean;
  isPortrait: boolean;
}> = ({ label, fg, bg, solid = false, isPortrait }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      fontFamily: interFontFamily,
      fontWeight: 700,
      fontSize: isPortrait ? 19 : 18,
      letterSpacing: '-0.02em',
      padding: isPortrait ? '7px 16px' : '6px 15px',
      borderRadius: 999,
      width: 'fit-content',
      backgroundColor: solid ? fg : 'transparent',
      color: solid ? bg : fg,
      border: `2px solid ${fg}`,
      lineHeight: 1.1,
    }}
  >
    {label}
  </span>
);

const StepRow: React.FC<{
  left: string;
  right: string;
  fg: string;
  isPortrait: boolean;
}> = ({ left, right, fg, isPortrait }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      padding: isPortrait ? '13px 16px' : '9px 14px',
      borderRadius: 14,
      border: `2px solid ${fg}`,
      fontFamily: interFontFamily,
      fontWeight: 600,
      fontSize: isPortrait ? 21 : 19,
      letterSpacing: '-0.01em',
      lineHeight: 1.2,
    }}
  >
    <span>{left}</span>
    <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{right}</span>
  </div>
);

const BrandSeal: React.FC<{
  label: string;
  fg: string;
  filterId: string;
  isPortrait: boolean;
}> = ({ label, fg, filterId, isPortrait }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: isPortrait ? '6px 14px 6px 8px' : '5px 14px 5px 8px',
      borderRadius: 999,
      border: `2px solid ${fg}`,
      width: 'fit-content',
    }}
  >
    <Img
      src={staticFile(ASSET_PATHS.LOGO_SANTA)}
      style={{
        width: isPortrait ? 38 : 34,
        height: isPortrait ? 38 : 34,
        objectFit: 'contain',
        filter: `url(#${filterId})`,
      }}
    />
    <span
      style={{
        fontFamily: interFontFamily,
        fontWeight: 800,
        fontSize: isPortrait ? 18 : 17,
        letterSpacing: '-0.01em',
        color: fg,
      }}
    >
      {label}
    </span>
  </div>
);

interface Card3DShellProps {
  axis: 'X' | 'Y';
  angleDeg: number;
  backAxis: 'X' | 'Y';
  frontBg: string;
  frontColor: string;
  backBg: string;
  backColor: string;
  isPortrait: boolean;
  frontContent: React.ReactNode;
  backContent: React.ReactNode;
}

const Card3DShell: React.FC<Card3DShellProps> = ({
  axis,
  angleDeg,
  backAxis,
  frontBg,
  frontColor,
  backBg,
  backColor,
  isPortrait,
  frontContent,
  backContent,
}) => {
  const cardRadius = isPortrait ? 44 : 38;
  const cardPad = isPortrait ? 34 : '26px 34px';

  const baseFaceStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: cardRadius,
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    padding: cardPad,
    boxSizing: 'border-box',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    fontFamily: interFontFamily,
  };

  return (
    <div
      style={{
        perspective: '1100px',
        width: '100%',
        height: '100%',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transformStyle: 'preserve-3d',
          transformOrigin: '50% 50%',
          transform: axis === 'X' ? `rotateX(${angleDeg}deg)` : `rotateY(${angleDeg}deg)`,
        }}
      >
        <div
          style={{
            ...baseFaceStyle,
            backgroundColor: frontBg,
            color: frontColor,
          }}
        >
          {frontContent}
        </div>
        <div
          style={{
            ...baseFaceStyle,
            backgroundColor: backBg,
            color: backColor,
            transform: backAxis === 'X' ? 'rotateX(180deg)' : 'rotateY(180deg)',
          }}
        >
          {backContent}
        </div>
      </div>
    </div>
  );
};

interface CardTransformState {
  axis: 'X' | 'Y';
  deg: number;
  backAxis: 'X' | 'Y';
}

function computeChoreography(frame: number): {
  TL: CardTransformState;
  TR: CardTransformState;
  BL: CardTransformState;
  BR: CardTransformState;
  tlBackMode: 'read' | 'cover';
  blBackMode: 'read' | 'cover';
  trBackMode: 'read' | 'cover';
  brBackMode: 'read' | 'cover';
} {
  const B1 = BLOCK_STARTS[1]; // 296
  const B2 = BLOCK_STARTS[2]; // 596
  const B3 = BLOCK_STARTS[3]; // 879
  const M1 = Math.floor(B1 / 2); // 148
  const M2 = B1 + Math.floor(BLOCK_DURATIONS[1] / 2); // 446
  const M3 = B2 + Math.floor(BLOCK_DURATIONS[2] / 2); // 737
  const T = FLIP_TRANSITION_FRAMES; // 26

  // TL: Eje Y en Bloques 1-2 (frame < 420), Eje X en Bloques 3-4 (frame >= 420)
  let tlAxis: 'X' | 'Y' = frame < B2 ? 'Y' : 'X';
  let tlDeg = 0;
  if (frame < B1) {
    tlDeg = interpolate(frame, [0, T], [0, 180], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < B2) {
    tlDeg = interpolate(frame, [B1, B1 + T], [180, 0], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < B3) {
    tlDeg = interpolate(frame, [B2, B2 + T], [0, 180], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else {
    tlDeg = interpolate(frame, [B3, B3 + T], [180, 0], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  // BL: Siempre en Eje X (permutación polar)
  let blDeg = 0;
  if (frame < B1) {
    blDeg = interpolate(frame, [0, T], [0, 180], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < B2) {
    blDeg = interpolate(frame, [B1, B1 + T], [180, 0], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < B3) {
    blDeg = interpolate(frame, [B2, B2 + T], [0, 180], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else {
    blDeg = interpolate(frame, [B3, B3 + T], [180, 0], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  // TR y BR: Siempre en Eje Y, sincronizadas en el mismo plano que la retícula
  let rightColDeg = 0;
  if (frame < B1) {
    rightColDeg = 0;
  } else if (frame < B2) {
    rightColDeg = interpolate(frame, [B1, B1 + T], [0, 180], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < B3) {
    rightColDeg = interpolate(frame, [B2, B2 + T], [180, 0], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else {
    rightColDeg = interpolate(frame, [B3, B3 + T], [0, 180], {
      easing: FLIP_EASE,
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }

  return {
    TL: { axis: tlAxis, deg: tlDeg, backAxis: tlAxis },
    BL: { axis: 'X', deg: blDeg, backAxis: 'X' },
    TR: { axis: 'Y', deg: rightColDeg, backAxis: 'Y' },
    BR: { axis: 'Y', deg: rightColDeg, backAxis: 'Y' },
    tlBackMode: frame < M2 ? 'read' : 'cover',
    blBackMode: frame < M2 ? 'cover' : 'read',
    trBackMode: frame >= M1 && frame < M3 ? 'read' : 'cover',
    brBackMode: frame >= M1 && frame < M3 ? 'cover' : 'read',
  };
}

export const FlipItCamverVideo: React.FC = () => {
  ensureInterLoaded();
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isPortrait = height > width;

  const choreo = computeChoreography(frame);

  const archVertSize = isPortrait ? 132 : 92;
  const archHorizSize = isPortrait ? 100 : 94;
  const heroPrizeSize = isPortrait ? 76 : 64;
  const readTitleSize = isPortrait ? 44 : 36;
  const subtitleSize = isPortrait ? 22 : 19;
  const captionSize = isPortrait ? 19 : 17;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {/* Base Phonk (diamond_tunes-phonk-on-57sec-190824 desde 18.1s en loop de 12 compases exactos con crossfade de 5f y ducking) */}
      <Sequence from={0} durationInFrames={PHONK_LOOP_SPAN}>
        <Audio
          src={staticFile('assets/audio/diamond_tunes-phonk-on-57sec-190824.mp3')}
          startFrom={PHONK_LOOP_START}
          endAt={PHONK_LOOP_START + PHONK_LOOP_SPAN}
          volume={(f) =>
            getPhonkDuckVolume(f) *
            interpolate(f, [PHONK_LOOP_SPAN - 5, PHONK_LOOP_SPAN], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      </Sequence>
      <Sequence from={PHONK_LOOP_SPAN - 5} durationInFrames={FLIP_IT_TOTAL_FRAMES - (PHONK_LOOP_SPAN - 5)}>
        <Audio
          src={staticFile('assets/audio/diamond_tunes-phonk-on-57sec-190824.mp3')}
          startFrom={PHONK_LOOP_START - 5}
          endAt={PHONK_LOOP_START + (FLIP_IT_TOTAL_FRAMES - PHONK_LOOP_SPAN)}
          volume={(f) =>
            getPhonkDuckVolume(PHONK_LOOP_SPAN - 5 + f) *
            interpolate(f, [0, 5], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          }
        />
      </Sequence>

      {/* 4 Pistas de Locución Opción B1 a velocidad 1.0x sincronizadas por bloque */}
      {[1, 2, 3, 4].map((idx) => {
        const blockStart = BLOCK_STARTS[idx - 1];
        const blockDur = BLOCK_DURATIONS[idx - 1];
        return (
          <Sequence
            key={idx}
            from={blockStart + VOICE_DELAY_FRAMES}
            durationInFrames={blockDur - VOICE_DELAY_FRAMES}
          >
            <Audio src={staticFile(`assets/voiceover/flipit-s${idx}.mp3`)} volume={1} />
          </Sequence>
        );
      })}

      {/* Filtros SVG Duotono para LOGO_SANTA.png (Cero #FFFFFF / #000000 en tarjetas) */}
      <svg
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        <defs>
          <filter id="duotone-olive-on-canary" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0      0      0      1 0"
            />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.3059 0.3059 1.0000 1.0000" />
              <feFuncG type="table" tableValues="0.2784 0.2784 0.9098 0.9098" />
              <feFuncB type="table" tableValues="0.0000 0.0000 0.0000 0.0000" />
            </feComponentTransfer>
          </filter>

          <filter id="duotone-lemon-on-red" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0.2126 0.7152 0.0722 0 0
                0      0      0      1 0"
            />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.8980 0.8980 0.7843 0.7843" />
              <feFuncG type="table" tableValues="0.9020 0.9020 0.1176 0.1176" />
              <feFuncB type="table" tableValues="0.0000 0.0000 0.1176 0.1176" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      {/* ESCENARIO PRINCIPAL BENTO 2x2 (#000000 · CERO TEXTOS EN ESQUINAS) */}
      <div
        style={{
          width: '100%',
          height: '100%',
          padding: 42,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gridTemplateRows: 'repeat(2, 1fr)',
          gap: 24,
          boxSizing: 'border-box',
        }}
      >
        {/* ================================================================
            TARJETA 1 (TL): CATEGORÍA 01 · A MANO
           ================================================================ */}
        <Card3DShell
          axis={choreo.TL.axis}
          angleDeg={choreo.TL.deg}
          backAxis={choreo.TL.backAxis}
          frontBg={VARIANTS.PINE.bg}
          frontColor={VARIANTS.PINE.text}
          backBg={VARIANTS.INDIGO.bg}
          backColor={VARIANTS.INDIGO.text}
          isPortrait={isPortrait}
          frontContent={
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <Pill
                label="CATEGORÍA 01"
                fg={VARIANTS.PINE.text}
                bg={VARIANTS.PINE.bg}
                solid
                isPortrait={isPortrait}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  right: -4,
                  writingMode: 'vertical-rl',
                  fontSize: archVertSize,
                  fontWeight: 600,
                  letterSpacing: '-0.04em',
                  lineHeight: 0.88,
                }}
              >
                A Mano
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isPortrait ? 14 : 10,
                  maxWidth: '68%',
                }}
              >
                <div
                  style={{
                    fontSize: heroPrizeSize,
                    fontWeight: 700,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.9,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  $30.000
                </div>
                <div
                  style={{
                    fontSize: subtitleSize,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.24,
                  }}
                >
                  Dibujo físico en papel.
                  <br />
                  100% pulso y talento humano.
                </div>
                <RamasSpectrumBar isPortrait={isPortrait} />
              </div>
            </div>
          }
          backContent={
            choreo.tlBackMode === 'read' ? (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Pill
                    label="01 · A MANO"
                    fg={VARIANTS.INDIGO.text}
                    bg={VARIANTS.INDIGO.bg}
                    solid
                    isPortrait={isPortrait}
                  />
                  <Pill
                    label="PREMIO $30.000"
                    fg={VARIANTS.INDIGO.text}
                    bg={VARIANTS.INDIGO.bg}
                    isPortrait={isPortrait}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 14 : 10 }}>
                  <div
                    style={{
                      fontSize: readTitleSize,
                      fontWeight: 700,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.96,
                    }}
                  >
                    ¿CÓMO PARTICIPAR EN A MANO?
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 10 : 8 }}>
                    <StepRow
                      left="1. Dibuja tu insignia en papel"
                      right="TRAZO LIBRE"
                      fg={VARIANTS.INDIGO.text}
                      isPortrait={isPortrait}
                    />
                    <StepRow
                      left="2. Foto bien iluminada"
                      right="PNG · JPG · PDF"
                      fg={VARIANTS.INDIGO.text}
                      isPortrait={isPortrait}
                    />
                    <StepRow
                      left="3. Súbela antes del 18 DIC"
                      right="100% HUMANO"
                      fg={VARIANTS.INDIGO.text}
                      isPortrait={isPortrait}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <RamasSpectrumBar isPortrait={isPortrait} />
                  <div
                    style={{
                      fontSize: captionSize,
                      fontWeight: 700,
                      letterSpacing: '-0.01em',
                    }}
                  >
                    GANADOR CATEGORÍA A MANO: $30.000
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Pill
                    label="CATEGORÍA 01"
                    fg={VARIANTS.INDIGO.text}
                    bg={VARIANTS.INDIGO.bg}
                    isPortrait={isPortrait}
                  />
                </div>
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: -4,
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                    fontSize: archVertSize,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.88,
                  }}
                >
                  A Mano
                </div>
                <div
                  style={{
                    marginLeft: 'auto',
                    maxWidth: '68%',
                    textAlign: 'right',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      fontSize: heroPrizeSize,
                      fontWeight: 700,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.9,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    $30.000
                  </div>
                  <div
                    style={{
                      fontSize: subtitleSize,
                      fontWeight: 600,
                      letterSpacing: '-0.02em',
                      lineHeight: 1.24,
                    }}
                  >
                    Dibujo físico en papel.
                    <br />
                    100% pulso y talento humano.
                  </div>
                </div>
              </div>
            )
          }
        />

        {/* ================================================================
            TARJETA 2 (TR): CATEGORÍA 02 · DISEÑO DIGITAL
           ================================================================ */}
        <Card3DShell
          axis={choreo.TR.axis}
          angleDeg={choreo.TR.deg}
          backAxis={choreo.TR.backAxis}
          frontBg={VARIANTS.YELLOW.bg}
          frontColor={VARIANTS.YELLOW.text}
          backBg={VARIANTS.RED.bg}
          backColor={VARIANTS.RED.text}
          isPortrait={isPortrait}
          frontContent={
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <BrandSeal
                  label="CAMVER 2027"
                  fg={VARIANTS.YELLOW.text}
                  filterId="duotone-olive-on-canary"
                  isPortrait={isPortrait}
                />
                <div
                  style={{
                    fontSize: archHorizSize,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.88,
                    textAlign: 'right',
                  }}
                >
                  Digital
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 14 : 10 }}>
                <Pill
                  label="CATEGORÍA 02"
                  fg={VARIANTS.YELLOW.text}
                  bg={VARIANTS.YELLOW.bg}
                  solid
                  isPortrait={isPortrait}
                />
                <div
                  style={{
                    fontSize: heroPrizeSize,
                    fontWeight: 700,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.9,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  $20.000
                </div>
                <div
                  style={{
                    fontSize: subtitleSize,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.24,
                  }}
                >
                  Illustrator · Photoshop · Canva · Figma.
                  <br />
                  Alta resolución PNG, JPG o PDF.
                </div>
                <RamasSpectrumBar isPortrait={isPortrait} />
              </div>
            </div>
          }
          backContent={
            choreo.trBackMode === 'read' ? (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Pill
                    label="02 · DISEÑO DIGITAL"
                    fg={VARIANTS.RED.text}
                    bg={VARIANTS.RED.bg}
                    solid
                    isPortrait={isPortrait}
                  />
                  <Pill
                    label="PREMIO $20.000"
                    fg={VARIANTS.RED.text}
                    bg={VARIANTS.RED.bg}
                    isPortrait={isPortrait}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 14 : 10 }}>
                  <div
                    style={{
                      fontSize: readTitleSize,
                      fontWeight: 700,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.96,
                    }}
                  >
                    ¿CÓMO PARTICIPAR EN DIGITAL?
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 10 : 8 }}>
                    <StepRow
                      left="1. Usa tu software favorito"
                      right="ILLUSTRATOR / CANVA"
                      fg={VARIANTS.RED.text}
                      isPortrait={isPortrait}
                    />
                    <StepRow
                      left="2. Exporta en alta resolución"
                      right="PNG · JPG · PDF"
                      fg={VARIANTS.RED.text}
                      isPortrait={isPortrait}
                    />
                    <StepRow
                      left="3. Sube tu archivo al portal web"
                      right="HASTA 18 DIC"
                      fg={VARIANTS.RED.text}
                      isPortrait={isPortrait}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <RamasSpectrumBar isPortrait={isPortrait} />
                  <div
                    style={{
                      fontSize: captionSize,
                      fontWeight: 700,
                      letterSpacing: '-0.01em',
                    }}
                  >
                    GANADOR CATEGORÍA DIGITAL: $20.000
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <BrandSeal
                    label="CAMVER 2027"
                    fg={VARIANTS.RED.text}
                    filterId="duotone-lemon-on-red"
                    isPortrait={isPortrait}
                  />
                  <Pill
                    label="CATEGORÍA 02"
                    fg={VARIANTS.RED.text}
                    bg={VARIANTS.RED.bg}
                    isPortrait={isPortrait}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div
                    style={{
                      fontSize: heroPrizeSize,
                      fontWeight: 700,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.9,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    $20.000
                  </div>
                  <div
                    style={{
                      fontSize: subtitleSize,
                      fontWeight: 600,
                      letterSpacing: '-0.02em',
                      lineHeight: 1.24,
                    }}
                  >
                    Illustrator · Photoshop · Canva · Figma.
                  </div>
                </div>

                <div
                  style={{
                    fontSize: archHorizSize,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.88,
                    alignSelf: 'flex-start',
                  }}
                >
                  Digital
                </div>
              </div>
            )
          }
        />

        {/* ================================================================
            TARJETA 3 (BL): CATEGORÍA 03 · CON IA
           ================================================================ */}
        <Card3DShell
          axis={choreo.BL.axis}
          angleDeg={choreo.BL.deg}
          backAxis={choreo.BL.backAxis}
          frontBg={VARIANTS.INDIGO.bg}
          frontColor={VARIANTS.INDIGO.text}
          backBg={VARIANTS.PINE.bg}
          backColor={VARIANTS.PINE.text}
          isPortrait={isPortrait}
          frontContent={
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Pill
                  label="CATEGORÍA 03"
                  fg={VARIANTS.INDIGO.text}
                  bg={VARIANTS.INDIGO.bg}
                  solid
                  isPortrait={isPortrait}
                />
              </div>
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: -4,
                  writingMode: 'vertical-rl',
                  transform: 'rotate(180deg)',
                  fontSize: archVertSize,
                  fontWeight: 600,
                  letterSpacing: '-0.04em',
                  lineHeight: 0.88,
                }}
              >
                Con IA
              </div>
              <div
                style={{
                  marginLeft: 'auto',
                  maxWidth: '68%',
                  textAlign: 'right',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: isPortrait ? 14 : 10,
                }}
              >
                <div
                  style={{
                    fontSize: heroPrizeSize,
                    fontWeight: 700,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.9,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  $10.000
                </div>
                <div
                  style={{
                    fontSize: subtitleSize,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.24,
                  }}
                >
                  Dirección creativa + Prompting.
                  <br />
                  ¡Tú pones el corazón scout!
                </div>
                <RamasSpectrumBar isPortrait={isPortrait} />
              </div>
            </div>
          }
          backContent={
            choreo.blBackMode === 'cover' ? (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Pill
                  label="CATEGORÍA 03"
                  fg={VARIANTS.PINE.text}
                  bg={VARIANTS.PINE.bg}
                  isPortrait={isPortrait}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: -4,
                    writingMode: 'vertical-rl',
                    fontSize: archVertSize,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.88,
                  }}
                >
                  Con IA
                </div>
                <div
                  style={{
                    maxWidth: '68%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      fontSize: heroPrizeSize,
                      fontWeight: 700,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.9,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    $10.000
                  </div>
                  <div
                    style={{
                      fontSize: subtitleSize,
                      fontWeight: 600,
                      letterSpacing: '-0.02em',
                      lineHeight: 1.24,
                    }}
                  >
                    Dirección creativa + Prompting.
                    <br />
                    ¡Tú pones el corazón scout!
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Pill
                    label="03 · CON IA"
                    fg={VARIANTS.PINE.text}
                    bg={VARIANTS.PINE.bg}
                    solid
                    isPortrait={isPortrait}
                  />
                  <Pill
                    label="PREMIO $10.000"
                    fg={VARIANTS.PINE.text}
                    bg={VARIANTS.PINE.bg}
                    isPortrait={isPortrait}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 14 : 10 }}>
                  <div
                    style={{
                      fontSize: readTitleSize,
                      fontWeight: 700,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.96,
                    }}
                  >
                    ¿CÓMO PARTICIPAR CON IA?
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 10 : 8 }}>
                    <StepRow
                      left="1. Imagina y escribe tu prompt"
                      right="IDEA SCOUT"
                      fg={VARIANTS.PINE.text}
                      isPortrait={isPortrait}
                    />
                    <StepRow
                      left="2. Genera tu insignia con IA"
                      right="DIRECCIÓN"
                      fg={VARIANTS.PINE.text}
                      isPortrait={isPortrait}
                    />
                    <StepRow
                      left="3. Descarga y súbela a la web"
                      right="TODAS LAS RAMAS"
                      fg={VARIANTS.PINE.text}
                      isPortrait={isPortrait}
                    />
                  </div>
                </div>

                <RamasBadgesGrid isPortrait={isPortrait} compact />
              </div>
            )
          }
        />

        {/* ================================================================
            TARJETA 4 (BR): PREMIOS + GRAN CAMPEÓN FINAL + PORTAL WEB
           ================================================================ */}
        <Card3DShell
          axis={choreo.BR.axis}
          angleDeg={choreo.BR.deg}
          backAxis={choreo.BR.backAxis}
          frontBg={VARIANTS.RED.bg}
          frontColor={VARIANTS.RED.text}
          backBg={VARIANTS.YELLOW.bg}
          backColor={VARIANTS.YELLOW.text}
          isPortrait={isPortrait}
          frontContent={
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Pill
                  label="3 GANADORES"
                  fg={VARIANTS.RED.text}
                  bg={VARIANTS.RED.bg}
                  solid
                  isPortrait={isPortrait}
                />
                <Pill
                  label="+ $10.000 EXTRA"
                  fg={VARIANTS.RED.text}
                  bg={VARIANTS.RED.bg}
                  isPortrait={isPortrait}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 10 : 8 }}>
                <StepRow left="01 · A MANO" right="$30.000" fg={VARIANTS.RED.text} isPortrait={isPortrait} />
                <StepRow left="02 · DIGITAL" right="$20.000" fg={VARIANTS.RED.text} isPortrait={isPortrait} />
                <StepRow left="03 · CON IA" right="$10.000" fg={VARIANTS.RED.text} isPortrait={isPortrait} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 10 : 6 }}>
                <RamasSpectrumBar isPortrait={isPortrait} />
                <div style={{ fontSize: captionSize, fontWeight: 700, letterSpacing: '-0.01em' }}>
                  INSIGNIA OFICIAL + BONO CAMPEÓN
                </div>
                <div
                  style={{
                    fontSize: archHorizSize,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    lineHeight: 0.88,
                  }}
                >
                  Premios
                </div>
              </div>
            </div>
          }
          backContent={
            choreo.brBackMode === 'cover' ? (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: isPortrait ? 'column' : 'row',
                    justifyContent: 'space-between',
                    alignItems: isPortrait ? 'stretch' : 'flex-start',
                    gap: isPortrait ? 18 : 10,
                  }}
                >
                  <Pill
                    label="+ $10.000 CAMPEÓN"
                    fg={VARIANTS.YELLOW.text}
                    bg={VARIANTS.YELLOW.bg}
                    isPortrait={isPortrait}
                  />
                  <div
                    style={{
                      fontSize: isPortrait ? 92 : archHorizSize,
                      fontWeight: 600,
                      letterSpacing: '-0.04em',
                      lineHeight: 0.88,
                      textAlign: 'right',
                    }}
                  >
                    Premios
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 10 : 8 }}>
                  <StepRow left="01 · A MANO" right="$30.000" fg={VARIANTS.YELLOW.text} isPortrait={isPortrait} />
                  <StepRow left="02 · DIGITAL" right="$20.000" fg={VARIANTS.YELLOW.text} isPortrait={isPortrait} />
                  <StepRow left="03 · CON IA" right="$10.000" fg={VARIANTS.YELLOW.text} isPortrait={isPortrait} />
                </div>

                <div style={{ fontSize: captionSize, fontWeight: 700, letterSpacing: '-0.01em' }}>
                  INSIGNIA OFICIAL CAMVER 2027
                </div>
              </div>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <BrandSeal
                    label="GRAN CAMPEÓN"
                    fg={VARIANTS.YELLOW.text}
                    filterId="duotone-olive-on-canary"
                    isPortrait={isPortrait}
                  />
                  <Pill
                    label="INSIGNIA OFICIAL"
                    fg={VARIANTS.YELLOW.text}
                    bg={VARIANTS.YELLOW.bg}
                    solid
                    isPortrait={isPortrait}
                  />
                </div>

                {isPortrait ? (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div
                        style={{
                          fontSize: heroPrizeSize,
                          fontWeight: 700,
                          letterSpacing: '-0.04em',
                          lineHeight: 0.9,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        + $10.000
                      </div>
                      <div
                        style={{
                          fontSize: subtitleSize,
                          fontWeight: 600,
                          letterSpacing: '-0.02em',
                          lineHeight: 1.24,
                        }}
                      >
                        <strong>Adicionales a tu premio inicial:</strong>
                        <br />
                        A Mano: <strong>$40.000</strong> · Digital: <strong>$30.000</strong> · IA: <strong>$20.000</strong>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                        <StepRow
                          left="Sube y vota en web"
                          right="HASTA 18 DIC"
                          fg={VARIANTS.YELLOW.text}
                          isPortrait
                        />
                        <StepRow
                          left="Final Navidad Scout"
                          right="EN VIVO 19 DIC"
                          fg={VARIANTS.YELLOW.text}
                          isPortrait
                        />
                      </div>
                    </div>

                    <RamasBadgesGrid isPortrait compact />
                  </>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1.15fr',
                      gap: 20,
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div
                        style={{
                          fontSize: heroPrizeSize,
                          fontWeight: 700,
                          letterSpacing: '-0.04em',
                          lineHeight: 0.9,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        + $10.000
                      </div>
                      <div
                        style={{
                          fontSize: subtitleSize,
                          fontWeight: 600,
                          letterSpacing: '-0.02em',
                          lineHeight: 1.24,
                        }}
                      >
                        <strong>Adicionales a tu premio inicial:</strong>
                        <br />
                        A Mano: <strong>$40.000</strong> · Digital: <strong>$30.000</strong> · IA: <strong>$20.000</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <StepRow
                        left="Sube y vota en web"
                        right="HASTA 18 DIC"
                        fg={VARIANTS.YELLOW.text}
                        isPortrait={false}
                      />
                      <StepRow
                        left="Final Navidad Scout"
                        right="EN VIVO 19 DIC"
                        fg={VARIANTS.YELLOW.text}
                        isPortrait={false}
                      />
                      <RamasBadgesGrid isPortrait={false} compact />
                    </div>
                  </div>
                )}

                <div
                  style={{
                    fontSize: isPortrait ? 19 : 20,
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    padding: isPortrait ? '11px 14px' : '9px 14px',
                    borderRadius: 12,
                    border: `2px solid ${VARIANTS.YELLOW.text}`,
                    textAlign: 'center',
                    wordBreak: 'break-all',
                  }}
                >
                  concurso-insignia-ggssih.netlify.app
                </div>
              </div>
            )
          }
        />
      </div>
    </AbsoluteFill>
  );
};
