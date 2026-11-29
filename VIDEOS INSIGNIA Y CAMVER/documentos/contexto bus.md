Actúa como un Director Técnico de Motion Graphics y Desarrollador Senior experto en Remotion (React + TypeScript).

Vamos a construir un proyecto **100% autocontenido en Remotion** para producir un video vertical de alto impacto (1080x1920, 9:16, 60fps, 12 segundos / 720 frames) protagonizado por un **bus interurbano de larga distancia** y el **logo de un Grupo Scout**. El estilo combina **Swiss Graphic Motion 2D** (grilla geométrica amarilla y negra) con **fotorrealismo 2.5D** y postproducción cinematográfica nativa en código.

El proyecto debe quedar estructurado de forma ultra modular para iterar escena por escena en **Remotion Studio** y renderizar el video final listo para Instagram Reels / TikTok / YouTube Shorts sin pasar por ningún otro software.

---

### 1. STACK Y DEPENDENCIAS DE REMOTION
Inicializa un proyecto Remotion con TypeScript e instala los paquetes oficiales necesarios:
- `remotion`, `@remotion/cli`, `@remotion/transitions`, `@remotion/motion-blur` (opcionalmente activable en render final) y `@remotion/media-utils`.

---

### 2. IDENTIDAD VISUAL Y REGLAS ESTRICTAS
- **Formato:** `1080x1920` (9:16), `60fps`, `720 frames` (12 segundos).
- **Paleta centralizada en `src/config/projectConfig.ts`:**
  - Amarillo heroico de la grilla: `#FFD600`.
  - Fondo y líneas estructurales: `#000000`.
  - Color de acento del Grupo Scout (`SCOUT_ACCENT_COLOR`): configurable (por defecto `#FFFFFF`, preparado para adaptarlo a los colores de la pañoleta).
- **REGLA CRÍTICA:** CERO texto dentro de las baldosas amarillas de la grilla. La cuadrícula es geometría pura.
- **Grilla base:** Matriz de `3 columnas x 5 filas` cubriendo el lienzo de borde a borde con líneas negras nítidas de `6px`.
- **Motor rítmico por BPM:** Define `BPM = 128` en `projectConfig.ts` y crea los helpers `beatToFrame(beat: number)` y `frameToBeat(frame: number)` en `src/utils/timing.ts` para clavar cortes, golpes de cámara y reacciones de celdas al ritmo musical.

---

### 3. GESTIÓN DE ACTIVOS (`public/assets/` y `public/audio/`)
Crea un componente inteligente `<SmartAsset />` que cargue imágenes desde `public/assets/` usando `staticFile()`, con soporte para `flipX`, `scale`, `offsetX`, `offsetY` y un **fallback visual limpio en SVG** si el archivo aún no existe (para que Remotion Studio arranque sin errores desde el primer minuto):
- `public/assets/bus-top.png` → Vista cenital del bus interurbano (`flipX: true` configurable para controlar dirección izquierda → derecha).
- `public/assets/bus-side.png` → Vista lateral completa del bus interurbano.
- `public/assets/bus-34-front.png` → Vista 3/4 frontal del bus interurbano.
- `public/assets/bus-34-rear.png` → Vista 3/4 trasera (preparada para futuras escenas).
- `public/assets/logo-scout.png` → Logo oficial del Grupo Scout en PNG transparente (fallback: emblema geométrico temporal centrado solo en la Escena 4).

Para el audio, crea `src/components/AudioDesign.tsx` con un interruptor `enableAudio: false` por defecto en `projectConfig.ts` (evitando errores 404 hasta que agregue los archivos) preparado para 4 pistas sincronizadas mediante `<Audio>` y `<Sequence>`:
- `public/audio/music-128bpm.mp3` (con fade-in suave y curva de volumen).
- `public/audio/sfx-tile-click.mp3` (sincronizado con el armado/rotación de celdas).
- `public/audio/sfx-bus-whoosh.mp3` (sincronizado con el cruce del bus).
- `public/audio/sfx-logo-hit.mp3` (impacto grave en la revelación del logo Scout).

---

### 4. COMPONENTES CORE DE CALIDAD ESTUDIO
Crea estos componentes reutilizables en `src/components/`:
1. **`CameraRig.tsx`:** Contenedor global que permite animar zoom suave (*push-in*), paneos y *micro-camera shake* determinístico (usando funciones matemáticas con `frame`, nunca `Math.random()`) cuando el bus cruza a alta velocidad o cae el logo.
2. **`ReactiveGrid.tsx`:** La matriz 3x5 de baldosas amarillas. Recibe opcionalmente las coordenadas `(x, y)` de un objeto en movimiento para calcular la distancia real a cada celda y aplicar física reactiva: rotación (`-8deg` a `+8deg`), micro-desplazamiento (`±10px`) y escala (`0.95`), dejando ver el fondo negro detrás de las esquinas y regresando con efecto `spring`.
3. **`PostProcessing.tsx`:** Capa de acabado cinematográfico 100% nativa en Remotion:
   - **Film Grain animado:** Overlay SVG ligero con `feTurbulence` que cambia de `seed` cada 2 frames al `3.5%` de opacidad (`mix-blend-mode: overlay`) para fusionar el bus fotorrealista con los bloques planos amarillos.
   - **Viñeta sutil y contraste:** Degradado radial oscuro muy suave en los bordes + ajuste fino de contraste (`contrast(1.04) saturate(1.03)`).
   - **Modo Rendimiento (`highQualityFX` en `projectConfig.ts`):** Cuando está en `false`, desactiva efectos pesados como `<CameraMotionBlur>` o filtros complejos para editar fluido en Remotion Studio; cuando está en `true`, activa el *motion blur* real en los cruces rápidos del bus para el render final.
4. **`ProductionHUD.tsx`:** Overlay opcional (`showSafeZones` en `projectConfig.ts`, siempre apagado en render si se configura) que muestra las zonas seguras de Instagram Reels/TikTok, el nombre de la escena, el frame actual y el beat actual.

---

### 5. ARQUITECTURA DE ESCENAS (`src/scenes/`)
Monta las 4 escenas en `src/MasterVideo.tsx` usando `<TransitionSeries>` de `@remotion/transitions` (o secuencias modulables con transiciones geométricas propias):

- **`Scene01_GridIntro.tsx` (Frames 0–150 | 0:00–0:02.5):**
  Armado diagonal mecánico de las 15 baldosas amarillas con `spring` seco (`damping: 13, stiffness: 220`), seguido de una onda rítmica de escala y micro-inclinación en el beat + zoom suave de cámara (`1.0` → `1.04`).
- **`Scene02_TopDownPass.tsx` (Frames 150–360 | 0:02.5–0:06.0):**
  Cruce horizontal de `bus-top.png` por la fila central (fila 3). Curva de velocidad con *easing* cinematográfico (entrada rápida → paso controlado en el centro para lucir el bus → aceleración de salida). Activa la física reactiva de `ReactiveGrid`, aplica doble sombra realista (sombra proyectada difusa + oclusión de contacto), micro-vibración de motor (`±1.2px` en Y) y un leve *camera shake* en el clímax del cruce.
- **`Scene03_MultiAngleShowcase.tsx` (Frames 360–540 | 0:06.0–0:09.0):**
  Corte seco al beat. La grilla se reorganiza en un corredor gráfico horizontal de alto contraste:
  - *Parte A (95 frames):* Cruce dinámico de `bus-side.png` con líneas cinéticas en *parallax* simulando velocidad en carretera.
  - *Parte B (85 frames):* *Punch-in* al beat hacia `bus-34-front.png` entrando en ángulo diagonal con crecimiento de escala (`0.92` → `1.08`), sombra de piso realista bajo las ruedas y una baldosa amarilla desplazándose detrás para crear profundidad 2.5D.
- **`Scene04_ScoutLogoReveal.tsx` (Frames 540–720 | 0:09.0–0:12.0):**
  Transición de obturador mecánico (*Mechanical Shutter*): las celdas amarillas rotan/pliegan hacia los extremos despejando un bloque central negro de alto impacto. Entra `logo-scout.png` con animación elástica profesional (`spring` con leve rebote), sombra suave y un destello de luz diagonal (*light sweep* en CSS/SVG) al asentarse. Incluye opción `enableLoopOut: boolean` en `projectConfig.ts` para cerrar limpio o rearmar la grilla en *loop* infinito.

---

### 6. COMPOSICIONES Y SCRIPTS LISTOS PARA PUBLICAR
1. En `src/Root.tsx`, registra `MasterVideo` (completo) y cada escena individual (`Scene01`, `Scene02`, `Scene03`, `Scene04`) para poder trabajar y depurar cada bloque por separado.
2. Agrega estos scripts en `package.json`:
   - `npm run dev` → Inicia Remotion Studio.
   - `npm run render:draft` → Render rápido en 720p (`--scale=0.66 --crf=24`) para revisar ritmo en el celular.
   - `npm run render:final` → Render final en máxima calidad lista para redes (`out/video-scout-bus.mp4`, H.264, `--codec=h264 --pixel-format=yuv420p --crf=16`, 60fps).

---

### 7. ENTREGA INICIAL
Primero muéstrame la estructura de carpetas y archivos que vas a crear. Luego inicializa el proyecto completo con las 4 escenas funcionando (con fallbacks activos) y confírmame el comando para abrir Remotion Studio y ver la primera versión en vivo.