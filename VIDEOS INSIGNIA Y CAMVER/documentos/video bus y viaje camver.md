# Contexto y Resumen de Handoff — Video Bus y Ruta CAMVER 27 (GGSSIH) + Sesión Instructivo

Este documento consolida la arquitectura, decisiones de diseño, activos procesados, reglas del usuario, aprendizajes técnicos y entregables generados durante esta conversación (`58b584ab-5386-47d9-8171-016de21ab7e6`), listo como contexto base para producir el próximo video del grupo **GGSSIH** en este workspace.

---

## 1. Identificación y Alcance del Proyecto
- **Workspace:** `c:\Users\user\Desktop\VIDEOS INSIGNIA Y CAMVER`
- **Stack (`package.json`):** `remotion` `4.0.276`, `@remotion/cli` `4.0.276`, `@remotion/transitions` `4.0.276`, `@remotion/motion-blur` `4.0.276`, `@remotion/google-fonts` `4.0.276`, `@remotion/media-utils` `4.0.276`, `react` `18.3.1`, `zod` `3.23.8`, `typescript` `5.6.3`.
- **Bloques completados en esta sesión:**
  1. **Video principal del Bus / Viaje CAMVER 27 (`src/bus/`):** Arquitectura modular `60 fps` de **29 segundos (`1740 frames`)** en formato dual responsivo `9:16` y `16:9` (`BusMasterVideo` y `BusMasterVideo16x9`).
  2. **Video Instructivo Oficial del Concurso (`src/InstructivoVideo.tsx`):** Flujo paso a paso de carga de insignias y votación del portal web (`30 fps`, `2249 frames`, `Instructivo9x16` e `Instructivo16x9`), realizado al inicio de la misma conversación.

---

## 2. Reglas y Preferencias del Usuario (Aplicar en Próximos Videos)
Estas directrices surgieron explícitamente al iterar los videos y deben respetarse desde el primer borrador:

1. **No generar ni renderizar MP4 sin autorización previa:**
   - Iterar siempre en vivo en **Remotion Studio** (`http://localhost:3000`) o mediante aprobaciones parciales antes de ejecutar `remotion render`. Solo renderizar cuando el usuario lo apruebe explícitamente (*"listo renderiza ambos videos"*).
2. **Adecuación total al público Scout (niños, jóvenes y familias):**
   - Evitar pistas musicales con groserías, letras explícitas o tono agresivo/invasivo (por eso se descartó el track vocal y luego el remix de Snoop Dogg *Outta Da Blue*).
   - Priorizar música energética, alegre, anímica y limpia para todo rango etario, con cortes visuales clavados al beat/percusión.
3. **Formatos duales responsivos desde el inicio (`9:16` y `16:9`):**
   - Toda nueva escena y composición debe adaptarse automáticamente mediante dimensiones del viewport (`getGridLayout(width, height)` / `isLandscape = width > height`) y registrarse en `src/Root.tsx` en ambos formatos (`1080x1920` y `1920x1080`).
4. **Geometría pura en grillas y contraste directo del logo:**
   - **Cero texto dentro de las baldosas de la grilla** (`Scene01` y `Scene02`).
   - En revelaciones sobre amarillo (`#FFD600`), **no agregar borde negro alrededor del logo**; dejar el escudo limpio para que sus colores contrasten directo contra el fondo amarillo.
5. **Branding realista sobre vehículos u objetos:**
   - Al integrar el escudo oficial (`logo-scout.png`) sobre fotografías o renders multiángulo, ubicarlo en zonas automotrices verosímiles (frente/trompa entre focos, flanco lateral bajo ventanas, portalón trasero y techo) con homografía en perspectiva 3D y mezcla de iluminación/sombreado acorde a la carrocería, nunca pegado al azar.
6. **Globos/nubes estilo cómic limpios (sin puntos halftone):**
   - Preferir globos rectangulares sesgados con esquinas redondeadas, cola curva afilada continua en un solo trazado, sombra tinta sólida `#000000` desplazada y líneas finas interiores en las esquinas — **sin tramas de puntos detrás ni destellos externos**.
   - Variar levemente inclinación, radio y dirección de cola entre globos manteniendo los colores vibrantes existentes y tipografía `Bangers`.
7. **Ritmo narrativo legible (pausas y anticipación):**
   - Evitar que frases clave queden ocultas o demasiado rápidas (ej. dividir `"EN UN ABRIR / Y CERRAR DE OJOS..."` en dos líneas grandes).
   - Dar respiro de lectura (~2s), una pausa de anticipación antes de transiciones abruptas y una pausa con ojos cerrados (`Z z Z . . .`) en efectos de parpadeo antes del salto de ubicación.
8. **Cierre institucional obligatorio:**
   - Transición limpia hacia un final de marca con logo en rebote elástico y créditos:
     - `Grupo Guías y Scout Santa Isabel de Hungría`
     - `Todos los derechos reservados`
9. **Limpieza de texturas/mapas generados:**
   - Eliminar íconos sueltos o duplicados que sobren en imágenes generadas (guardando siempre respaldo original en `public/assets/bus-raw/`).

---

## 3. Arquitectura del Video Bus (`src/bus/` — `1740 frames` = `29.0 s` @ `60 fps`)

### Configuración Centralizada (`src/bus/config/projectConfig.ts`)
- **Resoluciones:** `1080x1920` (`9:16`) y `1920x1080` (`16:9`) a `VIDEO_FPS = 60`.
- **Paleta:** `COLORS.heroYellow = '#FFD600'`, `COLORS.black = '#000000'`, `COLORS.scoutAccent = '#FFFFFF'`.
- **Grilla adaptativa (`getGridLayout(width, height)`):** `3 cols x 5 filas` en `9:16` y `5 cols x 3 filas` en `16:9` con divisores nítidos de `6px` (`GRID.lineWidth`).
- **Duraciones (`SCENE_DURATIONS`):** `{ s1: 120, s2: 240, s3: 240, s4: 900, s5: 240 }`.
- **Datos del viaje (`TRIP_INFO`):**
  - Origen: `Santiago - Plaza del Cristo`
  - Destino: `Camping Don Memo - San Fabián de Alico`
  - Salida: `SÁBADO 30 ENERO` · `07:00 AM`
  - Distancia y tiempo: `407 KMS` · `4 HRS 35 MINS` (`SEGÚN MAPS`)
  - Regreso: `SÁBADO 06 FEBRERO`
- **Flags (`PROJECT_CONFIG.flags`):** `enableAudio: true`, `enableSfx: false`, `highQualityFX: false`, `showSafeZones: false`, `enableLoopOut: false`.

### Componentes Reutilizables (`src/bus/components/` y `src/bus/utils/`)
- `CameraRig.tsx`: Cámara global determinística (basada únicamente en `frame`, sin `Math.random()`) para `zoom`, `panX`, `panY`, `rotationDeg` y `shakeIntensity`.
- `ReactiveGrid.tsx`: Grilla geométrica Swiss responsiva (`diagonal`, `static`, `shutter`), pulso rítmico al beat, vueltas completas 3D (`360°`) por columna/fila con `preserve-3d` y slot central (`centerTileContent`).
- `SmartAsset.tsx`: Carga imágenes vía `staticFile()` con `flipX`, `scale`, `offsetX`, `offsetY` y fallbacks SVG integrados (`bus-top`, `bus-front`, `bus-side`, `bus-34-front`, `bus-34-rear`, `bus-rear`, `logo-scout`).
- `PostProcessing.tsx`: Contraste/saturación sutil (`contrast(1.04) saturate(1.03)`), viñeta radial, film grain SVG animado al `3.5%` en `overlay` (`seed` cada 2 frames) y `<CameraMotionBlur>` condicional bajo `highQualityFX`.
- `AudioDesign.tsx`: Pista principal con fade-in (`0..6f`), atenuación automática (`ducking` a `0.32`) durante el cierre de párpados `Z z Z...` en Escena 4 (`s4Start + 646..706f`), fade-out final y guard `enableSfx` para efectos opcionales.
- `ProductionHUD.tsx`: Overlay de zonas seguras apagado por defecto (`showSafeZones: false`). *(Nota: `getActiveSceneLabel` actualmente cubre hasta Escena 4).*
- `timing.ts`: Utilidades `interpolatePhases`, `beatToFrame`, `frameToBeat` y `beatPulse`.

### Línea de Tiempo por Escena (`src/bus/MasterVideo.tsx`)
1. **`Scene01_GridIntro.tsx` (`0–120f` | `0:00–0:02.0`):** Armado mecánico diagonal de las baldosas amarillas sobre fondo negro + onda rítmica sutil + zoom limpio `1.0 → 1.018 → 1.0`.
2. **`Scene02_TopDownPass.tsx` (`120–360f` | `0:02.0–0:06.0`):** Cruce fluido de `bus-top.png` (se quitaron ángulos de costado/diagonal de esta escena), activando vueltas completas 3D de las baldosas al paso del bus hasta revelar `logo-scout.png` sin borde negro en la celda central con destello diagonal (`sheen`).
3. **`Scene03_FrontReveal.tsx` (`360–600f` | `0:06.0–0:10.0`):**
   - Salida en obturador mecánico (`0–24f`) revelando `bus-front.png`.
   - Texto sorpresa `CAMVER 27` en tipografía `Bangers` (`@remotion/google-fonts/Bangers`) saliendo en 2.5D desde atrás del bus en `SURPRISE_START = 37` (clap fuerte).
   - 5 cortes rápidos al beat de `100 BPM` (`18f` por corchea + `36f` remate): `cut-34-front` (`110–128`), `cut-side` (`128–146`), `cut-34-rear` (`146–164`), `cut-rear` (`164–182`), `cut-front-hero` (`182–218`), cerrando con cortina amarilla/negra (`218–240f`).
4. **`Scene04_RouteMap.tsx` (`600–1500f` | `0:10.0–0:25.0`):**
   - Zoom desde mapa completo (`18–56f`) al Punto A (`Santiago - Plaza del Cristo`), caída estilo videojuego de `bus-34-front.png` (`54–67f` con squash & stretch y onda expansiva).
   - Recorrido de ida siguiendo `ROUTE_POINTS` (14 coordenadas sobre `mapa-ruta.jpg` de `2752x1536`) hasta `Camping Don Memo - San Fabián de Alico` (`108–310f`) con 4 globos cómic (`¡SALIDA!`, `DISTANCIA`, `TIEMPO DE VIAJE`, `¡LLEGAMOS! ¡LO PASARON INCREÍBLE!`) + confeti.
   - Regreso con `Z z Z` flotantes sobre el bus (`392–646f`) + globos `¡TODOS VIENEN ZZZ!` (`398–468f`) y `"EN UN ABRIR / Y CERRAR DE OJOS..."` en 2 líneas (`484–608f`).
   - Pausa de anticipación, efecto literal de párpados cerrados con pausa y texto `"Z z Z . . ."` (`646–708f`, salto a Plaza en `676f`), despertar festivo en `PLAZA DEL CRISTO` (`712–900f`) y cortina de transición final (`882–900f`).
5. **`Scene05_Outro.tsx` (`1500–1740f` | `0:25.0–0:29.0`):**
   - Apertura de cortina (`0–18f`), fondo oscuro `#0B0B0C` con halo cálido `#FFD600` y esquinas técnicas.
   - Entrada en rebote elástico de `logo-scout.png` (`LOGO_ENTER_FRAME = 10`) con anillo dorado expansivo, destello diagonal y micro-pulso en `FINALE_PULSE_FRAME = 175`.
   - Tipografía `Montserrat` (`500`, `700`, `800`): `"Grupo Guías y Scout Santa Isabel de Hungría"` + divisor dorado + `"Todos los derechos reservados"`.

---

## 4. Activos, Branding 2.5D y Audio del Bus
- **Extracción y Branding (`scripts/extract-bus-assets.py` y `scripts/brand-bus-assets.py`):**
  - Fuente múltiple original: `public/assets/galeria/Contexto bus.jfif` (respaldos limpios sin logo guardados en `public/assets/bus-raw/`).
  - Escudo aplicado con homografía en perspectiva (`find_perspective_coeffs`) y sombreado de pintura (`stamp_logo_quad`) en los 6 activos finales de `public/assets/`: `bus-top.png` (pre-volteado mirando a la derecha, `busTop.flipX: false`), `bus-side.png`, `bus-34-front.png`, `bus-34-rear.png`, `bus-front.png`, `bus-rear.png`, más `logo-scout.png`.
- **Mapa limpio (`public/assets/mapa-ruta.jpg`, `2752x1536`):**
  - Convertido desde `Gemini_Generated_Image_lwhdsjlwhdsjlwhd.jfif` y limpiado mediante inpainting armónico eliminando los dos íconos amarillos sobrantes a la derecha de Santiago (`x: 1022–1094, y: 160–226`) y Camping Don Memo (`x: 1920–2008, y: 984–1056`). Respaldo original en `public/assets/bus-raw/mapa-ruta-orig.jpg`.
- **Música final (`public/audio/`):**
  - Tema elegido y aprobado: **Infraction – "The New Stomp"** (`100 BPM` exacto, `https://www.youtube.com/watch?v=IkOZSVTpmJs`, descarga completa en `public/audio/track-ikoz-full.mp3`).
  - Mezcla recortada final: `public/audio/music-bus-stomp.mp3` (`29.4 s`, `256 kbps`, extraída desde `0:23.98` hasta el remate natural `"WOO!"` en silencio, con fade-in de `10 ms` y techo `-0.5 dB` / pico `0.94`).

---

## 5. Primera Parte de la Sesión: Video Instructivo Oficial
- **Composiciones en `src/Root.tsx`:** `Instructivo16x9` y `Instructivo9x16` (`2249 frames`, `30 fps`).
- **Archivos principales:** `src/InstructivoVideo.tsx`, `src/config/instructivoVoiceTiming.ts`, `scripts/generate-instructivo-voiceover.py`.
- **Ajustes realizados:** Corrección del puntero/flecha UI, cambio a locución femenina más dinámica (`edge-tts`) con temporización por palabra (`INSTRUCTIVO_WORD_FRAMES`), música de fondo desde YouTube con subida de volumen para mantener energía, y renderizado final de ambos MP4.

---

## 6. Registro de Entregables y Archivos Clave

### Videos Finales Verificados (`out/`)
- `out/bus-scout-final.mp4` — `27.52 MB` · `1080x1920` (9:16), `60 fps`, `29.06 s`, H.264 + AAC `48 kHz` stereo (`253 kb/s`).
- `out/bus-scout-16x9-final.mp4` — `28.98 MB` · `1920x1080` (16:9), `60 fps`, `29.06 s`, H.264 + AAC `48 kHz` stereo (`253 kb/s`).
- `out/instructivo-camver2027-9x16.mp4` — `7.41 MB` (30 fps).
- `out/instructivo-camver2027-16x9.mp4` — `6.84 MB` (30 fps).

### Código y Scripts Asociados
- `src/bus/`: `MasterVideo.tsx`, `config/projectConfig.ts`, `utils/timing.ts`, `components/` (`AudioDesign.tsx`, `CameraRig.tsx`, `PostProcessing.tsx`, `ProductionHUD.tsx`, `ReactiveGrid.tsx`, `SmartAsset.tsx`), `scenes/` (`Scene01_GridIntro.tsx`, `Scene02_TopDownPass.tsx`, `Scene03_FrontReveal.tsx`, `Scene04_RouteMap.tsx`, `Scene05_Outro.tsx`).
- `src/Root.tsx`: Carpetas `BusScout-9x16` (`BusMasterVideo`, `BusScene01`–`05`) y `BusScout-16x9` (`BusMasterVideo16x9`, `BusScene01-16x9`–`05-16x9`), además de `Instructivo16x9` / `Instructivo9x16`.
- `scripts/`: `extract-bus-assets.py`, `brand-bus-assets.py`, `generate-instructivo-voiceover.py` y dependencias Python locales en `scripts/pydeps/` (`yt-dlp`).

---

## 7. Entorno Técnico y Gotchas Resueltos (Para Próximas Sesiones)
1. **FFmpeg en Windows (sin instalación global en `PATH`):**
   - Usar el binario incluido con Remotion: `node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe`.
   - **Importante:** Esa compilación de FFmpeg no incluye el filtro `afade`; aplicar curvas fade-in/fade-out o normalización de audio en Python (`numpy` + `wave`) antes de codificar a MP3.
2. **Descarga de audio de YouTube:**
   - `yt-dlp` está instalado en `scripts\pydeps`; invocar con `$env:PYTHONPATH = "scripts\pydeps"; python -m yt_dlp --ffmpeg-location ...`.
3. **Renderizado en Remotion sin timeout de `chrome-headless-shell`:**
   - Antes de renderizar o sacar stills, matar procesos colgados de `chrome-headless-shell` y usar `--timeout=120000` tras empaquetar con `node .\node_modules\@remotion\cli\remotion-cli.js bundle src/index.ts --out-dir build`.
4. **Falta de archivos SFX en `public/audio/`:**
   - No existen `sfx-tile-click.mp3`, `sfx-bus-whoosh.mp3` ni `sfx-logo-hit.mp3` en disco; mantener `enableSfx: false` en `PROJECT_CONFIG.flags` mientras no se agreguen esos archivos reales para evitar errores 404 en Chromium.
5. **Giro 3D en `ReactiveGrid.tsx`:**
   - Mantener `transformStyle: 'preserve-3d'` y `backfaceVisibility` correctamente aislados en contenedores hijo para que las vueltas de `360°` funcionen limpiamente tanto en Studio como en render H.264.
6. **Importación de media en Remotion `4.0.276`:**
   - Usar `<Audio>` e `<Img>` desde `'remotion'` (no `@remotion/media`).
7. **TypeScript (`tsc --noEmit`):**
   - `src/bus/` y `src/Root.tsx` compilan con `0` errores; existe un error previo ajeno e intacto en `src/components/SwissHudOverlay.tsx`.
8. **Archivos temporales:**
   - Los scripts de verificación, audios intermedios WAV/MP3 y hojas de contacto PNG quedaron aislados fuera del repo en la carpeta `scratch/` del brain de la conversación `58b584ab-5386-47d9-8171-016de21ab7e6`, dejando limpio el proyecto.

---

## 8. Plantilla Rápida para Iniciar el Próximo Video

> Toma como contexto `@[documentos/video bus y viaje camver.md]`. Vamos a crear un nuevo video en `c:\Users\user\Desktop\VIDEOS INSIGNIA Y CAMVER`:
> - **Tema / Objetivo:** *[Ej: Video resumen actividades / Invitación campamento / etc.]*
> - **Reglas obligatorias:**
>   1. Trabajar primero iterando en **Remotion Studio** (`http://localhost:3000`); **no renderizar ningún MP4 sin aprobación previa**.
>   2. Formato dual responsivo **`9:16` (`1080x1920`) y `16:9` (`1920x1080`)**, reutilizando los componentes de `src/bus/` (`CameraRig`, `PostProcessing`, `SmartAsset`, `Scene05_Outro` o similar) cuando aplique.
>   3. **Audio y estética aptos para niños, jóvenes y familias Scout** (sin lenguaje explícito ni música invasiva), sincronizado al beat exacto en momentos clave.
>   4. Cierre institucional oficial con logo `public/assets/logo-scout.png`: **`Grupo Guías y Scout Santa Isabel de Hungría`** y **`Todos los derechos reservados`**.
