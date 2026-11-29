# Contexto del Proyecto: Video Cómic-Meme ENDIRA (`EndiraMasterVideo`)

**Fecha:** 22-11-2026  
**Composiciones Remotion (`src/Root.tsx`):** `EndiraMasterVideo` (`9:16`, `1080×1920`) y `EndiraMasterVideo16x9` (`16:9`, `1920×1080`) a `60fps` (`ENDIRA_CORE_TOTAL_FRAMES = 919`, `15.32s`; `ENDIRA_OUTRO_FRAMES = 165` guardado por separado en `EndiraScene07-OutroGuardada`).

---

## 1. Voces eufóricas con Gemini API (`gemini-3.8-flash-tts` / `flash-lite-tts`)
- **Script:** `scripts/generate-endira-audio.py`
- **SDK:** `google-genai` (`3.6.1`) con `api_version="v1beta"`, timeout `30s`, `attempts=1`, caché local de tomas en `%TEMP%/endira-gemini-tts-cache-v2` y fallback automático entre `gemini-3.8-flash-tts` y `gemini-3.8-flash-lite-tts` ante límites diarios gratuitos (`10 RPD` por modelo/proyecto).
- **Voces personalizadas (Voice Design):**
  - `Endira Hype Leader CL` (líder escoba)
  - `Endira Hype Salto CL`, `Endira Hype Brazos CL`, `Endira Hype Intenso CL`, `Endira Hype Pelo CL` (coro de 4 scouts sincronizado con `align_chorus_takes` vía `ffmpeg atempo`).
- **Archivos generados (`public/audio/endira/`):**
  - `voice-s1-quienes.mp3` (`1.65s` / `99f`) — *"¡¿QUIÉNES SOMOS?!"*
  - `voice-s2-scouts.mp3` (`1.83s` / `110f`) — *"¡LOS ESCAUTS!"*
  - `voice-s3-grupo.mp3` (`1.44s` / `87f`) — *"¡¿DE QUÉ GRUPO?!"*
  - `voice-s4-santaisabel.mp3` (`1.99s` / `120f`) — *"¡DEL SANTA ISABEL!"*
  - `voice-s5-donde.mp3` (`1.41s` / `85f`) — *"¡¿Y DÓNDE VAMOS?!"*
  - `voice-s6-endira.mp3` (`3.19s` / `192f`) — *"¡AL ENDIRA!"* + vítores `<cheer>`
- **Sincronización:** `src/endira/config/endiraVoiceTiming.ts` actualizado automáticamente por `ffprobe`.
- **Mezcla (`src/endira/components/EndiraAudioDesign.tsx`):** *ducking* dinámico de `audio/music-bus-stomp.mp3` bajo las voces y subida entre frases y en `s6`.

---

## 2. Skills instaladas
Se instalaron las **15 skills** de `DojoCodingLabs/remotion-superpowers` en `C:\Users\user\.gemini\config\skills\`:
`add-captions`, `add-music`, `add-transitions`, `add-voiceover`, `analyze-footage`, `create-short`, `create-video`, `find-footage`, `generate-clip`, `generate-image`, `remotion-production`, `review-video`, `setup`, `setup-guide`, `transcribe`.

---

## 3. Armonización visual y diseño de escenas (`src/endira/`)
- **Movimiento festivo (`AnimatedBroomLeader.tsx`, `AnimatedSquad.tsx`, `ComicSpeechCloud.tsx`, `YellowComicExplosion.tsx`):**
  - Se reemplazaron las oscilaciones rápidas de `18–41 Hz` por rebotes y balanceos alegres de `1.4–2.5` ciclos/s con *squash-and-stretch*, envolvente suave `shoutEnv` y golpe breve de impacto en `CameraRig` (`12–16f` en `Scene01`–`Scene06`).
- **Nubes de cómic (`ComicSpeechCloud.tsx` + `Scene01`–`Scene05`):**
  - `preserveAspectRatio="none"` + `vectorEffect="non-scaling-stroke"` y área útil calibrada (`puffy`: `top 10%`, `bottom 29%`; `spiky`: `top 19%`, `bottom 27%`).
  - `Scene02` dividida en dos líneas (`¡LOS` / `SCOUTS!`) y `Scene02`/`Scene06` ajustadas en `16:9` (`isLandscape`) para no tapar a los personajes.
- **Escena 4 (`Scene04_SantaIsabel.tsx`):**
  - Sello circular del escudo Santa Isabel saliendo desde el centro (`268px` en `9:16`, `196px` en `16:9`) con rebote y baile festivo sincronizado.
- **Escena 6 (`Scene06_AlEndira.tsx`):**
  - Asset `public/assets/endira/logo-endira.png` (`1012×1015` RGBA sin fondo) registrado en `endiraConfig.ts` (`ENDIRA_ASSETS.logoEndira`).
  - Integrado sin borde amarillo bajo **Patrón Z**: en `9:16` centrado (`435px`, `top: 635`, `zIndex: 18` detrás del escuadrón `zIndex: 22`); en `16:9` nube en ancla superior-izquierda (`top: 38`, `left: 105`), logo en ancla derecha segura (`top: 155`, `left: 1320`, `390px`) y escuadrón en el eje diagonal central.
  - Franja inferior `★ SANTA ISABEL DE HUNGRÍA ★` elevada a zona segura (`bottom: 78` en `9:16`, `bottom: 26` en `16:9`).

---

## 4. Estado de verificación
- **`npx tsc --noEmit`:** 0 errores en `src/endira/` y `src/Root.tsx` (persisten únicamente 5 avisos preexistentes en `src/components/SwissHudOverlay.tsx`).
- **Remotion Studio:** `npm run studio` → `http://localhost:3000`.
