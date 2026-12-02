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
import './styles.css';

const LIME = '#B4F556';
const BG = '#0E1012';
const SURFACE = '#171A1D';
const ELEVATED = '#21262B';
const BORDER = 'rgba(255, 255, 255, 0.12)';
const TEXT = '#F8F9FA';
const MUTED = '#A3ACB6';

const BackgroundStage: React.FC<{ accentX?: number; accentY?: number }> = ({
  accentX = 540,
  accentY = 620,
}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 28) * 36;

  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: 'hidden' }}>
      {/* Soft radial ambient lime glow */}
      <div
        style={{
          position: 'absolute',
          left: accentX - 460 + drift,
          top: accentY - 460,
          width: 920,
          height: 920,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(180,245,86,0.18) 0%, rgba(180,245,86,0.04) 45%, rgba(14,16,18,0) 72%)',
        }}
      />
      {/* Warm scout crimson bottom ambient accent */}
      <div
        style={{
          position: 'absolute',
          right: -240,
          bottom: -240,
          width: 760,
          height: 760,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(168,19,26,0.22) 0%, rgba(14,16,18,0) 70%)',
        }}
      />
      {/* Subtle architectural dot pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.06) 1.5px, transparent 1.5px)',
          backgroundSize: '44px 44px',
          opacity: 0.55,
        }}
      />
    </AbsoluteFill>
  );
};

const TopBrandBar: React.FC<{ badgeText: string; isLimeBadge?: boolean }> = ({
  badgeText,
  isLimeBadge = false,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            backgroundColor: 'rgba(255,255,255,0.06)',
            border: `1.5px solid ${BORDER}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 8,
          }}
        >
          <Img
            src={staticFile('logo/LOGO_SANTA.png')}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: LIME,
            }}
          >
            CAMVER 2027
          </span>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 24,
              fontWeight: 600,
              color: MUTED,
            }}
          >
            Grupo Santa Isabel de Hungría
          </span>
        </div>
      </div>

      <div
        style={{
          padding: '12px 24px',
          borderRadius: 999,
          backgroundColor: isLimeBadge ? LIME : 'rgba(180,245,86,0.12)',
          border: isLimeBadge
            ? `1.5px solid ${LIME}`
            : '1.5px solid rgba(180,245,86,0.4)',
          color: isLimeBadge ? '#0E1012' : LIME,
          fontFamily: 'var(--font-mono)',
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: '0.06em',
        }}
      >
        {badgeText}
      </div>
    </div>
  );
};

const PhoneFrame: React.FC<{
  children: React.ReactNode;
  scale?: number;
  translateY?: number;
}> = ({ children, scale = 1, translateY = 0 }) => {
  return (
    <div
      style={{
        width: 720,
        height: 940,
        borderRadius: 56,
        backgroundColor: '#121417',
        border: '6px solid #2A3037',
        boxShadow:
          '0 40px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.06) inset',
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        scale: `${scale}`,
        translate: `0px ${translateY}px`,
      }}
    >
      {/* Status bar / notch */}
      <div
        style={{
          height: 56,
          padding: '0 36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#15181C',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 20,
            fontWeight: 700,
            color: MUTED,
          }}
        >
          concurso-insignia
        </span>
        <div
          style={{
            width: 120,
            height: 22,
            borderRadius: 999,
            backgroundColor: '#0A0B0D',
          }}
        />
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 18,
            fontWeight: 800,
            color: LIME,
          }}
        >
          ● EN VIVO
        </span>
      </div>

      {/* Screen content */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
};

/* ============================================================================
   ESCENA 1 (0–120f | 0s–4s): ¡ENTRA Y MIRA SIN REGISTRO!
   Muestra el antiguo candado de correo abriéndose y dando paso libre a la web
============================================================================ */
const Scene1FreeAccess: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const intro = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  // El bloqueo inicial se abre entre los frames 32 y 64
  const unlockProgress = interpolate(frame, [30, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const fadeOut = interpolate(frame, [106, 120], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <BackgroundStage accentX={540} accentY={520} />
      <AbsoluteFill
        style={{
          padding: '105px 80px 100px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TopBrandBar badgeText="NOVEDAD" isLimeBadge />

        {/* Headline */}
        <div
          style={{
            width: '100%',
            textAlign: 'center',
            opacity: interpolate(intro, [0, 1], [0, 1]),
            translate: `0px ${interpolate(intro, [0, 1], [34, 0])}px`,
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 88,
              fontWeight: 900,
              lineHeight: 1.03,
              letterSpacing: '-0.03em',
              color: TEXT,
            }}
          >
            ¡ENTRA Y MIRA
            <br />
            <span style={{ color: LIME }}>SIN REGISTRO!</span>
          </div>
        </div>

        {/* Phone showing unlocked contest home */}
        <PhoneFrame
          scale={interpolate(intro, [0, 1], [0.92, 1])}
          translateY={interpolate(intro, [0, 1], [40, 0])}
        >
          {/* Underlying free contest homepage */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#151515',
              padding: '26px 32px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Img
                  src={staticFile('logo/LOGO_SANTA.png')}
                  style={{ width: 42, height: 42, objectFit: 'contain' }}
                />
                <span style={{ fontSize: 22, fontWeight: 700, color: TEXT }}>
                  Santa Isabel de Hungría
                </span>
              </div>
              <div
                style={{
                  padding: '8px 18px',
                  borderRadius: 999,
                  border: `1.5px solid ${BORDER}`,
                  fontSize: 18,
                  color: TEXT,
                  fontWeight: 700,
                }}
              >
                Ver Bases
              </div>
            </div>

            <div style={{ marginTop: 10 }}>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  color: TEXT,
                }}
              >
                <span style={{ color: LIME, fontStyle: 'italic' }}>Diseña</span> la insignia
                <br />
                de campamento
              </div>
              <div
                style={{
                  marginTop: 10,
                  fontSize: 22,
                  lineHeight: 1.35,
                  color: MUTED,
                  fontFamily: 'var(--font-body)',
                }}
              >
                Explora todas las propuestas y elige la insignia oficial CAMVER 2027.
              </div>
            </div>

            {/* Preview visual card using the real hero scout photo (unclipped head + patch) */}
            <div
              style={{
                position: 'relative',
                height: 410,
                borderRadius: 28,
                overflow: 'hidden',
                border: `1.5px solid ${BORDER}`,
                marginTop: 12,
              }}
            >
              <Img
                src={staticFile('camver/hero-scout.jpg')}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: '50% 10%',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(14,16,18,0) 58%, rgba(14,16,18,0.82) 100%)',
                }}
              />
              {/* Floating "ACCESO LIBRE" badge cleanly placed top-left of hero card */}
              <div
                style={{
                  position: 'absolute',
                  top: 16,
                  left: 16,
                  padding: '10px 20px',
                  borderRadius: 999,
                  backgroundColor: LIME,
                  color: '#0D0F10',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 19,
                  fontWeight: 800,
                  boxShadow: '0 10px 26px rgba(180,245,86,0.4)',
                  opacity: interpolate(stampPop, [0, 1], [0, 1]),
                  scale: `${interpolate(stampPop, [0, 1], [0.65, 1])}`,
                }}
              >
                ✓ ACCESO LIBRE
              </div>
              <div
                style={{
                  position: 'absolute',
                  bottom: 16,
                  left: 20,
                  right: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 800, color: TEXT }}>
                  ✨ Abierto para todo el grupo
                </span>
                <div
                  style={{
                    padding: '9px 18px',
                    borderRadius: 999,
                    backgroundColor: LIME,
                    color: '#111',
                    fontWeight: 800,
                    fontSize: 19,
                  }}
                >
                  Explorar →
                </div>
              </div>
            </div>

            {/* Bottom action pills */}
            <div style={{ display: 'flex', gap: 16, marginTop: 14 }}>
              <div
                style={{
                  flex: 1,
                  padding: '18px 16px',
                  borderRadius: 20,
                  backgroundColor: LIME,
                  color: '#111',
                  fontSize: 23,
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                Subir mi diseño
              </div>
              <div
                style={{
                  flex: 1,
                  padding: '18px 16px',
                  borderRadius: 20,
                  backgroundColor: ELEVATED,
                  border: `1.5px solid ${BORDER}`,
                  color: TEXT,
                  fontSize: 23,
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                Ver votaciones
              </div>
            </div>
          </div>

          {/* Old blocking email overlay sliding away & dissolving */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(10, 12, 14, 0.86)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 40,
              opacity: interpolate(unlockProgress, [0, 0.75, 1], [1, 0.25, 0]),
              translate: `0px ${interpolate(unlockProgress, [0, 1], [0, -240])}px`,
              scale: `${interpolate(unlockProgress, [0, 1], [1, 0.92])}`,
            }}
          >
            <div
              style={{
                width: '100%',
                backgroundColor: '#1B1F24',
                borderRadius: 30,
                padding: 36,
                border: '2px solid rgba(255, 77, 42, 0.55)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 54, marginBottom: 10 }}>🔒</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: TEXT }}>
                Antes: Correo obligatorio
              </div>
              <div
                style={{
                  marginTop: 12,
                  fontSize: 23,
                  color: MUTED,
                  fontFamily: 'var(--font-body)',
                }}
              >
                Bloqueaba la entrada antes de ver el concurso
              </div>
              <div
                style={{
                  marginTop: 24,
                  padding: '16px 22px',
                  borderRadius: 16,
                  backgroundColor: '#111316',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#6C7580',
                  fontSize: 22,
                  textAlign: 'left',
                }}
              >
                nombre@ejemplo.com
              </div>
            </div>
          </div>
        </PhoneFrame>

        {/* Bottom supporting copy */}
        <div
          style={{
            textAlign: 'center',
            fontFamily: 'var(--font-body)',
            fontSize: 42,
            fontWeight: 700,
            lineHeight: 1.28,
            color: '#E5E9ED',
            maxWidth: 900,
          }}
        >
          Abre el enlace y <span style={{ color: LIME }}>descubre el concurso</span> al instante.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ESCENA 2 (120–240f | 4s–8s): PASO 1 · RECORRE LAS INSIGNIAS Y ELIGE
   Muestra navegación libre por las 3 categorías y el toque en "Votar"
============================================================================ */
const Scene2BrowseDesigns: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  // Carousel horizontal swipe showing A MANO -> DIGITAL -> IA (card 640px + 24px gap = 664px)
  const carouselX = interpolate(frame, [18, 44, 58, 84], [6, -658, -658, -1322], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 1, 0.5, 1),
  });

  // Animated tap on "Votar" button around frame 88-106
  const tapScale = interpolate(frame, [86, 94, 102], [1, 0.92, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rippleProgress = interpolate(frame, [88, 112], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const fadeOut = interpolate(frame, [108, 120], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const cards = [
    {
      tag: 'A MANO',
      title: 'Espíritu de Campamento',
      img: 'categorias/cat_innato.jpg',
      color: '#F2A93B',
    },
    {
      tag: 'DIGITAL',
      title: 'Horizonte CAMVER 27',
      img: 'categorias/cat_digital.jpg',
      color: LIME,
    },
    {
      tag: 'CON IA',
      title: 'Aventura en la Cumbre',
      img: 'categorias/cat_ia.jpg',
      color: '#38BDF8',
    },
  ];

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <BackgroundStage accentX={480} accentY={900} />
      <AbsoluteFill
        style={{
          padding: '105px 80px 100px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TopBrandBar badgeText="PASO 1 · EXPLORA" />

        <div
          style={{
            textAlign: 'center',
            opacity: interpolate(enter, [0, 1], [0, 1]),
            translate: `0px ${interpolate(enter, [0, 1], [30, 0])}px`,
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 84,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: '-0.03em',
              color: TEXT,
            }}
          >
            RECORRE LAS
            <br />
            <span style={{ color: LIME }}>INSIGNIAS</span>
          </div>
        </div>

        <PhoneFrame
          scale={interpolate(enter, [0, 1], [0.94, 1])}
          translateY={interpolate(enter, [0, 1], [30, 0])}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#151515',
              padding: '30px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Header inside phone */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 18,
                    color: LIME,
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                  }}
                >
                  VOTACIONES ABIERTAS
                </div>
                <div style={{ fontSize: 34, fontWeight: 900, color: TEXT, marginTop: 4 }}>
                  Elige tu favorita
                </div>
              </div>
              <div
                style={{
                  padding: '8px 16px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(180,245,86,0.14)',
                  color: LIME,
                  fontSize: 19,
                  fontWeight: 800,
                }}
              >
                3 categorías
              </div>
            </div>

            {/* Category pills */}
            <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
              {['A Mano', 'Digital', 'IA'].map((cat, idx) => {
                const activeIdx = frame < 36 ? 0 : frame < 76 ? 1 : 2;
                const isActive = idx === activeIdx;
                return (
                  <div
                    key={cat}
                    style={{
                      flex: 1,
                      padding: '12px 0',
                      borderRadius: 999,
                      backgroundColor: isActive ? LIME : ELEVATED,
                      color: isActive ? '#0E1012' : MUTED,
                      fontSize: 21,
                      fontWeight: 800,
                      textAlign: 'center',
                      border: `1.5px solid ${isActive ? LIME : BORDER}`,
                    }}
                  >
                    {cat}
                  </div>
                );
              })}
            </div>

            {/* Swiping badge design cards */}
            <div
              style={{
                overflow: 'hidden',
                marginTop: 18,
                flex: 1,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 24,
                  translate: `${carouselX}px 0px`,
                }}
              >
                {cards.map((c, idx) => {
                  const isTarget = idx === 2;
                  return (
                    <div
                      key={c.tag}
                      style={{
                        width: 640,
                        flexShrink: 0,
                        backgroundColor: SURFACE,
                        borderRadius: 30,
                        border: `2px solid ${isTarget && frame > 86 ? LIME : BORDER}`,
                        padding: 22,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 16,
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          height: 380,
                          borderRadius: 22,
                          overflow: 'hidden',
                          backgroundColor: '#0D0F10',
                        }}
                      >
                        <Img
                          src={staticFile(c.img)}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <div
                          style={{
                            position: 'absolute',
                            top: 16,
                            left: 16,
                            padding: '8px 18px',
                            borderRadius: 999,
                            backgroundColor: c.color,
                            color: '#111',
                            fontFamily: 'var(--font-mono)',
                            fontSize: 19,
                            fontWeight: 800,
                          }}
                        >
                          {c.tag}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 28, fontWeight: 800, color: TEXT }}>
                            {c.title}
                          </div>
                          <div style={{ fontSize: 20, color: MUTED, marginTop: 2 }}>
                            Propuesta en competencia
                          </div>
                        </div>

                        <div
                          style={{
                            position: 'relative',
                            padding: '16px 28px',
                            borderRadius: 999,
                            backgroundColor: LIME,
                            color: '#0E1012',
                            fontSize: 24,
                            fontWeight: 900,
                            scale: `${isTarget ? tapScale : 1}`,
                            boxShadow: '0 8px 24px rgba(180,245,86,0.32)',
                          }}
                        >
                          ♥ Votar
                          {isTarget && rippleProgress > 0 && (
                            <div
                              style={{
                                position: 'absolute',
                                inset: -12,
                                borderRadius: 999,
                                border: `4px solid ${LIME}`,
                                opacity: 1 - rippleProgress,
                                scale: `${1 + rippleProgress * 0.45}`,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subtle nav hint */}
            <div
              style={{
                textAlign: 'center',
                fontSize: 21,
                color: MUTED,
                fontFamily: 'var(--font-body)',
                paddingTop: 10,
              }}
            >
              Navega las bases, la galería histórica y todos los diseños libremente
            </div>
          </div>
        </PhoneFrame>

        <div
          style={{
            textAlign: 'center',
            fontFamily: 'var(--font-body)',
            fontSize: 42,
            fontWeight: 700,
            lineHeight: 1.28,
            color: '#E5E9ED',
            maxWidth: 900,
          }}
        >
          Mira <span style={{ color: LIME }}>A Mano, Digital e IA</span> antes de decidir tu voto.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ESCENA 3 (240–375f | 8s–12.5s): PASO 2 · TU CORREO, UNA SOLA VEZ
   Pide el correo recién al votar o subir, y queda guardado para ambas acciones
============================================================================ */
const Scene3OneEmail: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  // Simulated email typing from frame 16 to 56
  const fullEmail = 'tu.nombre@correo.cl';
  const typedCount = Math.floor(
    interpolate(frame, [16, 56], [0, fullEmail.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );
  const shownEmail = fullEmail.slice(0, typedCount);

  // Confirm button click & saved confirmation around frame 68
  const btnScale = interpolate(frame, [62, 68, 74], [1, 0.94, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const savedPop = spring({
    frame: Math.max(0, frame - 72),
    fps,
    config: { damping: 15, stiffness: 170 },
  });
  const card2Pop = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const fadeOut = interpolate(frame, [122, 135], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isSaved = frame >= 70;

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <BackgroundStage accentX={600} accentY={640} />
      <AbsoluteFill
        style={{
          padding: '105px 80px 100px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TopBrandBar badgeText="PASO 2 · SOLO AL PARTICIPAR" />

        <div
          style={{
            textAlign: 'center',
            opacity: interpolate(enter, [0, 1], [0, 1]),
            translate: `0px ${interpolate(enter, [0, 1], [30, 0])}px`,
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 82,
              fontWeight: 900,
              lineHeight: 1.04,
              letterSpacing: '-0.03em',
              color: TEXT,
            }}
          >
            TU CORREO,
            <br />
            <span style={{ color: LIME }}>UNA SOLA VEZ</span>
          </div>
        </div>

        <PhoneFrame
          scale={interpolate(enter, [0, 1], [0.94, 1])}
          translateY={interpolate(enter, [0, 1], [30, 0])}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#121417',
              padding: 36,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Modal card requesting email on action */}
            <div
              style={{
                backgroundColor: SURFACE,
                borderRadius: 32,
                padding: 34,
                border: `2px solid ${isSaved ? LIME : BORDER}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: 18,
                    backgroundColor: 'rgba(180,245,86,0.14)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 32,
                  }}
                >
                  {isSaved ? '✅' : '✉️'}
                </div>
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: TEXT }}>
                    {isSaved ? '¡Correo guardado!' : 'Confirma con tu correo'}
                  </div>
                  <div style={{ fontSize: 21, color: MUTED, marginTop: 2 }}>
                    {isSaved
                      ? 'Ya quedas listo para todo el concurso'
                      : 'Solo se pide al votar o subir tu diseño'}
                  </div>
                </div>
              </div>

              {/* Input field */}
              <div
                style={{
                  padding: '20px 24px',
                  borderRadius: 18,
                  backgroundColor: '#0E1012',
                  border: `2px solid ${isSaved ? LIME : 'rgba(180,245,86,0.5)'}`,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 26,
                  fontWeight: 700,
                  color: TEXT,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  {shownEmail}
                  {!isSaved && frame % 18 < 9 && (
                    <span style={{ color: LIME }}>|</span>
                  )}
                </span>
                {isSaved && (
                  <span style={{ color: LIME, fontSize: 24 }}>✓</span>
                )}
              </div>

              {/* Button */}
              <div
                style={{
                  padding: '20px 24px',
                  borderRadius: 18,
                  backgroundColor: LIME,
                  color: '#0E1012',
                  fontSize: 26,
                  fontWeight: 900,
                  textAlign: 'center',
                  scale: `${btnScale}`,
                }}
              >
                {isSaved ? '✓ Identidad recordada en tu dispositivo' : 'Continuar y guardar →'}
              </div>
            </div>

            {/* Dual unlocked actions panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 19,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  color: MUTED,
                  textAlign: 'center',
                }}
              >
                UN SOLO INGRESO SIRVE PARA AMBAS ACCIONES
              </div>

              <div
                style={{
                  padding: '22px 26px',
                  borderRadius: 24,
                  backgroundColor: isSaved ? 'rgba(180,245,86,0.12)' : ELEVATED,
                  border: `2px solid ${isSaved ? LIME : BORDER}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: isSaved ? interpolate(savedPop, [0, 1], [0.4, 1]) : 0.45,
                  scale: `${isSaved ? interpolate(savedPop, [0, 1], [0.94, 1]) : 1}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <span style={{ fontSize: 34 }}>❤️</span>
                  <div>
                    <div style={{ fontSize: 27, fontWeight: 800, color: TEXT }}>
                      Votar por tus favoritas
                    </div>
                    <div style={{ fontSize: 20, color: MUTED }}>
                      1 voto por categoría, sin repetir correo
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: isSaved ? LIME : 'rgba(255,255,255,0.08)',
                    color: '#0E1012',
                    fontSize: 24,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isSaved ? '✓' : '·'}
                </div>
              </div>

              <div
                style={{
                  padding: '22px 26px',
                  borderRadius: 24,
                  backgroundColor: isSaved ? 'rgba(180,245,86,0.12)' : ELEVATED,
                  border: `2px solid ${isSaved ? LIME : BORDER}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: isSaved ? interpolate(card2Pop, [0, 1], [0.4, 1]) : 0.45,
                  scale: `${isSaved ? interpolate(card2Pop, [0, 1], [0.94, 1]) : 1}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <span style={{ fontSize: 34 }}>🎨</span>
                  <div>
                    <div style={{ fontSize: 27, fontWeight: 800, color: TEXT }}>
                      Subir tu propia insignia
                    </div>
                    <div style={{ fontSize: 20, color: MUTED }}>
                      Ya queda asociado a tu mismo correo
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    backgroundColor: isSaved ? LIME : 'rgba(255,255,255,0.08)',
                    color: '#0E1012',
                    fontSize: 24,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isSaved ? '✓' : '·'}
                </div>
              </div>
            </div>
          </div>
        </PhoneFrame>

        <div
          style={{
            textAlign: 'center',
            fontFamily: 'var(--font-body)',
            fontSize: 40,
            fontWeight: 700,
            lineHeight: 1.28,
            color: '#E5E9ED',
            maxWidth: 920,
          }}
        >
          Se guarda en tu celular para <span style={{ color: LIME }}>votar y subir</span> sin volver a pedirlo.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ESCENA 4 (375–480f | 12.5s–16s): CIERRE Y LLAMADO AL GRUPO SCOUT
============================================================================ */
const Scene4ClosingCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 130 },
  });

  const pulse = 1 + Math.sin(frame / 7) * 0.025;

  return (
    <AbsoluteFill>
      <BackgroundStage accentX={540} accentY={820} />
      <AbsoluteFill
        style={{
          padding: '120px 80px 120px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          textAlign: 'center',
        }}
      >
        {/* Logo + Group Identity */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
            opacity: interpolate(enter, [0, 1], [0, 1]),
            scale: `${interpolate(enter, [0, 1], [0.85, 1])}`,
          }}
        >
          <div
            style={{
              width: 200,
              height: 200,
              borderRadius: 48,
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '2px solid rgba(180,245,86,0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
              boxShadow: '0 24px 64px rgba(180,245,86,0.22)',
            }}
          >
            <Img
              src={staticFile('logo/LOGO_SANTA.png')}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: LIME,
            }}
          >
            GRUPO SANTA ISABEL DE HUNGRÍA
          </div>
        </div>

        {/* Big Headline */}
        <div
          style={{
            opacity: interpolate(enter, [0, 1], [0, 1]),
            translate: `0px ${interpolate(enter, [0, 1], [40, 0])}px`,
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 96,
              fontWeight: 900,
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
              color: TEXT,
            }}
          >
            ¡ENTRA, MIRA
            <br />
            <span style={{ color: LIME }}>Y PARTICIPA!</span>
          </div>
          <div
            style={{
              marginTop: 28,
              fontFamily: 'var(--font-body)',
              fontSize: 42,
              fontWeight: 600,
              lineHeight: 1.35,
              color: '#D5DCE3',
              maxWidth: 840,
              marginInline: 'auto',
            }}
          >
            Ayúdanos a elegir la insignia oficial del Campamento de Verano 2027.
          </div>
        </div>

        {/* CTA Card */}
        <div
          style={{
            width: '100%',
            backgroundColor: SURFACE,
            borderRadius: 38,
            padding: '40px 36px',
            border: `2.5px solid ${LIME}`,
            boxShadow: '0 28px 70px rgba(180,245,86,0.18)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            scale: `${pulse}`,
          }}
        >
          <div
            style={{
              padding: '14px 34px',
              borderRadius: 999,
              backgroundColor: LIME,
              color: '#0E1012',
              fontFamily: 'var(--font-display)',
              fontSize: 38,
              fontWeight: 900,
            }}
          >
            ✨ Toca el enlace del grupo
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 28,
              fontWeight: 700,
              color: TEXT,
            }}
          >
            concurso-insignia-ggssih.netlify.app
          </div>
          <div
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 30,
              fontWeight: 700,
              color: MUTED,
            }}
          >
            Recepción de propuestas hasta el <span style={{ color: LIME }}>18 de Diciembre</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const AccesoLibreVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: 'hidden' }}>
      {/* Música alegre y motivadora ya disponible en el proyecto */}
      <Audio
        src={staticFile('audio/daynigthmorning-choose-motivation-281450.mp3')}
        volume={(f) =>
          interpolate(f, [0, 18, 435, 480], [0.2, 0.85, 0.85, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />

      <Sequence from={0} durationInFrames={120} name="01. Acceso Libre Sin Registro">
        <Scene1FreeAccess />
      </Sequence>

      <Sequence from={120} durationInFrames={120} name="02. Recorre las Insignias">
        <Scene2BrowseDesigns />
      </Sequence>

      <Sequence from={240} durationInFrames={135} name="03. Tu Correo Una Sola Vez">
        <Scene3OneEmail />
      </Sequence>

      <Sequence from={375} durationInFrames={105} name="04. Cierre Grupo Scout">
        <Scene4ClosingCTA />
      </Sequence>
    </AbsoluteFill>
  );
};
