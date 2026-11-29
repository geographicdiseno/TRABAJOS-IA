# Especificación Técnica y Dirección de Arte: Sistema Cinético "Flip It"

> **Propósito del Documento:** Este archivo contiene la deconstrucción clínica, visual, matemática y cinemática del video de referencia *"Flip It"*. Está diseñado como una fuente de verdad técnica (*Single Source of Truth*) para que desarrolladores, diseñadores de movimiento o agentes dentro de **Antigravity** puedan replicar este lenguaje visual en un video promocional mediante código (Remotion, CSS 3D, GSAP o Three.js).

---

## 1. Dirección de Arte y Estética General (Look & Feel)

* **Corriente Visual:** Brutalismo Suizo Moderno (*Neo-Swiss Grid*) fusionado con Diseño Cinético 2.5D (*Flat 3D Motion Design*).
* **Filosofía de Sombreado (Shading):** **100% Unlit / Flat Shading**. Aunque los contenedores existen y rotan dentro de un espacio tridimensional con perspectiva real, **no interactúan con luces ni proyectan sombras** (sin *specular highlights*, sin *ambient occlusion* y sin degradados de iluminación). El volumen tridimensional se percibe únicamente a través de la deformación geométrica (escorzo trapezoidal) de las siluetas sobre el fondo negro absoluto.
* **Principio de Contraste:** Contraste cromático extremo mediante pares de colores complementarios y ácidos sobre un vacío negro puro (`#000000`), eliminando cualquier distracción visual fuera de la retícula.

---

## 2. Lienzo, Geometría y Sistema de Retícula (Grid & Layout)

### 2.1. Propiedades del Lienzo (Canvas)
* **Relación de Aspecto (Aspect Ratio):** $3:4$ o $4:5$ Vertical (Formato optimizado para feeds móviles y pantallas digitales verticales).
* **Resolución Base Recomendada:** $1080 \times 1350\text{ px}$ (o $1080 \times 1440\text{ px}$) a $60\text{ fps}$ para garantizar fluidez limpia en los giros rápidos de perspectiva.
* **Color de Fondo (Stage Background):** Negro Absoluto (`#000000` / $\text{RGB}(0, 0, 0)$).

### 2.2. Estructura Bento $2 \times 2$
El diseño se compone de una matriz simétrica de $2\text{ columnas} \times 2\text{ filas}$ (4 tarjetas o *cards* de idéntica proporción):

$$\text{Grid} = \begin{bmatrix} \text{Card}_{TL} & \text{Card}_{TR} \\ \text{Card}_{BL} & \text{Card}_{BR} \end{bmatrix}$$

* **Margen Exterior (Outer Padding):** Aproximadamente $3.5\%$ a $4.5\%$ del ancho total del lienzo ($\approx 42\text{ px}$ en un lienzo de $1080\text{ px}$).
* **Calle / Separación Interna (Gutter / Gap):** Espaciado uniforme tanto en el eje $X$ como en el eje $Y$ de aproximadamente $1.8\%$ a $2.2\%$ del ancho del lienzo ($\approx 20\text{ px} - 24\text{ px}$).
* **Proporción de cada Tarjeta (Card Aspect Ratio):** Rectangular vertical, relación aproximada de $1 : 1.32$ ($\text{Ancho} \approx 486\text{ px}$, $\text{Alto} \approx 640\text{ px}$).
* **Radio de Borde (Border Radius):** Curvatura pronunciada y orgánica equivalente al $8\% - 10\%$ del ancho de la tarjeta ($\approx 40\text{ px} - 48\text{ px}$), manteniendo esquinas suavizadas (*continuous corner smoothing / squircle*).

---

## 3. Ciencia de Color y Paleta Cromática (Colorimetría)

El sistema utiliza **4 estados cromáticos de alto impacto** (2 asignados a la columna izquierda y 2 asignados a la columna derecha). Cada tarjeta funciona como un contenedor de doble cara (*Front Face* y *Back Face*):

### 3.1. Columna Izquierda (Módulos "Flip")

| Estado / Cara | Rol | Nombre Técnico | Código HEX | Valor RGB | Contraste Visual |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Variante A** | Fondo de Tarjeta | *Deep Pine Green* (Verde Pino Oscuro) | `#002B1B` | $\text{RGB}(0, 43, 27)$ | Base oscura fría y profunda |
| **Variante A** | Tipografía | *Pastel Flamingo Pink* (Rosa Pastel) | `#EC9BAD` | $\text{RGB}(236, 155, 173)$ | Alto contraste luminoso suave |
| **Variante B** | Fondo de Tarjeta | *Electric Royal Indigo* (Púrpura Profundo) | `#3F0071` | $\text{RGB}(63, 0, 113)$ | Base saturada oscura |
| **Variante B** | Tipografía | *Neon Kelly Green* (Verde Neón Vibrante) | `#00D632` | $\text{RGB}(0, 214, 50)$ | Choque cromático vibrante |

### 3.2. Columna Derecha (Módulos "It")

| Estado / Cara | Rol | Nombre Técnico | Código HEX | Valor RGB | Contraste Visual |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Variante C** | Fondo de Tarjeta | *Cyber Canary Yellow* (Amarillo Puro) | `#FFE800` | $\text{RGB}(255, 232, 0)$ | Máxima reflectancia lumínica |
| **Variante C** | Tipografía | *Dark Olive Bronze* (Oliva Oscuro) | `#4E4700` | $\text{RGB}(78, 71, 0)$ | Contraste tonal armónico (no negro) |
| **Variante D** | Fondo de Tarjeta | *Vibrant Tangerine* (Naranja Intenso) | `#FF7324` | $\text{RGB}(255, 115, 36)$ | Energía cálida media-alta |
| **Variante D** | Tipografía | *Acid Lemon Yellow* (Amarillo Ácido) | `#E5E600` | $\text{RGB}(229, 230, 0)$ | Contraste análogo de alta vibración |

> **Regla de Oro Cromática:** Nunca se utiliza blanco puro (`#FFFFFF`) ni negro puro (`#000000`) dentro de las tarjetas. El texto siempre es una versión tintada o complementaria del fondo de su contenedor.

---

## 4. Sistema Tipográfico y Composición Asimétrica

### 4.1. Especificación de Fuente
* **Familia Tipográfica:** Neo-Grotesque Sans-Serif (*Helvetica Now Display*, *Inter*, *Suisse Int'l* o *Aktiv Grotesk*).
* **Peso (Font Weight):** `Medium` ($500$) a `Semi-Bold` ($600$).
* **Interletraje (Tracking / Letter-spacing):** Cerrado y sólido (`-0.03em` a `-0.04em`).
* **Escala:** La tipografía ocupa entre el $65\%$ y el $80\%$ de la dimensión principal en la que se alinea, actuando como un bloque arquitectónico más que como texto de lectura.

### 4.2. Anclaje Espacial y Rotación por Variantes
El dinamismo visual radica en que cada variante tiene una **orientación y punto de anclaje únicos**, generando tensión direccional cuando las tarjetas giran:

1. **Tarjeta Verde Oscuro (Texto Rosa `"Flip"`):**
   * **Rotación del Texto:** $+90^\circ$ (sentido horario, se lee de arriba hacia abajo).
   * **Anclaje Interno:** Alineado hacia el borde **superior-derecho** interno de la tarjeta. Las astas descendentes (como la `'p'`) apuntan hacia el centro del contenedor.
2. **Tarjeta Púrpura (Texto Verde Neón `"Flip"`):**
   * **Rotación del Texto:** $-90^\circ$ (sentido antihorario, se lee de abajo hacia arriba).
   * **Anclaje Interno:** Alineado hacia el borde **superior-izquierdo** interno de la tarjeta.
3. **Tarjeta Amarilla (Texto Oliva `"It"`):**
   * **Rotación del Texto:** $0^\circ$ (horizontal normal).
   * **Anclaje Interno:** Esquina **superior-derecha** (`top-right`), con un margen interno (*padding*) corto de aproximadamente $8\%$ del ancho de la tarjeta.
4. **Tarjeta Naranja (Texto Amarillo `"It"`):**
   * **Rotación del Texto:** $0^\circ$ (horizontal normal).
   * **Anclaje Interno:** Esquina **inferior-izquierda** (`bottom-left`), creando una diagonal visual opuesta respecto a la tarjeta amarilla.

---

## 5. Cinemática, Perspectiva 3D y Mecánica de Movimiento

### 5.1. Configuración de Cámara y Perspectiva
* **Distancia Focal / Perspectiva CSS:** $\text{perspective} \in [1000\text{ px}, 1400\text{ px}]$.
* **Origen de Perspectiva (Vanishing Point):** Centrado en cada tarjeta individual (`transform-origin: 50% 50%`) o en el centro del cuadrante correspondiente para acentuar el efecto trapezoidal sin que las tarjetas colisionen visualmente de forma caótica.
* **Efecto de Escorzo (Foreshortening):** Cuando una tarjeta rota en el eje $Y$ ($\theta_y \approx 45^\circ - 75^\circ$), el borde más cercano a la cámara se expande verticalmente y el borde lejano se contrae, formando un **trapecio rectángulo o isósceles** nítido recortado contra el fondo negro.
* **Visibilidad de Caras (Backface Culling):** Cada tarjeta está compuesta por 2 planos acoplados espalda con espalda (`backface-visibility: hidden`). La cara trasera está pre-rotada $180^\circ$ en el eje correspondiente para que, al completarse el giro, la palabra `"Flip"` o `"It"` **nunca aparezca espejada/invertida**.

### 5.2. Ejes de Rotación (Dual-Axis Flip System)
El video combina dos tipos de rotaciones tridimensionales alternadas:
1. **Giro Horizontal (Eje $Y$ — `rotateY`):** La tarjeta gira sobre su eje central vertical (de izquierda a derecha o viceversa) por incrementos de $180^\circ$. Es el movimiento predominante en la columna derecha (`"It"`) y en los giros individuales de la columna izquierda.
2. **Giro Vertical / Intercambio Polar (Eje $X$ — `rotateX`):** La tarjeta gira sobre su eje central horizontal (de arriba hacia abajo) por incrementos de $180^\circ$, invirtiendo el estado entre la fila superior y la fila inferior (por ejemplo, cuando la tarjeta superior izquierda pasa de Verde a Púrpura mientras la inferior izquierda pasa de Púrpura a Verde).

### 5.3. Curvas de Aceleración (Easing Functions)
* **Curva Principal:** Movimiento elástico contenido o *In-Out* pronunciado sin rebote exagerado:
  $$\text{cubic-bezier}(0.65, 0.0, 0.35, 1.0) \quad \text{(Equivalente a \texttt{power3.inOut} o \texttt{quart.inOut})}$$
* **Comportamiento del Giro:** El inicio del giro es suave, alcanza velocidad máxima exactamente en el ángulo perpendicular a la cámara ($\theta = 90^\circ$, donde el grosor de la tarjeta tiende a $0\text{ px}$ y ocurre el cambio de cara) y desacelera con elegancia hasta asentarse en el plano frontal ($\theta = 180^\circ$).

---

## 6. Secuenciación Temporal y Coreografía (Timeline Breakdown)

El ciclo completo tiene una duración de **$11\text{ a }12\text{ segundos}$** y opera bajo un patrón de **desfase asimétrico (Staggered Choreography)**:

| Tiempo ($t$) | Estado Cuadrante Izquierdo (`TL` / `BL`) | Estado Cuadrante Derecho (`TR` / `BR`) | Acción Cinemática Principal |
| :--- | :--- | :--- | :--- |
| **`00:00`** | `TL`: Verde / `BL`: Púrpura | `TR`: Amarillo / `BR`: Naranja | `TR` (Amarillo) inicia rotación en $\text{Eje } Y$ ($\theta_y \approx 25^\circ$). |
| **`00:01`** | `TL`: Púrpura / `BL`: Verde | `TR`: Naranja / `BR`: Amarillo | Intercambio completo de estados. `TL` y `TR` muestran fuerte escorzo en $\text{Eje } Y$ ($\theta_y \approx 45^\circ$). |
| **`00:02`** | `TL`: Púrpura / `BL`: Verde | `TR`: Amarillo / `BR`: Naranja | `TL` se estabiliza a $0^\circ$; `TR` gira de regreso a Amarillo en $\text{Eje } Y$. |
| **`00:03`** | `TL`: Verde / `BL`: Púrpura | `TR`: Amarillo / `BR`: Naranja | `TL` y `BL` permutan en $\text{Eje } X$; `TR` alcanza ángulo agudo en $\text{Eje } Y$ ($\theta_y \approx 65^\circ$). |
| **`00:04`** | `TL`: Verde / `BL`: Púrpura | `TR`: Amarillo / `BR`: Naranja | Fase de desaceleración: `TR` se asienta lentamente hacia el plano frontal. |
| **`00:05`** | `TL`: Púrpura / `BL`: Verde | `TR`: Naranja / `BR`: Amarillo | Giro sincronizado en $\text{Eje } X$ invirtiendo ambas columnas simultáneamente. |
| **`00:06`** | `TL`: Púrpura / `BL`: Verde | `TR`: Amarillo / `BR`: Naranja | `TR` y `BR` vuelven a permutar mientras `TR` mantiene inclinación en $\text{Eje } Y$. |
| **`00:07 - 00:08`** | `TL`: Verde / `BL`: Púrpura | `TR`: Amarillo / `BR`: Naranja | Retorno al estado base inicial con micro-rotación continua en `TR`. |
| **`00:09 - 00:11`** | Ciclo de Permutación | Ciclo de Permutación | Repetición del bucle de permutación `Púrpura/Verde` $\leftrightarrow$ `Verde/Púrpura` para cierre en *loop* infinito. |

### Reglas de Coreografía para Video Promocional:
1. **Nunca rotar las 4 tarjetas exactamente al mismo milisegundo con el mismo ángulo:** Siempre debe existir al menos 1 o 2 tarjetas planas ($0^\circ$) que sirvan como **"ancla visual"** para que el ojo del espectador comprenda la retícula mientras las demás tarjetas se deforman en 3D.
2. **Protagonismo del Cuadrante Superior Derecho (`TR`):** La tarjeta `TR` permanece casi constantemente en una ligera rotación flotante sobre el eje $Y$, rompiendo la rigidez estática del *layout*.

---

## 7. Diseño Sonoro (Audio & Soundscape)

* **Textura Acústica:** Drone ambiental sintético (*Ambient Pad / Synth Drone*) cálido, envolvente y continuo.
* **Características Frecuenciales:**
  * **Graves ($60\text{ Hz} - 150\text{ Hz}$):** Base cálida constante sin percusión marcada.
  * **Medios-Altos ($1\text{ kHz} - 4\text{ kHz}$):** Armónicos sostenidos con ligera modulación de tono (*pitch warble / tape flutter* estilo *Boards of Canada* o sintetizador analógico).
* **Relación Audio-Video:** Se utiliza **contrapunto audiovisual**. Mientras la imagen es geométrica, nítida, matemática y de alto contraste, el audio es etéreo, difuso y relajante, evitando efectos de sonido literales (*whooshes* o *clicks*) para darle un carácter más editorial, artístico y sofisticado.

---

## 8. Guía de Implementación Técnica para Antigravity

Si vas a generar este video promocional dentro de tu proyecto en **Antigravity** (utilizando **Remotion**, **React + CSS 3D** o **GSAP**), utiliza la siguiente arquitectura base de componentes y estilos:

### 8.1. Estructura de Datos de Tarjetas (JSON / TypeScript Config)

```typescript
export interface CardFaceConfig {
  bgColor: string;
  textColor: string;
  text: string;
  rotationDeg: number; // -90, 0, o 90
  alignment: 'top-right' | 'top-left' | 'bottom-left' | 'bottom-right';
}

export const CARD_THEMES: Record<string, { front: CardFaceConfig; back: CardFaceConfig }> = {
  leftColumn: {
    front: {
      bgColor: '#002B1B',
      textColor: '#EC9BAD',
      text: 'Flip',
      rotationDeg: 90,
      alignment: 'top-right',
    },
    back: {
      bgColor: '#3F0071',
      textColor: '#00D632',
      text: 'Flip',
      rotationDeg: -90,
      alignment: 'top-left',
    },
  },
  rightColumn: {
    front: {
      bgColor: '#FFE800',
      textColor: '#4E4700',
      text: 'It',
      rotationDeg: 0,
      alignment: 'top-right',
    },
    back: {
      bgColor: '#FF7324',
      textColor: '#E5E600',
      text: 'It',
      rotationDeg: 0,
      alignment: 'bottom-left',
    },
  },
};
```

### 8.2. Reglas CSS 3D Esenciales para el Efecto Exacto

```css
/* Contenedor Principal (Canvas 1080x1350) */
.promo-stage {
  width: 1080px;
  height: 1350px;
  background-color: #000000;
  padding: 42px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 24px;
  box-sizing: border-box;
}

/* Escena individual con perspectiva propia para lograr el trapecio exacto */
.card-perspective-wrapper {
  perspective: 1100px;
  width: 100%;
  height: 100%;
}

/* Objeto 3D que rota en X o Y */
.card-3d-pivot {
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
  will-change: transform;
}

/* Caras Frontal y Trasera (Sin iluminación, color sólido puro) */
.card-face {
  position: absolute;
  inset: 0;
  border-radius: 44px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  display: flex;
  padding: 36px;
  box-sizing: border-box;
  overflow: hidden;
  font-family: 'Inter', 'Helvetica Now Display', sans-serif;
  font-weight: 600;
  font-size: 210px;
  line-height: 0.88;
  letter-spacing: -0.04em;
  user-select: none;
}

/* Cara trasera pre-rotada según el eje activo de la tarjeta */
.card-face--back-y {
  transform: rotateY(180deg);
}

.card-face--back-x {
  transform: rotateX(180deg);
}
```

### 8.3. Recomendaciones para Adaptarlo a tu Video Promocional
1. **Reemplazo de Copy Promocional:** Mantén palabras cortas y contundentes de $2\text{ a }6\text{ letras}$ por tarjeta (ej. `"Nuevo" / "Drop"`, `"2026" / "Sale"`, `"Fast" / "Code"`). Si usas palabras largas, colócalas siempre en las tarjetas con rotación vertical ($\pm 90^\circ$) para aprovechar el alto del contenedor.
2. **Integración de Íconos o Logos:** Puedes sustituir una de las caras (`Back Face`) de la columna derecha por el isotipo vectorial plano de tu marca usando exactamente los mismos pares de colores de alto contraste.
3. **Exportación:** Renderiza con muestreo de color `YUV444` o bitrate alto ($\ge 25\text{ Mbps}$ en H.264 / ProRes) para evitar artefactos de compresión (*banding* o sangrado de subpíxeles) en los bordes entre el púrpura/naranja y el fondo negro puro.