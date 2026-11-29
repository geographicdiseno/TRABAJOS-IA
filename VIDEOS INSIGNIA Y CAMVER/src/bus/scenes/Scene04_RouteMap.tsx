import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { loadFont as loadBangers } from '@remotion/google-fonts/Bangers';
import { CameraRig } from '../components/CameraRig';
import { SmartAsset } from '../components/SmartAsset';
import { ASSETS, COLORS, TRIP_INFO } from '../config/projectConfig';

const { fontFamily: BANGERS_FONT } = loadBangers();

const MAP_W = 2752;
const MAP_H = 1536;

// Coordenadas normalizadas medidas directamente sobre el trazado amarillo de mapa-ruta.jpg
const ROUTE_POINTS: readonly [number, number][] = [
  [0.348, 0.178], // Punto A: Santiago - Plaza del Cristo
  [0.348, 0.273],
  [0.355, 0.378],
  [0.349, 0.43],
  [0.342, 0.534],
  [0.338, 0.638],
  [0.338, 0.72], // Giro en Ruta 5 hacia San Carlos
  [0.403, 0.72],
  [0.469, 0.698],
  [0.534, 0.653],
  [0.567, 0.618], // Cima curva cordillerana
  [0.6, 0.652],
  [0.632, 0.684],
  [0.66, 0.708], // Punto B: Camping Don Memo - San Fabián de Alico
];

const CUMULATIVE_LEN: number[] = [0];
for (let i = 1; i < ROUTE_POINTS.length; i++) {
  const dx = (ROUTE_POINTS[i][0] - ROUTE_POINTS[i - 1][0]) * MAP_W;
  const dy = (ROUTE_POINTS[i][1] - ROUTE_POINTS[i - 1][1]) * MAP_H;
  CUMULATIVE_LEN.push(CUMULATIVE_LEN[i - 1] + Math.hypot(dx, dy));
}
const TOTAL_ROUTE_LEN = CUMULATIVE_LEN[CUMULATIVE_LEN.length - 1];

interface RouteSample {
  x: number;
  y: number;
  dx: number;
  dy: number;
  onEastLeg: boolean;
}

function sampleRoute(progress: number): RouteSample {
  const clamped = Math.max(0, Math.min(1, progress));
  const targetDist = clamped * TOTAL_ROUTE_LEN;

  let segIdx = 0;
  for (let i = 1; i < CUMULATIVE_LEN.length; i++) {
    if (CUMULATIVE_LEN[i] >= targetDist) {
      segIdx = i - 1;
      break;
    }
    segIdx = i - 1;
  }

  const segStart = CUMULATIVE_LEN[segIdx];
  const segEnd = CUMULATIVE_LEN[segIdx + 1] ?? TOTAL_ROUTE_LEN;
  const localT = segEnd > segStart ? (targetDist - segStart) / (segEnd - segStart) : 0;

  const [x0, y0] = ROUTE_POINTS[segIdx];
  const [x1, y1] = ROUTE_POINTS[segIdx + 1] ?? ROUTE_POINTS[segIdx];

  return {
    x: x0 + (x1 - x0) * localT,
    y: y0 + (y1 - y0) * localT,
    dx: (x1 - x0) * MAP_W,
    dy: (y1 - y0) * MAP_H,
    onEastLeg: segIdx >= 6,
  };
}

interface Vec2 {
  x: number;
  y: number;
}

interface ComicBoxVariantSpec {
  tl: Vec2;
  tr: Vec2;
  br: Vec2;
  bl: Vec2;
  radius: number;
  shadowOffset: Vec2;
  bottomTailU: number;
  bottomTailHookX: number;
  tailWidth: number;
  tailDropY: number;
  accentRightTop: boolean;
}

// 7 variaciones sutiles del globo rectangular sesgado con cola curva (mismo lenguaje gráfico de la referencia, sin puntos halftone)
const COMIC_BOX_VARIANTS: readonly ComicBoxVariantSpec[] = [
  {
    // 0: ¡SALIDA! — inclinación clásica ascendente izquierda->derecha (fiel a la imagen guía)
    tl: { x: 40, y: 74 },
    tr: { x: 598, y: 50 },
    br: { x: 572, y: 264 },
    bl: { x: 58, y: 282 },
    radius: 24,
    shadowOffset: { x: 11, y: 11 },
    bottomTailU: 0.72,
    bottomTailHookX: 46,
    tailWidth: 66,
    tailDropY: 60,
    accentRightTop: true,
  },
  {
    // 1: DISTANCIA — inclinación inversa dinámica para contraste visual
    tl: { x: 38, y: 54 },
    tr: { x: 598, y: 72 },
    br: { x: 584, y: 280 },
    bl: { x: 56, y: 264 },
    radius: 22,
    shadowOffset: { x: 10, y: 12 },
    bottomTailU: 0.34,
    bottomTailHookX: -42,
    tailWidth: 62,
    tailDropY: 58,
    accentRightTop: false,
  },
  {
    // 2: TIEMPO DE VIAJE — trapecio heroico ligeramente más ancho arriba
    tl: { x: 34, y: 58 },
    tr: { x: 604, y: 54 },
    br: { x: 580, y: 274 },
    bl: { x: 60, y: 278 },
    radius: 24,
    shadowOffset: { x: 11, y: 11 },
    bottomTailU: 0.62,
    bottomTailHookX: 38,
    tailWidth: 64,
    tailDropY: 56,
    accentRightTop: true,
  },
  {
    // 3: ¡LLEGAMOS! — diagonal alegre más marcada y esquinas algo más amplias
    tl: { x: 42, y: 72 },
    tr: { x: 602, y: 48 },
    br: { x: 576, y: 266 },
    bl: { x: 56, y: 280 },
    radius: 28,
    shadowOffset: { x: 12, y: 11 },
    bottomTailU: 0.74,
    bottomTailHookX: 50,
    tailWidth: 68,
    tailDropY: 60,
    accentRightTop: true,
  },
  {
    // 4: ¡TODOS VIENEN ZZZ! — contorno ligeramente más suave/relajado de regreso
    tl: { x: 42, y: 60 },
    tr: { x: 596, y: 68 },
    br: { x: 578, y: 276 },
    bl: { x: 54, y: 270 },
    radius: 30,
    shadowOffset: { x: 10, y: 11 },
    bottomTailU: 0.38,
    bottomTailHookX: -38,
    tailWidth: 64,
    tailDropY: 56,
    accentRightTop: false,
  },
  {
    // 5: EN UN ABRIR / Y CERRAR DE OJOS... — caja con mayor altura interior para las 2 líneas
    tl: { x: 36, y: 60 },
    tr: { x: 604, y: 48 },
    br: { x: 582, y: 282 },
    bl: { x: 52, y: 290 },
    radius: 24,
    shadowOffset: { x: 11, y: 12 },
    bottomTailU: 0.74,
    bottomTailHookX: 46,
    tailWidth: 66,
    tailDropY: 54,
    accentRightTop: true,
  },
  {
    // 6: PLAZA DEL CRISTO — remate clásico fiel a la silueta guía
    tl: { x: 38, y: 68 },
    tr: { x: 600, y: 50 },
    br: { x: 576, y: 268 },
    bl: { x: 56, y: 282 },
    radius: 24,
    shadowOffset: { x: 12, y: 12 },
    bottomTailU: 0.68,
    bottomTailHookX: 44,
    tailWidth: 66,
    tailDropY: 58,
    accentRightTop: true,
  },
];

function lerpPt(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function moveToward(from: Vec2, to: Vec2, dist: number): Vec2 {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: from.x + (dx / len) * dist, y: from.y + (dy / len) * dist };
}

function buildComicBoxGeometry(
  spec: ComicBoxVariantSpec,
  tailSide: 'left' | 'right' | 'bottom',
): {
  outlinePath: string;
  innerCreases: string[];
  shadowOffset: Vec2;
} {
  const { tl, tr, br, bl, radius: r } = spec;

  // Puntos de tangencia de las 4 esquinas redondeadas (sentido horario)
  const tlOut = moveToward(tl, tr, r);
  const trIn = moveToward(tr, tl, r);
  const trOut = moveToward(tr, br, r);
  const brIn = moveToward(br, tr, r);
  const brOut = moveToward(br, bl, r);
  const blIn = moveToward(bl, br, r);
  const blOut = moveToward(bl, tl, r);
  const tlIn = moveToward(tl, bl, r);

  // Posición y dirección de la cola curva integrada sobre el borde inferior (u: 0 en BL -> 1 en BR)
  const tailU =
    tailSide === 'left'
      ? 0.23
      : tailSide === 'right'
        ? 0.78
        : spec.bottomTailU;
  const hookX =
    tailSide === 'left'
      ? -Math.abs(spec.bottomTailHookX)
      : tailSide === 'right'
        ? Math.abs(spec.bottomTailHookX)
        : spec.bottomTailHookX;

  const bottomLen = Math.hypot(br.x - bl.x, br.y - bl.y) || 1;
  const halfU = (spec.tailWidth * 0.5) / bottomLen;
  const uLeft = Math.max(0.11, Math.min(0.82, tailU - halfU));
  const uRight = Math.max(uLeft + 0.08, Math.min(0.89, tailU + halfU));

  const pTailLeft = lerpPt(bl, br, uLeft);
  const pTailRight = lerpPt(bl, br, uRight);
  const pTailMid = lerpPt(bl, br, (uLeft + uRight) * 0.5);
  const tip: Vec2 = {
    x: pTailMid.x + hookX,
    y: pTailMid.y + spec.tailDropY,
  };

  // Curvas cuadráticas de la cola tipo media luna afilada (sin costuras ni cruce)
  let cRightToTip: Vec2;
  let cTipToLeft: Vec2;
  if (hookX >= 0) {
    cRightToTip = {
      x: pTailRight.x - 10,
      y: pTailRight.y + (tip.y - pTailRight.y) * 0.56,
    };
    cTipToLeft = {
      x: pTailLeft.x + (tip.x - pTailLeft.x) * 0.34,
      y: pTailLeft.y + (tip.y - pTailLeft.y) * 0.58,
    };
  } else {
    cRightToTip = {
      x: pTailRight.x + (tip.x - pTailRight.x) * 0.34,
      y: pTailRight.y + (tip.y - pTailRight.y) * 0.58,
    };
    cTipToLeft = {
      x: pTailLeft.x + 10,
      y: pTailLeft.y + (tip.y - pTailLeft.y) * 0.56,
    };
  }

  const f = (n: number) => n.toFixed(1);
  const outlinePath = [
    `M ${f(tlOut.x)} ${f(tlOut.y)}`,
    `L ${f(trIn.x)} ${f(trIn.y)}`,
    `Q ${f(tr.x)} ${f(tr.y)} ${f(trOut.x)} ${f(trOut.y)}`,
    `L ${f(brIn.x)} ${f(brIn.y)}`,
    `Q ${f(br.x)} ${f(br.y)} ${f(brOut.x)} ${f(brOut.y)}`,
    `L ${f(pTailRight.x)} ${f(pTailRight.y)}`,
    `Q ${f(cRightToTip.x)} ${f(cRightToTip.y)} ${f(tip.x)} ${f(tip.y)}`,
    `Q ${f(cTipToLeft.x)} ${f(cTipToLeft.y)} ${f(pTailLeft.x)} ${f(pTailLeft.y)}`,
    `L ${f(blIn.x)} ${f(blIn.y)}`,
    `Q ${f(bl.x)} ${f(bl.y)} ${f(blOut.x)} ${f(blOut.y)}`,
    `L ${f(tlIn.x)} ${f(tlIn.y)}`,
    `Q ${f(tl.x)} ${f(tl.y)} ${f(tlOut.x)} ${f(tlOut.y)}`,
    'Z',
  ].join(' ');

  // Trazos finos interiores de tinta en las esquinas (como en el dibujo de referencia)
  const inset = 13;
  const ir = Math.max(8, r - 10);
  const inTL = { x: tl.x + inset, y: tl.y + inset };
  const inTR = { x: tr.x - inset, y: tr.y + inset };
  const inBR = { x: br.x - inset, y: br.y - inset };
  const inBL = { x: bl.x + inset, y: bl.y - inset };

  const makeCornerCrease = (corner: Vec2, sideA: Vec2, sideB: Vec2, lenA: number, lenB: number) => {
    const aStart = moveToward(corner, sideA, lenA);
    const aBend = moveToward(corner, sideA, ir);
    const bBend = moveToward(corner, sideB, ir);
    const bEnd = moveToward(corner, sideB, lenB);
    return `M ${f(aStart.x)} ${f(aStart.y)} L ${f(aBend.x)} ${f(aBend.y)} Q ${f(corner.x)} ${f(corner.y)} ${f(bBend.x)} ${f(bBend.y)} L ${f(bEnd.x)} ${f(bEnd.y)}`;
  };

  const innerCreases = spec.accentRightTop
    ? [
        makeCornerCrease(inBL, inTL, inBR, 44, 62), // Escuadra interior inferior-izquierda
        makeCornerCrease(inTR, inTL, inBR, 34, 34), // Detalle interior superior-derecha
        makeCornerCrease(inBR, inTR, inBL, 28, 18), // Remate corto junto a la cola
      ]
    : [
        makeCornerCrease(inBR, inTR, inBL, 44, 62), // Escuadra interior inferior-derecha
        makeCornerCrease(inTL, inTR, inBL, 34, 34), // Detalle interior superior-izquierda
        makeCornerCrease(inBL, inTL, inBR, 28, 18), // Remate corto junto a la cola
      ];

  return {
    outlinePath,
    innerCreases,
    shadowOffset: spec.shadowOffset,
  };
}

interface ComicCloudProps {
  variant?: number;
  badgeText: string;
  mainText: string;
  mainLine2?: string;
  subText: string;
  fillColor: string;
  badgeBg: string;
  badgeColor?: string;
  mainColor?: string;
  subColor?: string;
  rotateDeg: number;
  enterFrame: number;
  exitFrame?: number;
  tailSide?: 'left' | 'right' | 'bottom';
  scaleFactor: number;
  style?: React.CSSProperties;
}

const ComicCloud: React.FC<ComicCloudProps> = ({
  variant = 0,
  badgeText,
  mainText,
  mainLine2,
  subText,
  fillColor,
  badgeBg,
  badgeColor = '#FFFFFF',
  mainColor = '#0B0B0B',
  subColor = '#0B0B0B',
  rotateDeg,
  enterFrame,
  exitFrame,
  tailSide = 'bottom',
  scaleFactor,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < enterFrame - 2) {
    return null;
  }

  const popIn = spring({
    frame: Math.max(0, frame - enterFrame),
    fps,
    config: { damping: 9, stiffness: 225, mass: 0.78 },
  });

  const popOut =
    exitFrame !== undefined
      ? interpolate(frame, [exitFrame, exitFrame + 12], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(0.7, 0, 0.84, 0),
        })
      : 1;

  if (popOut <= 0.01) {
    return null;
  }

  const floatY = Math.sin((frame - enterFrame) * 0.1) * 5;
  const scale = interpolate(popIn, [0, 1], [0.22, 1]) * popOut * scaleFactor;
  const opacity =
    interpolate(frame, [enterFrame, enterFrame + 5], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) * popOut;

  const w = 640;
  const h = 330;
  const mainStrokeColor = mainColor === '#FFFFFF' ? '#000000' : '#FFFFFF';
  const badgeStrokeWidth = badgeColor === '#FFFFFF' ? 5 : 0;
  const mainFontSize = mainText.length > 18 ? 58 : mainText.length > 15 ? 66 : 74;
  const subFontSize = subText.length > 22 ? 36 : 42;
  const pillW = badgeText.length > 16 ? 372 : 344;

  const boxSpec =
    COMIC_BOX_VARIANTS[((variant % COMIC_BOX_VARIANTS.length) + COMIC_BOX_VARIANTS.length) % COMIC_BOX_VARIANTS.length];
  const { outlinePath, innerCreases, shadowOffset } = buildComicBoxGeometry(boxSpec, tailSide);

  return (
    <div
      style={{
        position: 'absolute',
        width: w,
        height: h,
        opacity,
        transform: `translate3d(0, ${floatY}px, 0) scale(${scale}) rotate(${rotateDeg}deg)`,
        transformOrigin: 'center center',
        pointerEvents: 'none',
        zIndex: 35,
        ...style,
      }}
    >
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{ overflow: 'visible', width: '100%', height: '100%' }}
      >
        {/* Sombra tinta sólida desplazada estilo cómic (misma silueta + cola, sin fondo de puntos) */}
        <path
          d={outlinePath}
          transform={`translate(${shadowOffset.x}, ${shadowOffset.y})`}
          fill="#000000"
          stroke="#000000"
          strokeWidth={7.5}
          strokeLinejoin="round"
        />

        {/* Cuerpo principal del globo + cola curva continua */}
        <path
          d={outlinePath}
          fill={fillColor}
          stroke="#000000"
          strokeWidth={7.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Líneas finas de tinta interiores en esquinas (fiel al trazo de la imagen) */}
        {innerCreases.map((d, idx) => (
          <path
            key={`crease-${idx}`}
            d={d}
            fill="none"
            stroke="#000000"
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.85}
          />
        ))}

        {/* Etiqueta superior tipo pill cómic */}
        <g transform="translate(320, 48) rotate(-2)">
          <rect
            x={-pillW / 2}
            y={-28}
            width={pillW}
            height={52}
            rx={26}
            fill="#000000"
            transform="translate(5, 5)"
          />
          <rect
            x={-pillW / 2}
            y={-28}
            width={pillW}
            height={52}
            rx={26}
            fill={badgeBg}
            stroke="#000000"
            strokeWidth={6}
          />
          <text
            x="0"
            y="10"
            textAnchor="middle"
            fontFamily={BANGERS_FONT}
            fontSize="33"
            letterSpacing="2"
            fill={badgeColor}
            stroke={badgeStrokeWidth > 0 ? '#000000' : 'none'}
            strokeWidth={badgeStrokeWidth}
            paintOrder="stroke fill"
          >
            {badgeText}
          </text>
        </g>

        {/* Texto protagonista en Bangers (1 o 2 líneas para máxima legibilidad) */}
        {mainLine2 ? (
          <>
            <text
              x="324"
              y="144"
              textAnchor="middle"
              fontFamily={BANGERS_FONT}
              fontSize="58"
              letterSpacing="3"
              fill="#000000"
            >
              {mainText}
            </text>
            <text
              x="320"
              y="140"
              textAnchor="middle"
              fontFamily={BANGERS_FONT}
              fontSize="58"
              letterSpacing="3"
              fill={mainColor}
              stroke={mainStrokeColor}
              strokeWidth={mainColor === '#FFFFFF' ? 9 : 7}
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              {mainText}
            </text>
            <text
              x="324"
              y="200"
              textAnchor="middle"
              fontFamily={BANGERS_FONT}
              fontSize="58"
              letterSpacing="3"
              fill="#000000"
            >
              {mainLine2}
            </text>
            <text
              x="320"
              y="196"
              textAnchor="middle"
              fontFamily={BANGERS_FONT}
              fontSize="58"
              letterSpacing="3"
              fill={mainColor}
              stroke={mainStrokeColor}
              strokeWidth={mainColor === '#FFFFFF' ? 9 : 7}
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              {mainLine2}
            </text>
          </>
        ) : (
          <>
            <text
              x="324"
              y="174"
              textAnchor="middle"
              fontFamily={BANGERS_FONT}
              fontSize={mainFontSize}
              letterSpacing="3"
              fill="#000000"
            >
              {mainText}
            </text>
            <text
              x="320"
              y="169"
              textAnchor="middle"
              fontFamily={BANGERS_FONT}
              fontSize={mainFontSize}
              letterSpacing="3"
              fill={mainColor}
              stroke={mainStrokeColor}
              strokeWidth={mainColor === '#FFFFFF' ? 10 : 7}
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              {mainText}
            </text>
          </>
        )}

        {/* Subtexto alegre de apoyo */}
        <text
          x="320"
          y={mainLine2 ? '248' : '230'}
          textAnchor="middle"
          fontFamily={BANGERS_FONT}
          fontSize={mainLine2 ? 36 : subFontSize}
          letterSpacing="2"
          fill={subColor}
        >
          {subText}
        </text>
      </svg>
    </div>
  );
};

// Constantes temporales de la Escena 4 (900 frames = 15.0s @ 60fps: Ida + Vuelta Zzz + Pausa + Pestañeo a la Plaza)
const ZOOM_START = 18;
const ZOOM_END = 56;
const DROP_START = 54;
const DROP_LAND = 67;

// Tramo 1: IDA (Santiago -> Camping Don Memo)
const OUT_START = 108;
const OUT_END = 310;

// Tramo 2: VUELTA (Camping Don Memo -> pausa de anticipación -> pestañeo con pausa cerrada -> Plaza del Cristo)
const RET_START = 392;
const BLINK_START = 646;
const BLINK_CLOSED_START = 660;
const BLINK_CLOSED_END = 692; // Pausa de ~0.55s con ojos cerrados (Zzz...) antes de despertar en la Plaza
const BLINK_MID = 676; // Momento exacto del salto a Plaza del Cristo mientras los ojos están cerrados
const BLINK_END = 708;

const CONFETTI_PARTICLES = [
  { angle: -145, dist: 165, color: '#FFD600', size: 18 },
  { angle: -115, dist: 210, color: '#00E5FF', size: 16 },
  { angle: -85, dist: 190, color: '#FF3B9A', size: 20 },
  { angle: -55, dist: 220, color: '#7CFF3A', size: 17 },
  { angle: -25, dist: 175, color: '#FF5A36', size: 19 },
  { angle: 15, dist: 155, color: '#FFD600', size: 15 },
  { angle: 165, dist: 150, color: '#00E5FF', size: 16 },
  { angle: -165, dist: 195, color: '#7CFF3A', size: 15 },
];

/**
 * Escena 4 (600–1260f | 0:10.0–0:21.0 | Responsiva 9:16 y 16:9):
 * Viaje completo IDA y VUELTA en el mapa:
 * 1) Mapa completo -> zoom al Punto A -> caída estilo videojuego del bus diagonal.
 * 2) Ida Santiago -> Camping Don Memo con nubes cómic de Salida, 407 KMS, 4 HRS 35 MINS y llegada festiva.
 * 3) Regreso con Zzz flotando desde el bus contando lo increíble que lo pasaron los beneficiarios.
 * 4) Parpadeo literal ("en un abrir y cerrar de ojos") aterrizando de vuelta en Plaza del Cristo.
 */
export const Scene04_RouteMap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isLandscape = width > height;

  // --- 1. Progreso del bus: Ida (0->1) + Pausa en camping (1) + Vuelta Zzz (1->0.46) + Parpadeo turbo (0.46->0) ---
  let routeProgress = 0;
  if (frame < OUT_START) {
    routeProgress = 0;
  } else if (frame <= OUT_END) {
    routeProgress = interpolate(frame, [OUT_START, OUT_END], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.32, 0.04, 0.28, 0.96),
    });
  } else if (frame < RET_START) {
    routeProgress = 1;
  } else if (frame < BLINK_START) {
    // Regreso relajado Zzz desde Camping Don Memo cruzando cordillera y San Carlos
    routeProgress = interpolate(frame, [RET_START, BLINK_START], [1, 0.44], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.3, 0.05, 0.3, 0.95),
    });
  } else if (frame < BLINK_MID) {
    // Aceleración turbo justo al cerrarse los ojos
    routeProgress = interpolate(frame, [BLINK_START, BLINK_MID], [0.44, 0.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    });
  } else {
    routeProgress = 0; // Ya de vuelta en Santiago - Plaza del Cristo
  }

  const routePos = sampleRoute(routeProgress);
  const isReturning = frame >= RET_START && frame < BLINK_MID;
  const isBackHome = frame >= BLINK_MID;

  // Orientación horizontal del bus 3/4 diagonal:
  // - Ida bajando Ruta 5: frente-izquierda (+1); ida al este hacia San Fabián: frente-derecha (-1)
  // - Vuelta desde Camping Don Memo hacia San Carlos / norte: frente-izquierda (+1)
  let turnSign = 1;
  if (frame < RET_START - 6) {
    turnSign = interpolate(routeProgress, [0.46, 0.51], [1, -1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (frame < RET_START + 8) {
    // Media vuelta animada en el camping antes de emprender el regreso
    turnSign = interpolate(frame, [RET_START - 6, RET_START + 8], [-1, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else {
    turnSign = 1;
  }

  // Inclinación suave acompañando las pendientes
  const slopeTilt = isBackHome
    ? 0
    : isReturning
      ? routePos.onEastLeg
        ? interpolate(routePos.dy, [-120, 0, 120], [8, 0, -9], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : -3
      : routePos.onEastLeg
        ? interpolate(routePos.dy, [-120, 0, 120], [-9, 0, 8], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : 4;

  // --- 2. Caída tipo videojuego al Punto A (frames 54..67 + rebote) ---
  const busAppears = frame >= DROP_START;
  const dropY = interpolate(frame, [DROP_START, DROP_LAND], [-640, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const landSpring = spring({
    frame: Math.max(0, frame - DROP_LAND),
    fps,
    config: { damping: 8, stiffness: 260, mass: 0.7 },
  });
  const inAir = frame < DROP_LAND;
  const squashX = inAir
    ? 0.86
    : interpolate(landSpring, [0, 0.35, 1], [1.26, 0.94, 1], {
        extrapolateRight: 'clamp',
      });
  const squashY = inAir
    ? 1.18
    : interpolate(landSpring, [0, 0.35, 1], [0.72, 1.07, 1], {
        extrapolateRight: 'clamp',
      });

  // Suspensión alegre en ruta + saltos festivos al llegar al camping (310f) y al volver a la Plaza (568f)
  const isDrivingOut = frame > OUT_START && frame < OUT_END;
  const isDrivingBack = frame > RET_START && frame < BLINK_START;
  const drivingBounceY = isDrivingOut
    ? -Math.abs(Math.sin(frame * 0.45)) * 7
    : isDrivingBack
      ? -Math.abs(Math.sin(frame * 0.28)) * 4.5 // Balanceo suave soñoliento de regreso
      : 0;

  const hopAt = (t0: number) =>
    frame >= t0 && frame <= t0 + 30
      ? -Math.max(0, Math.sin(((frame - t0) / 15) * Math.PI)) *
        34 *
        interpolate(frame, [t0, t0 + 30], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;
  const victoryHopY = hopAt(OUT_END) + hopAt(BLINK_END - 2);

  // Onda de choque al caer el bus como videojuego
  const shockProgress = interpolate(frame, [DROP_LAND, DROP_LAND + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const shockVisible = frame >= DROP_LAND && frame <= DROP_LAND + 22;

  // Impacto de cámara en aterrizaje, llegada al camping y aparición de vuelta en la plaza
  const dropShake = interpolate(frame, [DROP_LAND, DROP_LAND + 4, DROP_LAND + 16], [0, 7.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const arriveCampShake = interpolate(frame, [OUT_END, OUT_END + 3, OUT_END + 12], [0, 4.5, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const arriveHomeShake = interpolate(frame, [BLINK_END - 2, BLINK_END + 2, BLINK_END + 12], [0, 5.2, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // --- 3. Pestañeo expresivo con pausa cerrada ("cierran los ojos y despiertan en la Plaza", 646..708f) ---
  const blinkClose =
    frame >= BLINK_START && frame <= BLINK_END
      ? frame < BLINK_CLOSED_START
        ? interpolate(frame, [BLINK_START, BLINK_CLOSED_START], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.in(Easing.cubic),
          })
        : frame <= BLINK_CLOSED_END
          ? 1
          : interpolate(frame, [BLINK_CLOSED_END, BLINK_END], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            })
      : 0;
  const closedSleepTextOpacity =
    frame >= BLINK_CLOSED_START && frame <= BLINK_CLOSED_END
      ? interpolate(
          frame,
          [BLINK_CLOSED_START, BLINK_CLOSED_START + 6, BLINK_CLOSED_END - 6, BLINK_CLOSED_END],
          [0, 1, 1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        )
      : 0;

  // --- 4. Cámara virtual responsiva (Ida + Camping + Regreso Zzz + Llegada a la Plaza) ---
  const overviewScale = isLandscape ? 0.704 : 0.56;
  const focusOverviewX = isLandscape ? 0.5 : 0.56;
  const focusOverviewY = isLandscape ? 0.5 : 0.45;

  const pointAScale = isLandscape ? 1.52 : 1.38;
  const pointAFocusX = isLandscape ? 0.42 : 0.44;
  const pointAFocusY = isLandscape ? 0.24 : 0.25;

  const followScale = isLandscape ? 1.44 : 1.34;
  const campScale = isLandscape ? 1.24 : 1.04;
  const campFocusX = isLandscape ? 0.66 : 0.765;
  const campFocusY = isLandscape ? 0.62 : 0.65;

  let activeFocusX = focusOverviewX;
  let activeFocusY = focusOverviewY;
  let activeScale = overviewScale;

  if (frame < OUT_START) {
    const t = interpolate(frame, [ZOOM_START, ZOOM_END], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.25, 0.85, 0.25, 1),
    });
    activeFocusX = focusOverviewX + (pointAFocusX - focusOverviewX) * t;
    activeFocusY = focusOverviewY + (pointAFocusY - focusOverviewY) * t;
    activeScale = overviewScale + (pointAScale - overviewScale) * t;
  } else if (frame < RET_START) {
    const startBlend = interpolate(frame, [OUT_START, OUT_START + 22], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const campBlend = interpolate(frame, [OUT_END - 12, OUT_END + 24], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
    const followX = routePos.x + (routePos.onEastLeg ? 0.05 : 0.04);
    const followY = routePos.y + 0.02;

    const midX = pointAFocusX * (1 - startBlend) + followX * startBlend;
    const midY = pointAFocusY * (1 - startBlend) + followY * startBlend;
    const midS = pointAScale * (1 - startBlend) + followScale * startBlend;

    activeFocusX = midX * (1 - campBlend) + campFocusX * campBlend;
    activeFocusY = midY * (1 - campBlend) + campFocusY * campBlend;
    activeScale = midS * (1 - campBlend) + campScale * campBlend;
  } else if (frame < BLINK_MID) {
    const leaveCampBlend = interpolate(frame, [RET_START, RET_START + 24], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const followX = routePos.x - 0.03;
    const followY = routePos.y + 0.01;
    activeFocusX = campFocusX * (1 - leaveCampBlend) + followX * leaveCampBlend;
    activeFocusY = campFocusY * (1 - leaveCampBlend) + followY * leaveCampBlend;
    activeScale = campScale * (1 - leaveCampBlend) + followScale * leaveCampBlend;
  } else {
    // Tras el parpadeo: encuadre celebratorio de regreso en Santiago - Plaza del Cristo
    const settleHome = interpolate(frame, [BLINK_MID, BLINK_END + 30], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });
    const homeEndScale = isLandscape ? 1.36 : 1.28;
    activeFocusX = pointAFocusX;
    activeFocusY = pointAFocusY;
    activeScale = pointAScale * (1 - settleHome) + homeEndScale * settleHome;
  }

  const screenAnchorX = width * 0.5;
  const screenAnchorY = height * (isLandscape ? 0.52 : 0.53);
  const mapTx = screenAnchorX - activeFocusX * MAP_W * activeScale;
  const mapTy = screenAnchorY - activeFocusY * MAP_H * activeScale;

  const introFade = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const busMapPxX = routePos.x * MAP_W;
  const busMapPxY = routePos.y * MAP_H;
  const busSpriteW = 245;
  const busSpriteH = 104;

  // Confeti tanto al llegar al Camping (OUT_END) como al volver a la Plaza (BLINK_END - 2)
  const renderConfetti = (triggerFrame: number, keyPrefix: string) => {
    if (frame < triggerFrame || frame > triggerFrame + 48) {
      return null;
    }
    const pProg = interpolate(frame, [triggerFrame, triggerFrame + 34], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const fadeOut = interpolate(frame, [triggerFrame + 24, triggerFrame + 48], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return CONFETTI_PARTICLES.map((p, idx) => {
      const rad = (p.angle * Math.PI) / 180;
      const px = busMapPxX + Math.cos(rad) * p.dist * pProg;
      const py = busMapPxY - 24 + Math.sin(rad) * p.dist * pProg;
      return (
        <div
          key={`${keyPrefix}-${idx}`}
          style={{
            position: 'absolute',
            left: px,
            top: py,
            width: p.size,
            height: p.size,
            borderRadius: idx % 2 === 0 ? '50%' : 3,
            backgroundColor: p.color,
            border: '3px solid #000000',
            transform: `translate(-50%, -50%) rotate(${pProg * 180 + idx * 35}deg)`,
            opacity: fadeOut,
          }}
        />
      );
    });
  };

  // Burbujas cómics flotantes "Z z Z" saliendo del techo del bus durante el regreso
  const showSleepZzz = frame >= RET_START + 4 && frame < BLINK_MID;

  const cloudScale = isLandscape ? 0.94 : 1.06;

  return (
    <CameraRig shakeIntensity={Math.max(dropShake, arriveCampShake, arriveHomeShake)}>
      <AbsoluteFill style={{ backgroundColor: '#121212', overflow: 'hidden', opacity: introFade }}>
        {/* Capa del Mapa 2752x1536 con cámara dinámica pan+zoom */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: MAP_W,
            height: MAP_H,
            transformOrigin: '0 0',
            transform: `translate3d(${mapTx}px, ${mapTy}px, 0) scale(${activeScale})`,
            willChange: 'transform',
          }}
        >
          <Img
            src={staticFile(ASSETS.mapaRuta.src)}
            style={{
              width: MAP_W,
              height: MAP_H,
              display: 'block',
            }}
          />
          {/* Difuminado suave en bordes superior e inferior del mapa para integración limpia en 9:16 */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'linear-gradient(to bottom, #121212 0%, rgba(18,18,18,0) 11%, rgba(18,18,18,0) 89%, #121212 100%)',
            }}
          />

          {/* Halo brillante pulsante bajo el bus */}
          {busAppears ? (
            <div
              style={{
                position: 'absolute',
                left: busMapPxX - 90,
                top: busMapPxY - 40,
                width: 180,
                height: 80,
                borderRadius: '50%',
                background:
                  'radial-gradient(ellipse at center, rgba(255, 214, 0, 0.55) 0%, rgba(255, 214, 0, 0) 70%)',
                filter: 'blur(10px)',
                opacity: inAir ? 0.25 : 0.85,
              }}
            />
          ) : null}

          {/* Onda expansiva estilo videojuego al caer el bus en Punto A */}
          {shockVisible ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: busMapPxX,
                  top: busMapPxY,
                  width: 340 * shockProgress,
                  height: 150 * shockProgress,
                  borderRadius: '50%',
                  border: '10px solid #FFD600',
                  boxShadow: '0 0 24px #FFD600',
                  transform: 'translate(-50%, -50%)',
                  opacity: 1 - shockProgress,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: busMapPxX,
                  top: busMapPxY,
                  width: 220 * shockProgress,
                  height: 98 * shockProgress,
                  borderRadius: '50%',
                  border: '6px solid #FFFFFF',
                  transform: 'translate(-50%, -50%)',
                  opacity: (1 - shockProgress) * 0.9,
                }}
              />
            </>
          ) : null}

          {/* Nubecitas divertidas de polvo detrás del bus en movimiento */}
          {isDrivingOut || isDrivingBack
            ? [0, 1, 2].map((idx) => {
                const cycle = (((frame * 0.14 + idx * 0.33) % 1) + 1) % 1;
                const behindX = isDrivingBack
                  ? 72 + cycle * 62
                  : (routePos.onEastLeg ? -1 : 1) * (65 + cycle * 65);
                const behindY = isDrivingBack
                  ? 12
                  : routePos.onEastLeg
                    ? 10
                    : -45 - cycle * 35;
                return (
                  <div
                    key={`puff-${idx}`}
                    style={{
                      position: 'absolute',
                      left: busMapPxX + behindX,
                      top: busMapPxY + behindY,
                      width: 26 + cycle * 24,
                      height: 26 + cycle * 24,
                      borderRadius: '50%',
                      backgroundColor: idx === 0 ? '#FFD600' : '#FFFFFF',
                      border: '3px solid #000000',
                      transform: 'translate(-50%, -50%)',
                      opacity: (1 - cycle) * 0.78,
                    }}
                  />
                );
              })
            : null}

          {/* Letras flotantes "Z z Z" saliendo del techo del bus en el viaje de vuelta */}
          {showSleepZzz
            ? [0, 1, 2].map((idx) => {
                const cycle = (((frame * 0.032 + idx * 0.33) % 1) + 1) % 1;
                const rise = cycle * 155;
                const sway = Math.sin(cycle * Math.PI * 2 + idx) * 26;
                const zScale = 0.65 + cycle * 0.7;
                const zOpacity = interpolate(cycle, [0, 0.18, 0.75, 1], [0, 1, 1, 0]);
                const zColor = idx === 1 ? '#00E5FF' : idx === 2 ? '#C084FC' : '#FFD600';
                return (
                  <div
                    key={`zzz-${idx}`}
                    style={{
                      position: 'absolute',
                      left: busMapPxX - 18 + sway + idx * 14,
                      top: busMapPxY - 82 - rise,
                      fontFamily: BANGERS_FONT,
                      fontSize: 54,
                      lineHeight: 1,
                      color: zColor,
                      WebkitTextStroke: '3px #000000',
                      textShadow: '4px 4px 0 #000000',
                      transform: `translate(-50%, -50%) scale(${zScale}) rotate(${-10 + idx * 12}deg)`,
                      opacity: zOpacity,
                      zIndex: 22,
                      pointerEvents: 'none',
                    }}
                  >
                    Z
                  </div>
                );
              })
            : null}

          {/* Confeti de llegada al camping y de regreso a la Plaza del Cristo */}
          {renderConfetti(OUT_END, 'camp')}
          {renderConfetti(BLINK_END - 2, 'home')}

          {/* Bus 3/4 diagonal cayendo como videojuego y recorriendo ida y vuelta */}
          {busAppears ? (
            <div
              style={{
                position: 'absolute',
                left: busMapPxX,
                top: busMapPxY,
                width: busSpriteW,
                height: busSpriteH,
                transformOrigin: 'center 85%',
                transform: 'translate3d(-50%, -82%, 0)',
                zIndex: 15,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: '12%',
                  right: '12%',
                  bottom: 0,
                  height: 28,
                  borderRadius: '50%',
                  background: 'rgba(0, 0, 0, 0.75)',
                  filter: 'blur(8px)',
                  transform: `scale(${interpolate(dropY, [-640, 0], [0.25, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`,
                }}
              />

              <div
                style={{
                  width: '100%',
                  height: '100%',
                  transformOrigin: 'center bottom',
                  transform: `translate3d(0, ${dropY + drivingBounceY + victoryHopY}px, 0) rotate(${slopeTilt}deg) scale(${squashX * (turnSign >= 0 ? Math.max(0.05, turnSign) : Math.min(-0.05, turnSign))}, ${squashY})`,
                }}
              >
                <SmartAsset
                  src={ASSETS.bus34Front.src}
                  fallbackType="bus-34-front"
                  width="100%"
                  height="100%"
                  style={{
                    filter: 'drop-shadow(0 10px 14px rgba(0, 0, 0, 0.72))',
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Viñeta suave en bordes */}
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)',
          }}
        />

        {/* === NUBES DE CÓMIC — IDA (1..4) === */}

        {/* 1. SALIDA */}
        <ComicCloud
          variant={0}
          badgeText="¡SALIDA!"
          mainText={TRIP_INFO.departureDay}
          subText={`A LAS ${TRIP_INFO.departureTime}`}
          fillColor="#00E5FF"
          badgeBg="#FF3B9A"
          rotateDeg={-3}
          enterFrame={68}
          exitFrame={128}
          tailSide={isLandscape ? 'left' : 'bottom'}
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { right: 110, bottom: 110 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* 2. DISTANCIA */}
        <ComicCloud
          variant={1}
          badgeText="DISTANCIA"
          mainText={TRIP_INFO.distance}
          subText="¡PURA AVENTURA!"
          fillColor={COLORS.heroYellow}
          badgeBg="#7C3AED"
          rotateDeg={3}
          enterFrame={140}
          exitFrame={204}
          tailSide={isLandscape ? 'left' : 'bottom'}
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { right: 115, top: 105 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* 3. TIEMPO DE VIAJE */}
        <ComicCloud
          variant={2}
          badgeText="TIEMPO DE VIAJE"
          mainText={TRIP_INFO.travelTime}
          subText={TRIP_INFO.travelTimeNote}
          fillColor="#FF5A36"
          badgeBg="#FFD600"
          badgeColor="#0B0B0B"
          mainColor="#FFFFFF"
          subColor="#FFF9C4"
          rotateDeg={-2.5}
          enterFrame={214}
          exitFrame={286}
          tailSide="bottom"
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { left: 105, top: 90 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* 4. LLEGADA AL CAMPING */}
        <ComicCloud
          variant={3}
          badgeText="¡LLEGAMOS!"
          mainText="¡LO PASARON INCREÍBLE!"
          subText={`REGRESO: ${TRIP_INFO.returnDay}`}
          fillColor="#7CFF3A"
          badgeBg="#FF3B9A"
          rotateDeg={2.5}
          enterFrame={306}
          exitFrame={380}
          tailSide="bottom"
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { left: 115, top: 88 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* === NUBES DE CÓMIC — VUELTA ZZZ Y PARPADEO A LA PLAZA (5..7) === */}

        {/* 5. REGRESO CON BENEFICIARIOS ZZZ */}
        <ComicCloud
          variant={4}
          badgeText="VUELTA · SÁB 06 FEB"
          mainText="¡TODOS VIENEN ZZZ!"
          subText="¡FULL RISAS Y RECUERDOS!"
          fillColor="#C084FC"
          badgeBg="#FFD600"
          badgeColor="#0B0B0B"
          mainColor="#FFFFFF"
          subColor="#FFF9C4"
          rotateDeg={-2.5}
          enterFrame={398}
          exitFrame={468}
          tailSide="bottom"
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { left: 110, top: 90 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* 6. EN UN ABRIR Y CERRAR DE OJOS (2 líneas grandes + 2.1s de lectura + pausa antes del pestañeo) */}
        <ComicCloud
          variant={5}
          badgeText="¡CIERRAN LOS OJOS!"
          mainText="EN UN ABRIR"
          mainLine2="Y CERRAR DE OJOS..."
          subText="¡DESPIERTAN EN SANTIAGO!"
          fillColor="#FF3B9A"
          badgeBg="#00E5FF"
          badgeColor="#0B0B0B"
          mainColor="#FFFFFF"
          subColor="#FFF9C4"
          rotateDeg={2.5}
          enterFrame={484}
          exitFrame={608}
          tailSide={isLandscape ? 'right' : 'bottom'}
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { right: 110, top: 95 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* 7. DE VUELTA EN LA PLAZA DEL CRISTO */}
        <ComicCloud
          variant={6}
          badgeText="¡DESPERTAMOS EN CASA!"
          mainText="PLAZA DEL CRISTO"
          subText="¡VIAJE ESPECTACULAR!"
          fillColor="#FFD600"
          badgeBg="#00E5FF"
          badgeColor="#0B0B0B"
          mainColor="#0B0B0B"
          subColor="#0B0B0B"
          rotateDeg={-2}
          enterFrame={712}
          tailSide={isLandscape ? 'left' : 'bottom'}
          scaleFactor={cloudScale}
          style={
            isLandscape
              ? { right: 110, bottom: 105 }
              : { left: '50%', marginLeft: -320, top: 185 }
          }
        />

        {/* Efecto literal de pestañeo con pausa cerrada (646..708f) antes de despertar en la Plaza */}
        {blinkClose > 0.001 ? (
          <AbsoluteFill style={{ zIndex: 60, pointerEvents: 'none' }}>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: `${blinkClose * 54}%`,
                backgroundColor: '#050505',
                borderBottom: blinkClose < 0.96 ? '8px solid #FFD600' : 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: `${blinkClose * 54}%`,
                backgroundColor: '#050505',
                borderTop: blinkClose < 0.96 ? '8px solid #FFD600' : 'none',
              }}
            />
            {closedSleepTextOpacity > 0.01 ? (
              <AbsoluteFill
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  opacity: closedSleepTextOpacity,
                }}
              >
                <div
                  style={{
                    fontFamily: BANGERS_FONT,
                    fontSize: isLandscape ? 128 : 112,
                    letterSpacing: '0.12em',
                    color: COLORS.heroYellow,
                    WebkitTextStroke: '5px #000000',
                    textShadow: '0 0 28px rgba(255, 214, 0, 0.45)',
                    transform: `scale(${interpolate(frame, [BLINK_CLOSED_START, BLINK_CLOSED_END], [0.92, 1.06], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}) rotate(-4deg)`,
                  }}
                >
                  Z z Z . . .
                </div>
              </AbsoluteFill>
            ) : null}
          </AbsoluteFill>
        ) : null}

        {/* Cortina de transición amarilla -> carbón al final (882..900f) hacia la Escena 5 (Outro) */}
        {frame >= 882 ? (() => {
          const outroWipe = interpolate(frame, [882, 900], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.76, 0, 0.24, 1),
          });
          return (
            <AbsoluteFill style={{ zIndex: 70, pointerEvents: 'none', overflow: 'hidden' }}>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: COLORS.heroYellow,
                  transform: `translate3d(${interpolate(outroWipe, [0, 0.78], [-width, 0], { extrapolateRight: 'clamp' })}px, 0, 0)`,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: '#0B0B0C',
                  transform: `translate3d(${interpolate(outroWipe, [0.18, 1], [-width, 0], { extrapolateLeft: 'clamp' })}px, 0, 0)`,
                }}
              />
            </AbsoluteFill>
          );
        })() : null}
      </AbsoluteFill>
    </CameraRig>
  );
};
