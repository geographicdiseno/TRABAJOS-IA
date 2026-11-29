# Contexto y Resumen de Handoff — Generación de Videos CAMVER 2027 (GGSSIH)

Este documento resume las decisiones, reglas de diseño, arquitectura de archivos, manejo de audio/voz y aprendizajes técnicos obtenidos durante la creación del video para la categoría **"A MANO"**, listo para usarse como contexto inicial al generar un nuevo video en este proyecto.

---

## 1. Intención y Alcance del Proyecto
- **Workspace:** `c:\Users\user\Desktop\VIDEOS INSIGNIA Y CAMVER`
- **Stack (`package.json`):** `remotion` `4.0.276`, `@remotion/cli` `4.0.276`, `@remotion/google-fonts` `4.0.276`, `react` `18.3.1`, `zod` `3.23.8`, `typescript` `5.6.3`.
- **Objetivo logrado en esta sesión:** Creación, previsualización interactiva, locución por escenas, música de fondo y renderizado en MP4 del video promocional de la categoría **"A MANO"** para el concurso oficial de diseño de insignia **CAMVER 2027** del grupo **GGSSIH**.

---

## 2. Reglas Obligatorias del Usuario (Respetar en el Próximo Video)
Estas directrices surgieron explícitamente durante la sesión y **deben aplicarse desde el primer borrador** en nuevos videos:

1. **Vistas previas antes de crear/renderizar:** Entregar primero una vista previa visual interactiva (ej. artefacto HTML/SVG con selector de escenas y formatos) para aprobación antes de escribir o renderizar el video final.
2. **PROHIBIDO poner contadores ni textos en las esquinas:** No incluir overlays, metadatos, contadores de frames ni textos en las esquinas (ni HUD tipo `SwissHudOverlay`).
3. **Incluir siempre el Logo Oficial del Grupo:** Usar `ASSET_PATHS.LOGO_SANTA` (`public/assets/logo/LOGO_SANTA.png`) visible en puntos clave (ej. inicio y cierre).
4. **Incluir siempre la Página Oficial de Subida de Trabajos:** Mostrar de forma clara y protagónica la URL `concurso-insignia-ggssih.netlify.app` (`REMOTE_BASE_URL` en `src/config/theme.ts`).
5. **Formatos obligatorios duales (`16:9` y `9:16`):** Toda composición debe adaptarse responsivamente (`isPortrait = height > width`) y registrarse en `src/Root.tsx` en:
   - Horizontal **16:9**: `1920x1080` a `30 fps`.
   - Vertical **9:16**: `1080x1920` a `30 fps`.
6. **Voz en off sincronizada sin cortes:** Medir la duración real de cada pista de voz generada y ajustar el `durationInFrames` de cada `<Sequence>` (y el total de la `<Composition>`) dejando un margen de respiro para que ninguna frase se corte al cambiar de escena.
7. **Música de fondo no invasiva:** Mantener la pista musical en volumen suave (ej. `0.12` con fade-in y fade-out) para dar total protagonismo a la voz en off (`volume={1}`).
8. **Alcance directo:** No recorrer ni reescribir el proyecto completo innecesariamente; generar directamente según los parámetros solicitados.

---

## 3. Decisiones Técnicas y Estilo Aplicado ("A MANO")
- **Estética visual (`src/CategoriaAManoVideo.tsx`):**
  - Estilo **dibujo a mano alzada** sobre cuaderno cuadriculado cálido (`#FBF7EE`), línea de margen roja y perforaciones de libreta, sin textos en esquinas.
  - Efecto *line-boil* artesanal mediante filtro SVG (`<feTurbulence>` + `<feDisplacementMap>`) variando `seed` cada 4 frames (`boilSeed = Math.floor(frame / 4) % 6`).
  - Paleta lúdica: tinta `#1E1E24`, coral `#FF5A36`, amarillo marcador `#FFD13B`, azul cobalto `#2B59C3`, menta `#2EC4B6`, blanco `#FFFFFF`.
  - Tipografías manuscritas y lúdicas (`@remotion/google-fonts`): `Caveat`, `Fredoka`, `SpaceMono` (peso `700`).
- **Estructura de escenas y sincronización de voz (`1130 frames` = `37.67s` @ `30 fps`):**
  1. **Escena 1 (`0–200`, `6.67s`) — `Scene1_PrimerTrazo`:** Lápiz animado dibujando trazos + logo del grupo + gancho inicial (`amano-s1.mp3`, ~6.07s).
  2. **Escena 2 (`200–425`, `7.50s`) — `Scene2_ExplosionCategoria`:** Presentación de la categoría `"¡A MANO!"` con resaltador amarillo (`amano-s2.mp3`, ~6.82s).
  3. **Escena 3 (`425–760`, `11.17s`) — `Scene3_ComoFunciona`:** 3 pasos lúdicos (`1. DIBUJA EN PAPEL`, `2. CREA TU INSIGNIA`, `3. TÓMALE UNA FOTO`) (`amano-s3.mp3`, ~10.56s).
  4. **Escena 4 (`760–935`, `5.83s`) — `Scene4_Autenticidad`:** Mensaje `"100% PULSO, ALMA Y TALENTO HUMANO"` (`amano-s4.mp3`, ~5.14s).
  5. **Escena 5 (`935–1130`, `6.50s`) — `Scene5_CierreWebCTA`:** Logo oficial, flechas a mano y bloque destacado con `concurso-insignia-ggssih.netlify.app` (`amano-s5.mp3`, ~5.62s).
- **Audio y Voz en Off:**
  - **Motor TTS disponible localmente:** Python `3.14.10` + `edge-tts` (sin necesidad de API keys externas). Voz utilizada: `es-CL-CatalinaNeural` (`rate` +6% a +10%, `pitch` `+4Hz`).
  - **Música de fondo:** `public/assets/audio/aberrantrealities-since-a-sensei-557253.mp3` (volumen `0.12` con fade-in en los primeros 20 frames y fade-out en los últimos 35 frames).

---

## 4. Registro de Archivos (Artifact Trail)

### Archivos Creados
- `src/CategoriaAManoVideo.tsx` — Composición completa adaptativa (`CategoriaAManoVideo`), fondo cuaderno (`SketchPaperBackground`) y 5 escenas animadas.
- `scripts/generate-amano-voiceover.py` — Script en Python (`edge-tts`) para sintetizar los 5 MP3 de locución en `public/assets/voiceover/amano-s1.mp3` .. `amano-s5.mp3`.
- `out/categoria-a-mano-16x9.mp4` — Render final en 16:9 (`1920x1080`, `1130 frames`).
- `out/categoria-a-mano-9x16.mp4` — Render final en 9:16 (`1080x1920`, `1130 frames`, `17.8 MB`).
- Preview HTML (en directorio de artefactos de la sesión anterior): `preview_a_mano.html`.

### Archivos Modificados
- `src/Root.tsx` — Registro de las composiciones `CategoriaAMano16x9` y `CategoriaAMano9x16` (`durationInFrames={1130}`, `fps={30}`).
- `package.json` — Scripts añadidos: `"render:amano:16x9"` y `"render:amano:9x16"`.

### Archivos Existentes Consultados (Solo Lectura)
- `src/config/theme.ts` — Tokens de marca (`COLORS`, `FONTS`, `ASSET_PATHS`, `REMOTE_BASE_URL`, `ensureBrandFontsLoaded`, `getLayoutMetrics`).
- `src/MainComposition.tsx` y `src/scenes/Scene12_OutroCTA.tsx` — Referencia de la composición principal (`Camver2027StompOpener`, 25s / 750 frames) y cómo se muestra la URL del concurso.
- `src/components/SwissHudOverlay.tsx` — Retorna `null` (tiene errores preexistentes de `tsc --noEmit` por imports/constantes sin uso no relacionados con el nuevo video).
- `public/assets/audio/` — Contiene `aberrantrealities-since-a-sensei-557253.mp3`, `stomp-beat-25s.mp3` y `stomp-beat.mp3`.

---

## 5. Gotchas Técnicos Resueltos
1. **Error de `delayRender` con `@remotion/google-fonts`:**
   - *Síntoma:* `TypeError: Cannot read properties of undefined (reading 'timeout')` en `continueRender` al ejecutar `remotion render` si se llama `loadFont()` en el nivel superior del módulo.
   - *Solución obligatoria:* Importar `fontFamily` y `loadFont` arriba, pero invocar `loadFont(...)` **únicamente dentro de una función con guardia lazy llamada dentro del componente React** (`if (fontsLoaded || typeof window === 'undefined') return;`), replicando el patrón de `ensureBrandFontsLoaded()` en `src/config/theme.ts`.
2. **Importación de `<Audio>`:** En esta versión de Remotion (`4.0.276`, sin `@remotion/media` instalado en `package.json`), `<Audio>` se importa directamente desde `'remotion'`.
3. **Desfase de voz en off por escena:** Si la duración inicial (ej. 20s) es menor que la suma de las locuciones (~34.2s de habla neta), las pistas de `<Sequence>` se cortan abruptamente. Medir siempre las duraciones antes de fijar `durationInFrames` o ajustar el texto del guion antes de generar las escenas.
4. **Estado de `npm run typecheck`:** `tsc --noEmit` reporta errores previos únicamente en `src/components/SwissHudOverlay.tsx` (variables/imports declarados sin usar); `src/CategoriaAManoVideo.tsx` y `src/Root.tsx` no presentaron errores.

---

## 6. Plantilla Rápida para Iniciar la Nueva Conversación
Puedes copiar y pegar esto al iniciar el nuevo chat:

> Adjunto el contexto del video anterior (`CategoriaAManoVideo`). Para el **nuevo video**:
> - **Tema / Categoría:** *[Ej: Categoría Digital / Promoción Votación / etc.]*
> - **Estilo visual:** *[Ej: Editorial moderno / Neobrutalista / Dibujo técnico / etc.]*
> - **Requisitos fijos:**
>   1. Muéstrame primero una **vista previa interactiva** en `16:9` y `9:16` antes de crear/renderizar el video.
>   2. **Cero textos o contadores en las esquinas.**
>   3. Incluye el **logo oficial del grupo** (`assets/logo/LOGO_SANTA.png`) y la **página oficial** (`concurso-insignia-ggssih.netlify.app`).
>   4. Agrega **voz en off** en español (`edge-tts`) con escenas dimensionadas a la duración exacta de cada locución para que no se corte, más música de fondo suave (`aberrantrealities-since-a-sensei-557253.mp3` u otra indicada) sin tapar la voz.
>   5. Entrega finalmente ambos formatos (`16:9` y `9:16` a `30 fps`). No revises todo el proyecto innecesariamente.

