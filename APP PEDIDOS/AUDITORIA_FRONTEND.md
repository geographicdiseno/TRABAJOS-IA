# Auditoría Visual de Frontend y Propuestas de Rediseño — JUMBOPICKER

> **Estado:** Rediseño **Propuesta A · Libreta Operativa Retail** implementado y verificado en `www/index.html`, `index.html` y `jumbopicker-webintoapp.zip`.
> **Alcance estricto:** Solo diseño visual y frontend (CSS, estructura HTML y plantillas visuales). El backend, cálculos, sincronización con Google Apps Script y OCR se mantuvieron intactos.
> **Skill rectora aplicada:** `/gemini-frontend-design` (apoyada por `premium-frontend-ui`).

---

## 1. Mapa de Contexto Frontend (Para futuros chats)

- **Stack UI:** HTML único + Tailwind CSS vía CDN (`cdn.tailwindcss.com`) + CSS embebido (`<style>`). Empaquetado móvil con Capacitor (`webDir: "www"` en `capacitor.config.json`).
- **Archivos frontend actuales:**
  - `www/index.html` (fuente empaquetada por Capacitor, 2.229 líneas).
  - `index.html` (copia exacta en raíz, mismo hash que `www/index.html`). **Atención:** en futuros cambios visuales hay que mantener ambos sincronizados o definir `www/index.html` como fuente única.
- **Zonas visuales dentro de `www/index.html`:**
  - Líneas `1–42`: `<head>`, fuentes (`Plus Jakarta Sans` + `JetBrains Mono`), `meta viewport` y `theme-color`.
  - Líneas `43–855`: Sistema CSS completo (tokens, tarjetas, botones, inputs, tabla responsiva móvil).
  - Líneas `858–1338`: Maquetación HTML (Toast, Modal confirmación, Drawer de configuración nube, Header, Tabs `Indicadores`/`Planilla`, Hero Líquido, Contadores `Normal`/`Bipicking`, Formulario + OCR, Planilla).
  - Líneas `1462–1473` y `1596–1636`: Fragmentos HTML inyectados por JS únicamente para ícono de tema, estado vacío y filas de la tabla (`#p-body`).

---

## 2. Diagnóstico: Por qué el diseño actual se siente "demasiado IA"

Aunque la app funciona bien y está ordenada, su estética replica casi todos los clichés típicos de una plantilla SaaS generada por IA en lugar de una herramienta real hecha para el trabajo diario de un picker de supermercado:

### A. Paleta genérica de plantilla + demasiados colores compitiendo
1. **Grises/azules por defecto de Tailwind Slate** (`#F8FAFC`, `#F1F5F9`, `#0F172A` en claro; `#0B0F19`, `#111827`, `#172033` en oscuro — líneas `61–99`). Es el aspecto estándar de dashboard genérico de IA/crypto.
2. **Seis acentos saturados en la misma pantalla** (líneas `73–79`): cian (`#0284C7`), esmeralda (`#10B981`), índigo (`#6366F1` en Normal), naranja (`#F97316` en Bipicking), ámbar (`#F59E0B`) y rojo con gradiente (`#EF4444 → #DC2626`). `/gemini-frontend-design` indica comprometerse con **un solo acento deliberado** y reservar colores adicionales solo para estados semánticos reales.
3. **Inconsistencia semántica de color:** "Bono" aparece en **verde esmeralda** en el formulario (líneas `1200–1211`) y en las celdas de la tabla (línea `1628`), pero en el encabezado de la columna de la tabla aparece en **cian** (línea `1324`).
4. **Barra de estado móvil desalineada:** `<meta name="theme-color" content="#0f172a">` (línea `7`) está fijo en azul oscuro y no cambia entre modo claro y oscuro.

### B. "Cajas dentro de cajas" (Nested Card Cages) y marcos innecesarios
1. **Header encapsulado como tarjeta flotante** (`.header-cockpit`, líneas `182–187` y `936`) en vez de integrarse limpio al borde superior (`y = 0`).
2. **Cuatro sub-tarjetas dentro de la tarjeta principal:** dentro de `Líquido a Pago` (línea `1026`) hay dos cajas con borde para `Hoy (Líq)` y `Bruto Mes` (líneas `1045–1068`) y debajo otras dos cajas para `Tramo 1` y `Tramo 2` (líneas `1074–1089`).
3. **Doble marco en la Planilla móvil:** en pantallas `<= 640px`, cada fila se vuelve una tarjeta con borde y sombra (líneas `679–689`) *dentro* de otro contenedor tarjeta (`#table-container.card-cockpit`, línea `1270`), comiendo ancho útil en el teléfono.

### C. Decoración artificial de "telemetría SaaS" y brillos plásticos
1. **Badge tipo píldora con punto pulsante:** `Ciclo 6 al 5` (líneas `1031–1035`) usa cápsula verde semitransparente + `animate-pulse`, y `.status-dot.connected` (líneas `462–485`) pulsa en bucle infinito. Bajo `/gemini-frontend-design`, los chips decorativos no interactivos y puntos "LIVE" pulsantes son ruido visual clásico de IA.
2. **Cajas cuadradas tintadas para íconos:** ícono de marca (línea `939`) y contadores `Normal` (índigo, línea `1099`) y `Bipicking` (naranja, línea `1121`). En pantallas de `360–390px` en 2 columnas ocupan espacio valioso sin aportar lectura.
3. **Botones con gradientes brillantes y glow:** `.btn-cta` (líneas `190–213`), `.btn-scanner` (líneas `223–245`) y botones rojos de eliminar/salir (líneas `874`, `919`, `1282`) usan gradientes + sombras luminosas de color que se ven artificiales.

### D. Tipografía estilo "terminal de programador", microtextos y abuso de MAYÚSCULAS
1. **Abuso de `JetBrains Mono`** (líneas `20`, `53`, `130–134` y en montos, fechas, patentes, SKU, búsqueda y selectores): hace que una app de trabajo e ingresos se vea como consola de código. `/gemini-frontend-design` recomienda eliminar la fuente monospace en apps que no son de programación y usar `font-variant-numeric: tabular-nums` en la fuente principal para alinear cifras limpiamente.
2. **Más de 8 tamaños de letra mezclados y textos menores a 13px arriba del pliegue:** hay tamaños desde `9px` (`text-[9px]`, línea `1615`), `10px` (`Hoy`, `Bruto Mes`, `Ciclo 6 al 5`, `$1.350 / ped`, `thead`), `10.88px` (`.input-label`), `11px` (`Desconectado`, `Normal`, `Bipicking`), hasta `48px`. Esto rompe la disciplina de **máximo 3 tamaños de cuerpo** (`≥ 13px` arriba del pliegue) y dificulta leer bajo las luces del supermercado.
3. **Exceso de `ALL CAPS` con tracking estirado (`uppercase tracking-wider`):** presente en etiquetas de inputs, KPIs, tabla, botones y encabezados. Cambiar a **Sentence case** (solo mayúscula inicial) hace la app más rápida de escanear y más humana.
4. **Contraste insuficiente en textos secundarios:** `--text-muted: #94A3B8` sobre blanco (`~2.56:1`) y `#64748B` sobre `#111827` (`~3.9:1`) no alcanzan el mínimo WCAG AA (`4.5:1`).

### E. Fricción de uso real en pantalla móvil e higiene técnica visual
1. **Acción más frecuente empujada hacia abajo:** en `Indicadores`, el picker ve primero header + tabs + tarjeta de montos + 2 tarjetas de contadores, y recién abajo aparece **Escanear Imagen de Pedido** y el formulario de carga.
2. **Controles lentos para el pulgar:** `Tipo de Pedido` (`Normal`/`Bipicking`, línea `1189`) y `Tipo Bono` (`Ninguno`/`Por Pedido`/`Por Día`, línea `1201`) son `<select>` desplegables en vez de botones segmentados de un solo toque.
3. **Botón redundante en Planilla:** `Ocultar Planilla` (líneas `1262–1266`) esconde el único contenido de esa pestaña (residuo de un diseño antiguo de una sola vista).
4. **Abreviaturas crípticas en tarjetas móviles de Planilla:** etiquetas de `10.4px` como `Líq:`, `SKU$:`, `Ped:` (líneas `757–839`).
5. **Higiene CSS y accesibilidad:**
   - `transition: all` presente en 4 selectores (líneas `238`, `342`, `350`, `394`) y `transform: scale(0.98) !important` global (línea `158`).
   - Ausencia total de `@media (prefers-reduced-motion: reduce)`.
   - `user-scalable=no` en el viewport (línea `6`) bloquea el zoom manual de accesibilidad.
   - Residuos en `<head>`: comentario antiguo de `Montserrat/Quicksand` (línea `13`) y `preconnect` duplicado (líneas `14–18`).

---

## 3. Mejoras Visuales Universales (Aplican a cualquier propuesta elegida)

Antes de elegir la estética de color/carácter, estas mejoras estructurales eliminan la sensación de plantilla IA en todas las pantallas:

1. **Header integrado al tope (`y = 0`):** quitar la caja flotante redondeada y la cápsula de botones; dejar barra limpia de una línea con la marca `JUMBOPICKER` más firme, estado de sincronización discreto en texto simple (sin pulso infinito) e íconos limpios.
2. **Resumen de dinero sin "cajas dentro de cajas":** eliminar el chip pulsante `Ciclo 6 al 5` y las 4 sub-cajas bordeadas. Organizar `Líquido a pago`, `Hoy`, `Bruto mes` y `Tramo 1 / Tramo 2` con espacio en blanco y divisores finos de `1px`. Compactar `Normal` y `Bipicking` en una sola fila limpia de dos columnas sin cajas de ícono moradas/naranjas.
3. **Prioridad a la acción rápida en móvil:** compactar la altura del resumen superior para que el acceso a **Escanear imagen** y los primeros campos del formulario queden visibles o a un gesto inmediato en pantalla de teléfono.
4. **Controles táctiles de 1 toque en el formulario:** reemplazar `<select>` de `Tipo de pedido` y `Tipo de bono` por controles segmentados (tap directo con el pulgar) y eliminar los gradientes/glows de los botones.
5. **Planilla estilo historial financiero limpio:** en móvil, reemplazar el doble encajonamiento (tarjeta dentro de tarjeta) por una lista continua con separadores de `1px`: patente + fecha a la izquierda, monto líquido claro a la derecha y desglose secundario legible (`≥ 13px`) sin abreviaturas confusas. Quitar el botón redundante `Ocultar Planilla` y unificar el color semántico de `Bono`.
6. **Disciplina tipográfica y accesibilidad (`/gemini-frontend-design`):**
   - 1 sola familia tipográfica + `font-variant-numeric: tabular-nums` (eliminar `JetBrains Mono`).
   - Máximo 3 tamaños de cuerpo (`≥ 13px` arriba del pliegue) y etiquetas en *Sentence case*.
   - Contraste WCAG AA (`≥ 4.5:1`), `meta theme-color` sincronizado con el modo claro/oscuro, sin `transition: all`, y soporte `@media (prefers-reduced-motion: reduce)`.

---

## 4. Propuestas Visuales de Rediseño (Elegir 1 dirección o combinar)

Todas las opciones siguen `/gemini-frontend-design`: carácter propio del rubro, cero paleta Tailwind Slate + cian genérico, cero neón/beige cliché, un solo acento deliberado y soporte completo para Modo Claro y Modo Oscuro.

### Propuesta A (Recomendada): "Libreta Operativa Retail" (Editorial Utilitario Limpio)
- **Sensación:** Precisa, serena y confiable, como una buena app bancaria/financiera cotidiana con un guiño sobrio al verde retail de supermercado (sin verse corporativa pesada ni plantilla SaaS).
- **Paleta:**
  - *Claro:* Fondo papel neutro `#F4F5F3` · Superficie `#FFFFFF` · Borde fino `#E2E5E1` · Texto `#111613` · Secundario `#525B55` · **Acento único:** Verde Retail `#0A7A4B` (hover `#08633D`).
  - *Oscuro:* Grafito neutro `#111312` · Superficie `#191C1A` · Borde `rgba(255,255,255,0.09)` · Texto `#F3F5F4` · Secundario `#9BA69F` · **Acento único:** Verde legible `#22C57E`.
  - *Semánticos sobrios (solo alertas/borrar):* Rojo `#C83232`, Ámbar `#B45309`.
- **Tipografía:** `Instrument Sans` o `Plus Jakarta Sans` (1 sola familia, `tabular-nums`, sin monospace).
- **Superficies y botones:** Bordes finos de `1px`, radios moderados (`12px`), botones sólidos planos sin gradientes ni sombras luminosas.
- **Esquema visual en móvil:**
```text
JUMBOPICKER              [☀] [⚙] [↻]
Sincronizado · Ciclo 6 al 5
────────────────────────────────────
Indicadores              Planilla
────────────────────────────────────
Líquido a pago
$ 284.500
Hoy $ 32.400 (18)  ·  Bruto $ 335.690 (164)
────────────────────────────────────
▍Tramo 1 (6–20)   $ 152.100  ← activo
 Tramo 2 (21–5)   $ 132.400
────────────────────────────────────
Normal (112) $1.350  │  Bipicking (52) $1.080
────────────────────────────────────
[ 📷 Escanear pedido ]
Fecha       │ Patente [📋]
Tipo:  [ Normal | Bipicking ]  ← 1 toque
SKU         │ Bono: [ No | Ped. | Día ]
[ Limpiar ] [    Agregar registro    ]
```

### Propuesta B: "Instrumento de Pasillo / Escáner Industrial" (Alto Contraste Táctil)
- **Sensación:** Herramienta física de logística/supermercado diseñada con rigor suizo (inspiración Braun / etiquetas de góndola / terminal de mano moderno). Máxima lectura rápida caminando bajo luz fluorescente fuerte.
- **Paleta:**
  - *Claro:* Fondo cemento claro `#F2F2F0` · Superficie `#FFFFFF` · Borde marcado `#D4D4CE` · Texto negro tinta `#0D0D0D` · Secundario `#4A4A46` · **Acento único señalético:** Naranja Industrial `#D9480F` (solo en acción principal, pestaña activa y foco; el dinero va en negro sólido de máximo contraste).
  - *Oscuro:* Carbón `#0F0F0E` · Superficie `#1A1A18` · Borde `#2E2E2B` · Texto `#F5F5F2` · Secundario `#A6A69E` · **Acento único:** `#F97316` mate.
- **Tipografía:** `Archivo` o `Space Grotesk` (grotesca técnica firme, `tabular-nums`, sin monospace).
- **Superficies y botones:** Radios contenidos (`8px`), líneas divisorias claras estilo ticket operativo, cero blurs ni transparencias decorativas, feedback táctil seco y directo.
- **Ideal si:** Quieres que la app se sienta como una herramienta profesional de terreno, ultra legible a primera vista y radicalmente distinta a cualquier app web de IA.

### Propuesta C: "Billetera Nativa de Bolsillo" (Minimalista Móvil sin Tarjetas)
- **Sensación:** App nativa moderna de finanzas personales (estilo Apple Wallet / Revolut minimalista). Elimina casi por completo el aspecto "página web con tarjetas" dejando el saldo respirar sobre lienzo abierto.
- **Paleta:**
  - *Claro:* Cabecera y resumen en blanco limpio `#FFFFFF` que se funde desde el borde superior, banda inferior `#F6F7F8`, borde `#E5E7EB`, texto `#111827`, secundario `#57606A`, **botón primario negro sólido mate** `#111827`, y verde sobrio `#0E8A55` reservado exclusivamente a montos de ganancia/bono.
  - *Oscuro:* Negro puro AMOLED `#0A0A0A` (ideal para batería en Android durante turno), superficie `#161616`, botón primario blanco `#F9FAFB` con texto negro.
- **Tipografía:** `DM Sans` o `Inter` (amigable, limpia, `tabular-nums`).
- **Superficies y botones:** El saldo principal vive directo sobre el fondo sin caja contenedora; la planilla se lee como un listado de movimientos bancarios con excelente respiración vertical.
- **Ideal si:** Buscas la experiencia más limpia, ligera y cercana a una app nativa de celular que da gusto abrir todos los días.

---

## 5. Estado de Implementación (Completado)

- **Dirección aplicada:** Propuesta **A · Libreta Operativa Retail** (Modo Claro papel neutro `#F4F5F3` + Modo Oscuro grafito `#111312` + único acento Verde Retail `#0A7A4B` / `#22C57E`).
- **Cambios estructurales aplicados:**
  - Eliminado `cdn.tailwindcss.com` y `JetBrains Mono`: CSS 100% autocontenido (arranque instantáneo y seguro offline para WebIntoApp/Capacitor) + `Plus Jakarta Sans` con `tabular-nums`.
  - Cabecera fija arriba (`y = 0`), pestañas con indicador inferior limpio, resumen compacto arriba + escáner OCR y formulario visibles en una pantalla móvil (`390×844`).
  - Selectores de 1 toque para `Tipo de pedido` (`Normal` / `Bipicking`) y `Bono` (`No` / `Ped.` / `Día`) sincronizados con OCR y opciones de bono.
  - Planilla continua en móvil (sin tarjetas dentro de tarjetas, textos `≥ 13px`, sin `Ocultar Planilla`) y tabla limpia de 11 columnas en escritorio.
  - `meta theme-color` dinámico, `color-scheme` nativo claro/oscuro, `viewport-fit=cover` + `safe-area-inset`, `prefers-reduced-motion` y favicon SVG embebido.
- **Archivos entregables sincronizados (mismo hash):**
  - `www/index.html` (fuente para Capacitor)
  - `index.html` (copia raíz)
  - `jumbopicker-webintoapp.zip` (listo para subir a WebIntoApp; contiene `index.html` en la raíz del ZIP)
- **Verificación visual ejecutada:** `390×844` (claro y oscuro, `Indicadores` y `Planilla`) y `1280×800` (escritorio), `0px` de desborde horizontal y `0` errores de consola.
