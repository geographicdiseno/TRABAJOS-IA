# Contexto Completo y Registro de Handoff — Video Oficial ENDIRA 2026 (GGSSIH)

**Última actualización:** 24-11-2026  
**Workspace:** `c:\Users\user\Desktop\VIDEOS INSIGNIA Y CAMVER`  
**Composiciones Maestras (`src/Root.tsx`):** `EndiraMasterVideo` (`9:16`, `1080×1920`) y `EndiraMasterVideo16x9` (`16:9`, `1920×1080`) a **`60 fps`**  
**Duración Total Final:** **`2471 frames` (`41.18 s` de composición / `41.24 s` contenedor MP4)**

Este documento consolida la historia completa de diseño, decisiones creativas del usuario, arquitectura de código, síntesis de voces, diseño sonoro foley, cartografía vectorial y parámetros de renderizado del video **ENDIRA 2026** desde su creación inicial hasta la exportación final en máxima calidad, listo como base para cualquier ajuste futuro.

---

## 1. Resumen Ejecutivo y Estructura en 3 Tramos

El video **ENDIRA 2026** del **Grupo Guías y Scout Santa Isabel de Hungría** (Distrito Pila del Ganso) está construido 100% en código determinista sobre **Remotion (`4.0.276`)** en formato dual responsivo (`9:16` y `16:9` @ `60 fps`), encadenando tres bloques narrativos sobre una pista continua 100% instrumental de *"Take on Me"* (a-ha, `168.66 BPM`):

| Tramo | Escenas | Rango de Frames (`60 fps`) | Duración | Resumen Narrativo |
| --- | --- | --- | --- | --- |
| **Parte 1 — Grito Cómic-Meme** | `Scene01` a `Scene06` | `0 – 961` (`961f`) | `16.02 s` | Grito scout *call-and-response* entre el líder con escoba y el pelotón de 4 scouts sobre papel cómic blanco limpio, culminando en *"¡AL ENDIRA!"* y transición circular tipo iris. |
| **Parte 2 — Mapa y Ruta en Vivo** | `Scene07_MapaRuta` | `961 – 1805` (`844f`) | `14.07 s` | Plano secuencia sin cortes en **MapLibre GL JS + Turf** (estética *Google Maps Limpio*) desde Plaza El Cristo (`Las Catalpas 99`) hasta **Parque Dany Lorca / Parque Mailef** (`3.0 km`), con los 5 personajes corriendo al beat con estela de polvo cómic, locución del líder y tarjetas informativas de transporte y horario (`09:30 hrs`). |
| **Parte 3 — Outro Institucional + Recordatorio** | `Scene07_Outro` | `1805 – 2471` (`666f`) | `11.10 s` | Cierre con banner `¡NOS VEMOS EN EL ENDIRA!`, **Logo Santa** que gira lentamente hacia la derecha mientras se desplaza a la izquierda para revelar a su lado la **Insignia ENDIRA** (ambos visibles a la vez), créditos con **`Distrito Pila del Ganso.`** bajo la línea y derechos abajo, `2.5 s` de lectura limpia e irrupción eufórica del líder con escoba desde la esquina gritando: *"¡Que no se te olvide que es este sábado 28 de noviembre!"*. |

---

## 2. Directrices y Preferencias Confirmadas del Usuario

1. **Flujo de aprobación previa obligatoria:**
   - Presentar siempre la propuesta antes de generar activos o modificar escenas, previsualizar primero en **Remotion Studio** (`http://localhost:3000`) y **no renderizar ningún `.mp4` hasta recibir aprobación explícita**.
2. **Identidad visual cómic sobre blanco puro (diferenciada del video del Bus):**
   - Fondo 100% limpio `#FFFFFF` con textura imperceptible de papel (`0.018` multiply), marco negro grueso (`11–13 px`) con sombra sólida desplazada, **cero tramas de puntos halftone** y colores institucionales (`#FFD600` amarillo heroico, `#A81414` burdeos pañoleta, `#C41616` rojo vivo, `#EBC39E` arena, `#EB007E` magenta meme).
3. **Diseño responsivo dual (`9:16` y `16:9`) bajo Patrón Z:**
   - Cada escena adapta posiciones, escalas y anclas según `isLandscape = width > height`, evitando colisiones entre nubes de texto, insignias, personajes y zonas seguras de Reels/TikTok.
4. **Dúo de emblemas en el Outro:**
   - El **Logo Santa** entra primero centrado, gira lentamente en sentido horario (`0° → +360°`, quedando nuevamente derecho) mientras se desplaza hacia la izquierda, y aparece a su derecha la **Insignia ENDIRA** con física elástica, halo amarillo idéntico, destello diagonal y estrellas cómic para que **ambos logos queden visibles simultáneamente**.
5. **Jerarquía de textos en el Outro:**
   - `Grupo Guías y Scout` → `Santa Isabel de Hungría` → línea amarilla con borde negro → **`Distrito Pila del Ganso.`** inmediatamente debajo de la línea → **`Todos los derechos reservados`** desplazado al borde inferior en zona segura ante el zoom de cámara.
6. **Esquina de irrupción del líder en el Outro según formato:**
   - **`9:16` Vertical:** esquina inferior **izquierda** (orientación original de `escoba-solo.png`, respetando botonera derecha de Reels/TikTok).
   - **`16:9` Horizontal:** esquina inferior **derecha** (con `mirrorX: true` para que el personaje mire y barra con la escoba hacia el interior del cuadro, mientras el bloque institucional se reencuadra suavemente hacia la izquierda).

---

## 3. Cronología Completa Paso a Paso (De Inicio a Fin)

### Paso 1 — Extracción Quirúrgica de Personajes y Activos (`scripts/extract-endira-assets.py`)
- A partir de la ilustración fuente `public/assets/endira/personajes-endira-scout.jpg`, se desarrolló un pipeline en Python (`Pillow` + `numpy` + máscaras BFS + eliminación de línea de piso y residuos amarillos) que extrajo en PNG RGBA transparente:
  - `escoba-solo.png`: líder magenta con pañoleta y escoba en mano, separado limpiamente de su explosión trasera.
  - `explosion-original.png`: explosión amarilla cómic original aislada.
  - `otros-4-squad.png` (`620×425`) y sus **4 personajes individuales** separados por componentes conectados y corte de costura mínima: `char-salto.png`, `char-brazos.png`, `char-intenso.png` y `char-pelo.png`, registrando sus coordenadas relativas exactas en `SQUAD_MEMBERS` (`src/endira/config/endiraConfig.ts`).
- Se integraron además el escudo oficial `public/assets/logo-scout.png` y la insignia oficial `public/assets/endira/logo-endira.png` (`1012×1015` RGBA sin fondo).

### Paso 2 — Diseño de Voces Eufóricas con Gemini 3.8 TTS (`scripts/generate-endira-audio.py`)
- Se crearon y almacenaron en **Gemini Voice Design** (`gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts`, `es-419`, con caché local en `%TEMP%/endira-gemini-tts-cache-v2` y fallback automático entre modelos) 5 perfiles vocales de alta euforia:
  - **Líder con escoba:** `Endira Hype Leader CL` (`voice_7y6wk80z72cr`).
  - **Coro de 4 scouts:** `Endira Hype Salto CL` (`voice_mi8fzobk88wq`), `Endira Hype Brazos CL` (`voice_hooy9ngygweh`), `Endira Hype Intenso CL` (`voice_pjzps4foj73i`), `Endira Hype Pelo CL` (`voice_qx66fpwdcj5o`).
- Para los gritos grupales (`s2`, `s4`, `s6`), `align_chorus_takes` sincroniza la duración de las 4 tomas con `ffmpeg atempo` (`0.82x–1.32x`) y las mezcla en estéreo con micro-retardos humanos (`0–30 ms`) y paneo abierto (`-0.58` a `+0.58`), sumando vítores `<cheer>` en `s6`.
- Todas las tomas pasan por `master_euphoric_shout` (filtro pasa-altos a `115 Hz`, realce de presencia vocal en `2.4 kHz` y `4.5 kHz`, reflexiones tempranas de patio/campamento y limitador suave a `-14.8 dBFS` RMS).

### Paso 3 — Construcción y Armonización de Parte 1 (`Scene01` – `Scene06`)
- Componentes base creados en `src/endira/components/`:
  - `ComicFrame.tsx`: viñeta editorial blanca con borde negro, líneas cinéticas radiales sutiles, piso opcional y `disableEntrySlam` para empalmes continuos.
  - `AnimatedBroomLeader.tsx` y `AnimatedSquad.tsx`: entradas `spring`, *squash-and-stretch* al aterrizar y rebote festivo orgánico (`~2.5 Hz`, reemplazando vibraciones rápidas iniciales) modulado por `shoutEnv`.
  - `ComicSpeechCloud.tsx`: globos vectoriales `puffy` y `spiky` con `preserveAspectRatio="none"`, `vectorEffect="non-scaling-stroke"`, sombra sólida desplazada y área útil calibrada para tipografía `Bangers`.
  - `YellowComicExplosion.tsx`: explosiones cómic escalables detrás del líder y del pelotón.
- Escenas armadas:
  1. `Scene01_QuienesSomos.tsx` (`0–133f`): líder con escoba — *"¡¿QUIÉNES SOMOS?!"*.
  2. `Scene02_LosScouts.tsx` (`133–277f`): entrada escalonada de los 4 scouts — *"¡LOS SCOUTS!"*.
  3. `Scene03_DeQueGrupo.tsx` (`277–396f`): zoom `1.15x` al líder — *"...¿DE QUÉ GRUPO?"*.
  4. `Scene04_SantaIsabel.tsx` (`396–552f`): pelotón + sello circular amarillo del escudo Santa Isabel — *"...¡DEL SANTA ISABEL!"*.
  5. `Scene05_DondeVamos.tsx` (`552–667f`): *extreme close-up* `1.32x` del líder + nube de picos — *"Y DÓNDE VAMOS!!!"*.
  6. `Scene06_AlEndira.tsx` (`667–961f`): clímax con explosión gigante, estrellas cómic animadas, `logo-endira.png` integrado bajo **Patrón Z**, franja `★ SANTA ISABEL DE HUNGRÍA ★` y nube monumental *"¡AL ENDIRA!"*.

### Paso 4 — Ingeniería Musical Continua de *"Take on Me"* (`scripts/prepare-endira-takeonme.py`)
- A partir de `public/audio/endira/Take On Me.mp3`, se midieron por detección de transientes de bombo los compases exactos a **`168.66 BPM`** (`1 compás = 1.4230 s`, `ENDIRA_BEAT_FRAMES = 21.345` frames @ `60 fps`).
- Se ensambló con *crossfades* de potencia constante (`36 ms`, cero clics y cero voces cantadas del tema original) la pista maestra `public/audio/endira/take-on-me-endira.mp3` (`42.48 s`):
  1. `[0.000 s – 15.634 s]`: Tambores pickup + riff clásico (`18.792 s → 34.426 s`, Compases 0..11) para cubrir Parte 1 (`s1..s6`).
  2. `[15.598 s – 26.982 s]`: Puente instrumental viajero de sintetizadores (`122.761 s → 134.145 s`, 8 compases) clavado en Beat 1 al abrir el mapa de Parte 2.
  3. `[26.946 s – 42.475 s]`: Reprise instrumental del synth principal (`139.867 s → 155.345 s`) que sostiene el cierre del mapa y la totalidad del Outro final.
- Procesamiento Mid/Side (limpieza grave lateral `< 130 Hz`, cuerpo en `72 Hz`, bolsillo vocal `-2.2 dB @ 2.2 kHz` para dejar espacio a los gritos, brillo aireado `8 kHz` y techo `-0.8 dBFS` / `-10.8 dBFS` RMS).

### Paso 5 — Transición Iris Unificada (`src/endira/components/EndiraIrisOverlay.tsx`)
- Para empalmar `Scene06_AlEndira` con `Scene07_MapaRuta` sin corte brusco:
  - En `Scene06` (`f256 → f274`), una máscara circular amarilla con borde de tinta negra se cierra al centro tras finalizar los vítores.
  - Desde `Scene06 f274..293` hacia `Scene07 f0..26` (`46 frames` continuos con curva única `computeUnifiedIrisOpenRadius`), la insignia `logo-endira.png` nace desde el centro y se expande disolviéndose suavemente para revelar el mapa en primer plano.

### Paso 6 — Parte 2: Plano Secuencia Cartográfico y Pelotón Corredor (`Scene07_MapaRuta.tsx`)
- **Motor cartográfico (`src/endira/config/endiraMapData.ts`):**
  - **MapLibre GL JS** (`https://tiles.openfreemap.org/styles/bright` + worker local `public/vendor/maplibre-gl-worker.mjs`) transformado con `applyGoogleMapsCleanStyle` a estética **Google Maps Limpio** (sin POIs comerciales ruidosos, sin hillshade raster, parques resaltados en verde `#B6E6BA` y edificios limpios `#E2E5E9`).
  - Coordenadas reales OpenStreetMap en Estación Central, Santiago:
    - **Origen:** Plaza El Cristo / *Grupo Guías y Scout Santa Isabel de Hungría* (`Las Catalpas 99` esq. `Las Violetas`).
    - **Ruta exacta (`ROUTE_COORDINATES`):** **`2.99 km` (`~3.0 km`, `7 min`)** nodo a nodo por *Las Violetas → Av. Aeropuerto → Av. Gladys Marín / Alameda → Los Alerces → Los Jazmines → Av. Las Rejas Sur → Mailef*, animada progresivamente con `turf.lineSliceAlong` en índigo `#2B28E8`.
    - **Destino:** *Parque Dany Lorca (Parque Mailef)* (`Cahuelmó 1398 / Mailef`).
  - Cámara continua en 3 fases sin cortes: Close-up Origen (`z ~17.6`) → Zoom-Out panorámico de la ruta completa (`z ~14.3–15.0`) → Zoom-In al Parque Dany Lorca (`z ~17.7`), sincronizada frame a frame mediante `delayRender` / `continueRender` en el evento `idle`.
- **Pelotón animado (`src/endira/components/MapRunnersSquad.tsx`):**
  - Los 5 personajes (`pelo`, `intenso`, `brazos`, `salto` y el líder `escoba` a la cabeza) entran corriendo por Las Violetas, frenan con derrape y rayas cinéticas en Las Catalpas 99, recorren toda la punta activa de la ruta al ritmo exacto de `168.66 BPM` emitiendo bocanadas deterministas de polvo cómic (`ComicDustPuff`), derrapan al llegar a Mailef y celebran saltando.
- **Tarjetas HUD Patrón Z y Locución (`scripts/generate-endira-parte2-audio.py`):**
  - Locuciones con la misma voz `Endira Hype Leader CL`:
    - `voice-s7a-salida.mp3` (`2.821 s` / `170f`, `from: 26`): *"¡Partimos desde nuestro Grupo Santa Isabel!"*.
    - `voice-s7b-destino.mp3` (`4.389 s` / `264f`, `from: 420`): *"¡Directo al Parque Dany Lorca, nuestro querido Parque Mailef!"*.
  - Durante la panorámica aparecen las tarjetas de telemetría (`7 min · 3.0 km`) e indicaciones prácticas (*Caminar hasta Las Rejas* + *Tomar micro en Las Rejas · Recorrido **107** y **102***).
  - En el destino entran escalonadas 3 tarjetas protagonistas: **Parque Dany Lorca (Parque Mailef · Cahuelmó 1398)**, **Horario de llegada: `09:30 hrs`** y **Llegada directa opcional (*previo aviso a tu equipo de unidad*)**.

### Paso 7 — Parte 3: Outro Oficial Completo (`Scene07_Outro.tsx` + `scripts/generate-endira-outro-audio.py`)
- **Generación de audio del Outro:**
  - `public/audio/endira/voice-outro-fecha.mp3` (`3.971 s` / `239f` @ `60 fps`): sintetizado con la voz exacta **`Endira Hype Leader CL`** (`voice_7y6wk80z72cr`) gritando con euforia de estadio igual al inicio: *"¡Que no se te olvide que es este sábado veintiocho de noviembre!"*.
  - `public/audio/endira/take-on-me-outro.mp3` (`12.382 s` / `742f`): recorte exacto en `numpy` desde `30.0833 s` (`f1805`) de `take-on-me-endira.mp3` con micro-fade de `8 ms` para previsualización standalone sin alterar las pistas previas.
  - Set foley dedicado en `public/audio/endira/sfx-outro/` generado con `earshot`: `spin_glide.wav` (`whoosh/sweep`), `endira_lockup.wav` (`logo/bag`), `endira_sparkle.wav` (`shine/blade`) y `corner_pop.wav` (`whoosh/fast`).
- **Coreografía visual de `Scene07_Outro.tsx` (`666 frames` = `11.10 s`):**
  1. **Apertura (`f0 – f92`):** Pulso amarillo de empalme, banner cómic `¡NOS VEMOS EN EL ENDIRA!`, caída elástica del **Logo Santa** en el centro (en `9:16` todo el bloque parte centrado verticalmente `+340 px` para equilibrio monumental) y aparición del bloque institucional:
     - `Grupo Guías y Scout`
     - `Santa Isabel de Hungría`
     - Línea separadora amarilla con borde negro
     - **`Distrito Pila del Ganso.`** (justo debajo de la línea)
     - **`Todos los derechos reservados`** (al pie del cuadro en margen seguro: `bottom: 48` en `9:16`, `bottom: 32` en `16:9`).
  2. **Giro y emparejamiento de logos (`f92 – f196`):** El Logo Santa gira lentamente hacia la derecha (`0° → +360°`, `Easing.bezier(0.77, 0, 0.175, 1)`) mientras se desplaza a la izquierda (`-slotHalfDist`), y en `f136` irrumpe a la derecha la **Insignia ENDIRA** dentro de un medallón circular amarillo idéntico, con rebote `spring`, destello especular diagonal (`f162–f190`) y 3 estrellas cómic, quedando **ambos emblemas visibles a la vez**.
  3. **Pausa de lectura (`f196 – f346`, `2.50 s`):** Respiro limpio con flotación orgánica suave en contrafase (`±3 px`).
  4. **Irrupción final del líder (`f346 – f666`):**
     - El bloque institucional se reencuadra suavemente (`translateY: +340 → 0` en `9:16`; `translateX: 0 → -255` en `16:9`) para despejar la esquina sin ocultar ningún crédito ni logo.
     - Entra `AnimatedBroomLeader` con explosión amarilla trasera y sacudida breve de `CameraRig` desde la **esquina inferior izquierda en `9:16`** y **esquina inferior derecha en `16:9`** (`mirrorX: true`).
     - Brota una nube de picos (`ComicSpeechCloud` `variant="spiky"`, `yellowOuterHalo`, puntas direccionales `left-down` / `right-down`) con el texto **`¡QUE NO SE TE OLVIDE / QUE ES ESTE SÁBADO / 28 DE NOVIEMBRE!`** sincronizado con `voice-outro-fecha.mp3` (`f356–f595`), cerrando con *fade-out* musical limpio en `f618–f662`.

### Paso 8 — Renderizado en Máxima Calidad y Verificación Técnica
- Validado el video completo en Remotion Studio, se activó `includeOutro: true` en `ENDIRA_FLAGS` y se exportaron ambos formatos maestros con frames intermedios `PNG` sin pérdidas, `H.264 High CRF 14`, `x264-preset slow`, `yuv420p`, `AAC 320 kbps` y `--gl=angle --concurrency=1` para máxima nitidez y estabilidad WebGL en MapLibre:
  - **`out/endira-2026-completo-9x16.mp4`** — **`73.2 MB`** (`1080×1920`, `60 fps`, `2471f`, `41.24 s`, video `13.88 Mbps`, audio `AAC 48 kHz` estéreo `317 kbps`).
  - **`out/endira-2026-completo-16x9.mp4`** — **`74.3 MB`** (`1920×1080`, `60 fps`, `2471f`, `41.24 s`, video `14.10 Mbps`, audio `AAC 48 kHz` estéreo `317 kbps`).

---

## 4. Mapa Exacto de Tiempos y Locuciones (`endiraVoiceTiming.ts`)

| Escena / Cue | Inicio Global (`f`) | Duración Escena (`f`) | Inicio Voz Local (`f`) | Duración Voz (`f` / `s`) | Archivo de Voz (`public/audio/endira/`) | Texto Locutado |
| --- | --- | --- | --- | --- | --- | --- |
| `s1` (`Scene01_QuienesSomos`) | `0` | `133` | `+10` | `99f` (`1.65 s`) | `voice-s1-quienes.mp3` | *"¡¿QUIÉNES SOMOS?!"* |
| `s2` (`Scene02_LosScouts`) | `133` | `144` | `+10` | `110f` (`1.83 s`) | `voice-s2-scouts.mp3` | *"¡LOS ESCAUTS!"* |
| `s3` (`Scene03_DeQueGrupo`) | `277` | `119` | `+10` | `87f` (`1.44 s`) | `voice-s3-grupo.mp3` | *"¡¿DE QUÉ GRUPO?!"* |
| `s4` (`Scene04_SantaIsabel`) | `396` | `156` | `+10` | `120f` (`1.99 s`) | `voice-s4-santaisabel.mp3` | *"¡DEL SANTA ISABEL!"* |
| `s5` (`Scene05_DondeVamos`) | `552` | `115` | `+10` | `85f` (`1.41 s`) | `voice-s5-donde.mp3` | *"¡¿Y DÓNDE VAMOS?!"* |
| `s6` (`Scene06_AlEndira`) | `667` | `294` | `+12` | `234f` (`3.90 s`) | `voice-s6-endira.mp3` | *"¡AL ENDIRA!"* + vítores |
| `s7a` (`Scene07_MapaRuta` salida) | `961` | `844` | `+26` | `170f` (`2.82 s`) | `voice-s7a-salida.mp3` | *"¡Partimos desde nuestro Grupo Santa Isabel!"* |
| `s7b` (`Scene07_MapaRuta` destino) | `961` | *(misma)* | `+420` | `264f` (`4.39 s`) | `voice-s7b-destino.mp3` | *"¡Directo al Parque Dany Lorca, nuestro querido Parque Mailef!"* |
| `outro` (`Scene07_Outro`) | `1805` | `666` | `+356` | `239f` (`3.97 s`) | `voice-outro-fecha.mp3` | *"¡Que no se te olvide que es este sábado veintiocho de noviembre!"* |

- **Ducking musical (`src/endira/components/EndiraAudioDesign.tsx`):** La música baja suavemente a `0.56` en `s1..s5`, a `0.48` durante el grito principal de `s6`, a `0.52` en las dos locuciones del mapa (`s7a` / `s7b`) y a `0.48` durante el grito recordatorio del Outro, recuperando su nivel en cada ventana instrumental intermedia.
- **Catálogo SFX (`src/endira/config/endiraSfx.ts`):** Todos los efectos WAV a `48 kHz` están alineados al frame visual exacto restando su `peakFrames` (`placePeakAt`), repartidos en tres carpetas:
  - `public/audio/endira/sfx/`: `panel_turn_1..3`, `broom_sweep_1..3`, `broom_whip_1..2`, `squad_pop_1..4`, `cloud_pop_1..4`, `spiky_pop_1..2`, `boom_opener`, `boom_light_1..3`, `boom_heavy_1..2`, `badge_stamp_1..2`, `pre_riser`, `climax_drop`, `star_shine_1..2`, `outro_logo`.
  - `public/audio/endira/sfx-run/`: `step_1..4`, `skid_brake`, `sprint_burst`, `dest_skid`.
  - `public/audio/endira/sfx-outro/`: `spin_glide`, `endira_lockup`, `endira_sparkle`, `corner_pop`.

---

## 5. Índice Completo de Archivos del Proyecto ENDIRA

### Código Fuente (`src/endira/` y `src/Root.tsx`)
- `src/endira/EndiraMasterVideo.tsx` — Ensamblador maestro `9:16` / `16:9` con grano sutil de papel cómic.
- `src/endira/config/endiraConfig.ts` — Dimensiones, paleta `ENDIRA_COLORS`, rutas `ENDIRA_ASSETS`, `SQUAD_MEMBERS` y `ENDIRA_FLAGS` (`includeOutro: true`).
- `src/endira/config/endiraVoiceTiming.ts` — Constantes globales de frames (`ENDIRA_TOTAL_FRAMES = 2471`), `ENDIRA_SCENE_TIMING` y `ENDIRA_OUTRO_TIMING`.
- `src/endira/config/endiraMapData.ts` — Polígonos OSM, polilínea `ROUTE_COORDINATES` (`2.99 km`), helpers Turf, `MAPA_RUTA_BEATS` y estilizado `applyGoogleMapsCleanStyle`.
- `src/endira/config/endiraSfx.ts` — Catálogo `ENDIRA_EARSHOT_SFX`, `buildMapRutaSfxCues` y `buildOutroSfxCues`.
- `src/endira/components/EndiraAudioDesign.tsx` — Mezcla maestra continua de música, voces y SFX con ducking dinámico.
- `src/endira/components/ComicFrame.tsx` — Marco editorial blanco con líneas cinéticas y suelo opcional.
- `src/endira/components/ComicSpeechCloud.tsx` — Nubes `puffy` y `spiky` con colas direccionales (`center-down`, `left-down`, `right-down`).
- `src/endira/components/AnimatedBroomLeader.tsx` — Animación del líder con soporte de esquina (`enterFromX`, `enterFromY`, `mirrorX`).
- `src/endira/components/AnimatedSquad.tsx` — Animación individualizada del pelotón de 4 scouts.
- `src/endira/components/YellowComicExplosion.tsx` — Explosiones cómic amarillas reactivas al grito.
- `src/endira/components/EndiraIrisOverlay.tsx` — Cortina circular continua entre `Scene06` y `Scene07_MapaRuta`.
- `src/endira/components/MapRunnersSquad.tsx` — Pelotón de 5 corredores sincronizado al beat sobre el mapa + polvo cómic.
- `src/endira/scenes/`:
  - `Scene01_QuienesSomos.tsx`
  - `Scene02_LosScouts.tsx`
  - `Scene03_DeQueGrupo.tsx`
  - `Scene04_SantaIsabel.tsx`
  - `Scene05_DondeVamos.tsx`
  - `Scene06_AlEndira.tsx`
  - `Scene07_MapaRuta.tsx` (soporta `standaloneAudio` para `EndiraMapaRuta`)
  - `Scene07_Outro.tsx` (soporta `standaloneAudio` para `EndiraScene07-OutroGuardada`)
- `src/Root.tsx` — Carpetas `EndiraScout-9x16` y `EndiraScout-16x9` con los masters completos y cada escena aislada para edición quirúrgica en Studio.

### Scripts de Producción (`scripts/`)
- `scripts/extract-endira-assets.py` — Extracción RGBA de sprites desde la ilustración base.
- `scripts/prepare-endira-takeonme.py` — Arreglo rítmico y masterización Mid/Side de *Take on Me* (`take-on-me-endira.mp3` y `take-on-me-ruta.mp3`).
- `scripts/generate-endira-audio.py` — Síntesis Gemini 3.8 TTS + mezcla coral + masterización de `s1..s6` (contiene las funciones base reutilizadas por Parte 2 y Outro).
- `scripts/generate-endira-parte2-audio.py` — Síntesis de `voice-s7a-salida.mp3` y `voice-s7b-destino.mp3`.
- `scripts/generate-endira-outro-audio.py` — Síntesis de `voice-outro-fecha.mp3` + recorte continuo `take-on-me-outro.mp3`.

### Entregables Finales (`out/`)
- `out/endira-2026-completo-9x16.mp4` (`73.2 MB`)
- `out/endira-2026-completo-16x9.mp4` (`74.3 MB`)

---

## 6. Guía Rápida para Cambios Futuros («Desde las Bases») y Gotchas Técnicos

1. **Cambiar fecha, horario o textos informativos:**
   - **Horario o llegada directa en el mapa:** editar los textos de las tarjetas finales en `src/endira/scenes/Scene07_MapaRuta.tsx`.
   - **Texto o fecha del recordatorio final en el Outro:** editar las 3 líneas de `ComicSpeechCloud` en `src/endira/scenes/Scene07_Outro.tsx` y, si cambia la locución hablada, actualizar `text` en `scripts/generate-endira-outro-audio.py`, ejecutar `python scripts/generate-endira-outro-audio.py --no-cache` (requiere `GEMINI_API_KEY`) y actualizar `audioFrames` en `ENDIRA_OUTRO_TIMING` (`src/endira/config/endiraVoiceTiming.ts`).
   - **Ojo al regenerar voces de Parte 1:** no ejecutar `scripts/generate-endira-audio.py` sin revisar `endiraVoiceTiming.ts`, ya que ese script original reescribía únicamente la tabla de `s1..s6`; para locuciones nuevas usar scripts modulares como `generate-endira-parte2-audio.py` o `generate-endira-outro-audio.py` que importan sus utilidades sin sobrescribir `endiraVoiceTiming.ts`.
2. **Duración máxima de música disponible en el Outro:**
   - `take-on-me-endira.mp3` dispone de **`742 frames` (`12.38 s`)** desde `f1805` hasta el final de la pista (`42.48 s`). Actualmente el Outro usa `666 frames` (`11.10 s`), dejando `~76 frames` (`1.26 s`) de margen limpio adicional sin necesidad de re-editar la canción. Si algún cambio futuro supera `720f` de Outro, extender `REPRISE_END_S` o encadenar compases en `scripts/prepare-endira-takeonme.py`.
3. **FFmpeg incluido en Remotion (`node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe`):**
   - Esta compilación mínima **no incluye el filtro `afade`**; cualquier fade de audio en scripts Python debe aplicarse directamente sobre arreglos `numpy` en PCM WAV antes de codificar a MP3.
4. **PowerShell en Windows:**
   - En Windows PowerShell `5.1`, encadenar comandos con `;` (no `&&`).
5. **TypeScript (`npx tsc --noEmit`):**
   - Todo `src/endira/` y `src/Root.tsx` compilan con **`0` errores** (existen únicamente 5 avisos preexistentes de imports no usados en `src/components/SwissHudOverlay.tsx`, ajenos a ENDIRA).
6. **Comandos oficiales de previsualización y renderizado en máxima calidad:**
   - **Abrir Remotion Studio:**
     ```powershell
     npx remotion studio
     ```
   - **Renderizar 9:16 y 16:9 en máxima calidad (con WebGL ANGLE estable para MapLibre):**
     ```powershell
     npx remotion render src/index.ts EndiraMasterVideo out/endira-2026-completo-9x16.mp4 --codec=h264 --crf=14 --x264-preset=slow --pixel-format=yuv420p --image-format=png --audio-codec=aac --audio-bitrate=320k --gl=angle --concurrency=1 --timeout=60000 --overwrite

     npx remotion render src/index.ts EndiraMasterVideo16x9 out/endira-2026-completo-16x9.mp4 --codec=h264 --crf=14 --x264-preset=slow --pixel-format=yuv420p --image-format=png --audio-codec=aac --audio-bitrate=320k --gl=angle --concurrency=1 --timeout=60000 --overwrite
     ```
