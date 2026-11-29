# Contexto y Resumen de Handoff — Generación de Videos CAMVER 2027 (GGSSIH): Categoría IA (SantaBot)

Este documento sintetiza las decisiones de diseño, especificaciones técnicas, arquitectura de código, manejo de voz/audio y entregables del video de la tercera categoría oficial **"INTELIGENCIA ARTIFICIAL"** para el concurso oficial de diseño de insignia **CAMVER 2027** del grupo **GGSSIH**.

---

## 1. Identificación y Alcance
- **Workspace:** `c:\Users\user\Desktop\VIDEOS INSIGNIA Y CAMVER`
- **Composición principal:** `src/CategoriaIAVideo.tsx`
- **Formatos duales registrados en `src/Root.tsx`:**
  - `CategoriaIA16x9` (`1920x1080` @ 30 fps, `1670 frames` = `55.67s`).
  - `CategoriaIA9x16` (`1080x1920` @ 30 fps, `1670 frames` = `55.67s`).

---

## 2. Concepto Visual y Dirección de Arte ("SantaBot · Interfaz Generativa IA")
1. **Personaje Agente Digital (`SantaBot`):**
   - Robot inspirado en la estética cálida de Claude (cuerpo geométrico-redondeado en Terracota `#D97757`, chispa estelar de IA en la frente, antena luminosa animada, sensores laterales en Azul Acero `#6A9BCC`, visor expresivo con parpadeo y boca sincronizada con el habla).
   - **Aparición dinámica desde las esquinas (`top-left`, `top-right`, `bottom-left`, `bottom-right`):** `SantaBot` se asoma y cambia de esquina en cada escena desplegando una **nube de diálogo estilo cómic** (`#FAF9F5` con borde `#141413`, burbujas conectoras y sombra sólida) desde donde entrega las instrucciones.
2. **Paleta de Colores Moderna y No Genérica (`brand-guidelines` + `Sunset Boulevard`):**
   - Base cálida de alto contraste: Obsidiana `#141413`, Panel Carbón `#1D1C1A` y Marfil `#FAF9F5`.
   - Acentos editoriales multicapa: Terracota `#D97757`, Arena Solar `#E9C46A`, Azul Acero `#6A9BCC`, Verde Salvia `#788C5D` y Turquesa `#2A9D8F`.
3. **Tipografías Delgadas y Modernas (`@remotion/google-fonts` con carga lazy segura):**
   - `Space Grotesk` (`300 Light`, `500 Medium`, `600 SemiBold`) para titulares futuristas delgados.
   - `Roboto` (`100 Thin`, `300 Light`, `400 Regular`) para subtítulos, descripciones y el diálogo dentro de la nube cómic.
   - `Space Mono` (`400`, `700`) para la barra inferior de *prompts* en vivo y la URL oficial `concurso-insignia-ggssih.netlify.app`.

---

## 3. Estructura de 5 Escenas y Sincronización de Voz (`1670 frames` @ `30 fps`)
- **Escena 1 (`0–342`, `11.40s`) — `Scene1_BienvenidaSantaBot`:** Bienvenida de `SantaBot` desde las esquinas + Logo Oficial `LOGO_SANTA.png` en núcleo orbital (`ia-s1.mp3`, `10.70s`).
- **Escena 2 (`342–669`, `10.90s`) — `Scene2_ExplosionCategoriaIA`:** Presentación de la tercera categoría oficial **"INTELIGENCIA ARTIFICIAL"** (`ia-s2.mp3`, `10.20s`).
- **Escena 3 (`669–1083`, `13.80s`) — `Scene3_TresPasosIA`:** Explicación en 3 tarjetas Bento (`01. IMAGINA Y ESCRIBE`, `02. GENERA CON LA IA`, `03. DESCARGA Y SÚBELA`) mientras `SantaBot` cambia de esquina (`ia-s3.mp3`, `13.06s`).
- **Escena 4 (`1083–1344`, `8.70s`) — `Scene4_CorazonScoutIA`:** Co-creación humano + robot (*"La IA pone los circuitos, ¡tú pones el corazón scout!"*) (`ia-s4.mp3`, `8.02s`).
- **Escena 5 (`1344–1670`, `10.87s`) — `Scene5_CierrePortalWeb`:** Cierre con logo oficial y llamado a la acción protagónico hacia `concurso-insignia-ggssih.netlify.app` (`ia-s5.mp3`, `10.06s`).

---

## 4. Locución "Niño Robot" y Mezcla de Audio
- **Motor TTS + DSP Robótico (`scripts/generate-ia-voiceover.py`):**
  - Voz base `es-CL-CatalinaNeural` con timbre infantil/juvenil (`pitch="+28Hz"`, `rate="+11%"`) procesada con doble micro-resonador metálico (`11.5ms` y `18.5ms`) + modulación de droide amigable y normalización a `-16.5 dBFS RMS`.
  - Pistas generadas en `public/assets/voiceover/`: `ia-s1.mp3` a `ia-s5.mp3`.
- **Música de Fondo:**
  - `public/assets/audio/comastudio-floating-abstract_reinvention-142819 (1).mp3` a volumen calibrado (`0.11`) con *fade-in* (frames 0-25) y *fade-out* (frames 1625-1670).

