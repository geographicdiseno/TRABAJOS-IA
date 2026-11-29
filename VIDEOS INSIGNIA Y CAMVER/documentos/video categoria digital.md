# Contexto y Resumen de Handoff — Generación de Videos CAMVER 2027 (GGSSIH): Categoría Digital

Este documento sintetiza las decisiones de diseño, especificaciones técnicas, arquitectura de código, manejo de voz/audio y el historial de ajustes aplicados al video de la categoría **"DIGITAL"** para el concurso oficial de diseño de insignia **CAMVER 2027** del grupo **GGSSIH**.

---

## 1. Identificación de la Conversación Origen
- **Conversación referenciada:** `a2b87274-6b71-437e-9ba9-91c3c3d57074` (Título: *"Creación de Video Categoría Digital"* / *"Video Categoría Digital"*).
- **Workspace:** `c:\Users\user\Desktop\VIDEOS INSIGNIA Y CAMVER`
- **Composición principal:** `CategoriaDigitalVideo.tsx`
- **Formatos duales:** 
  - `CategoriaDigital16x9` (`1920x1080` @ 30 fps, 1300 frames = 43.33s).
  - `CategoriaDigital9x16` (`1080x1920` @ 30 fps, 1300 frames = 43.33s).

---

## 2. Concepto Visual y Dirección de Arte ("Estudio de Diseño Digital")
A diferencia del estilo artesanal de "A Mano", la categoría Digital se diseñó simulando una **suite profesional de diseño gráfico / UI** (tipo Illustrator, Figma o Photoshop):

1. **Entorno de Trabajo de Software:**
   - Paleta de interfaz oscura modo estudio: Fondo Deep `#0B0D12`, paneles `#1E2330`, acentos cian `#00F0FF`, magenta `#FF2A85`, lima `#C8FF00` y ámbar `#FFB800`.
   - Reglas milimétricas dinámicas superiores y laterales sincronizadas con la posición del cursor en tiempo real.
   - Puntero de diseñador vectorial de alta precisión con etiqueta de coordenadas dinámicas (`(X, Y)`).
2. **Estructura Modular en 5 Escenas:**
   - **Escena 1 (Frames 0–282 | 9.40s):** Canvas digital abriéndose, trazado vectorial de la insignia con pluma Bézier y nodos editables.
   - **Escena 2 (Frames 282–554 | 9.07s):** Transformación y escalado (`Ctrl+T`), presentación de la categoría oficial **"DISEÑO ¡DIGITAL!"**.
   - **Escena 3 (Frames 554–892 | 11.27s):** Tres pasos del proceso explicados mediante ventanas de software activas:
     1. *Usa tu software favorito* (Illustrator, Photoshop, Canva, Figma).
     2. *Formato y dimensiones* (resolución nítida PNG/JPG/PDF).
     3. *Sube tu archivo al portal web oficial*.
   - **Escena 4 (Frames 892–1086 | 6.47s):** Autenticidad y creatividad vectorial, paleta de los 5 colores oficiales del concurso.
   - **Escena 5 (Frames 1086–1300 | 7.13s):** Pantalla final de exportación y renderizado con llamado a la acción (CTA) y presentación protagónica del sitio web del concurso: `concurso-insignia-ggssih.netlify.app`.

---

## 3. Locución y Mezcla de Audio
- **Locución TTS (Python `edge-tts`):**
  - Motor: `scripts/generate-digital-voiceover.py`
  - Voz seleccionada: `es-CL-LorenzoNeural` con modulación de velocidad `rate="+10%"` y tono `pitch="+10Hz"`.
  - Archivos generados en `public/assets/voiceover/`: `digital-s1.mp3` a `digital-s5.mp3`.
- **Banda Sonora de Fondo:**
  - Archivo: `public/assets/audio/18259555-one-drop-484192.mp3`
  - Ajuste de volumen calibrado para equilibrio con la voz en off, con curva suave de entrada y salida (*fade-in* / *fade-out*).

---

## 4. Ajustes Quirúrgicos Recientes (Limpieza Visual Anti-Saturación)
- **Eliminación de Sombras Paralelas en Textos:**
  - Se eliminaron los valores de `textShadow` de alto contraste en los títulos principales (`DISEÑO` y `¡DIGITAL!`) de la Escena 2 para evitar saturación visual y empastado de color sobre el fondo.
- **Limpieza del Cursor de Puntero:**
  - Se eliminó el halo pulsante / anillo difuso (*cloud/pulse aura*) que orbitaba al puntero en `DesignerCursor`, manteniendo únicamente la flecha vectorial limpia y el tooltip técnico numérico.

---

## 5. Entregables Generados en Carpeta `out/`
- [categoria-digital-16x9.mp4](file:///c:/Users/user/Desktop/VIDEOS%20INSIGNIA%20Y%20CAMVER/out/categoria-digital-16x9.mp4) — Versión Horizontal Master (`1920x1080`).
- [categoria-digital-9x16.mp4](file:///c:/Users/user/Desktop/VIDEOS%20INSIGNIA%20Y%20CAMVER/out/categoria-digital-9x16.mp4) — Versión Vertical Redes Sociales (`1080x1920`).

