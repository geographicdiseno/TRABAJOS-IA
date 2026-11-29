# Análisis Integral — Concurso Insignia
**Grupo Santa Isabel de Hungría**
*Revisión profesional desde tres perspectivas: UX/UI · Fullstack · Diseño Gráfico*

---

## 1. Perspectiva UX/UI Designer

### Lo que está bien hecho
- **Modal de login al entrar**: Obliga al usuario a identificarse con su correo antes de interactuar. Esto simplifica el flujo porque después no se le pide el correo en cada acción. Buena decisión.
- **Feedback visual en votaciones**: Los estados de carga (`fa-spin`), éxito (`check-circle-fill`) y error (`error-voto`) están implementados. El usuario siempre sabe qué pasó.
- **Navegación por categorías**: El flujo Categorías → Carrusel → Votar es lógico y progresivo. El botón "← Volver a categorías" da control al usuario.
- **Drag & Drop**: Existe una zona de soltar archivos con animación `breathe` que guía visualmente. Buen toque.

### Observaciones y oportunidades

| Área | Observación | Impacto |
|------|-------------|---------|
| **Persistencia de sesión** | Se usa `sessionStorage` para el email. Si el usuario cierra la pestaña y vuelve, tiene que volver a escribirlo. No es crítico, pero en un concurso con actividad recurrente (volver a cambiar votos, subir más diseños), puede generar fricción. | Medio |
| **Fechas placeholder** | La card "Fechas Clave" dice literalmente `[Día] de [Mes]` y el modal de detalle dice `[Fecha de inicio]`, `[Fecha límite]`, etc. Si se publica así, genera desconfianza inmediata. | **Alto** |
| **Texto de votación en card principal** | Dice "Un solo voto estricto por categoría" (línea 93 del HTML), pero la lógica actual permite cambiar el voto. Hay una contradicción entre lo que se lee y lo que se puede hacer. | Medio |
| **Sin indicador de voto previo** | Cuando el usuario ya votó en una categoría, no hay ninguna señal visual en la galería que le diga "ya votaste por X". Solo lo descubre si intenta votar por la misma y el sistema le responde. | Medio-Alto |
| **Formulario de subida: orden de campos** | El primer campo es "Título para mostrar en la galería". Para un usuario scout joven (8-16 años), lo primero que espera escribir es su nombre. El título del diseño es más abstracto y debería ir después. | Bajo |
| **Sin confirmación antes de enviar voto** | El modal muestra "Confirmar voto" pero no hay un paso de "¿Estás seguro?". Con la nueva lógica de reemplazo esto importa menos, pero el usuario podría no entender que su voto anterior se borró automáticamente. | Bajo |
| **Cierre con Escape** | Al presionar `Escape`, se cierran TODOS los modales simultáneamente (lightbox, galería, card detail, voto). Si hay un lightbox abierto encima del card detail, ambos se cierran. Debería cerrar solo el de mayor z-index. | Medio |
| **Accesibilidad** | Los botones de las tarjetas usan `onclick` en `<a href="#">` sin `role="button"`. Los `<select>` con `style="color: black;"` en los `<option>` son un parche que no funciona en todos los navegadores (Safari los ignora). No hay `aria-live` para anunciar éxitos/errores a lectores de pantalla. | Medio |

---

## 2. Perspectiva Fullstack Developer

### Arquitectura actual

```
┌─────────────────┐     POST/JSON      ┌──────────────────────┐
│  index.html      │ ──────────────────► │  Google Apps Script   │
│  + main.js       │ ◄────────────────── │  (Code.gs)            │
│  + styles.css    │     JSON response   │                      │
│  (estático)      │                     │  ├─ Google Sheets     │
└─────────────────┘                     │  ├─ Google Drive      │
                                        │  └─ MailApp           │
                                        └──────────────────────┘
```

### Lo que funciona bien
- **LockService**: Se usa `getScriptLock()` con `tryLock(10000)` para manejar concurrencia. Correcto para Apps Script.
- **Validación de duplicados normalizada**: La función `normalizar()` que limpia caracteres especiales es robusta contra variaciones intencionales.
- **Compresión de imagen client-side**: Canvas API a JPEG 85% calidad, máx 1200px. Reduce significativamente el tamaño del payload antes de enviarlo a Apps Script (que tiene un límite de ~50MB por request).
- **Reemplazo de votos con contabilidad**: La lógica de `handleVote` con `delta ±1` en `updateVoteCount` es limpia y correcta.

### Observaciones técnicas

> [!WARNING]
> **Bug activo: `handleDesignSubmission` puede fallar si la hoja "Propuestas" no existe.**
> En las líneas 49-50, se abre el spreadsheet y se busca la hoja "Propuestas". Si no existe (primer uso), `sheet` es `null`. La validación de duplicados (línea 53) verifica `if (sheet && ...)`, así que no falla ahí. Pero luego en la línea 80, el código dice `if (!sheet) { sheet = ss.getSheets()[0]; ... }`. Esto asume que `ss.getSheets()[0]` existe y que es seguro renombrarla. Si el spreadsheet fue creado vacío sin hojas, esto lanzará error. Además, si la primera hoja ya tiene datos de otro contexto, los sobreescribirá silenciosamente.

> [!WARNING]
> **Bug potencial: `handleGetDesigns` — categorías en mayúsculas vs minúsculas.**
> En `handleDesignSubmission`, la categoría se guarda tal cual viene del frontend: `"Innato"`, `"Digital"`, `"IA"`. Pero en `handleGetDesigns` (línea 284), se compara con `cat === "innato"`, `"digital"`, `"ia"` (todo en minúsculas). Esto significa que `"IA"` del formulario se guarda como `"IA"` en la hoja, pero `handleGetDesigns` busca `"ia"`. La comparación `"IA".toLowerCase() === "ia"` sí funciona, pero `"Innato".toLowerCase() === "innato"` también. Sin embargo, si alguien edita manualmente la hoja y pone `"innato"` o `"INNATO"`, todo seguiría funcionando. **El riesgo real es que la subcarpeta en Drive se crea como "Innato" (capitalizado) porque viene así del frontend, lo cual es correcto.**

> [!IMPORTANT]
> **Seguridad: El `SCRIPT_URL` está hardcodeado en `main.js`.**
> Cualquier persona que inspeccione el código fuente puede ver la URL del Apps Script y enviar requests arbitrarios. No hay validación de origen (`CORS` no aplica en Apps Script deployed como webapp). Alguien podría:
> - Enviar votos masivos con emails falsos.
> - Subir archivos maliciosos.
> - Spamear el endpoint.
>
> Apps Script no ofrece autenticación granular para webapps públicas. Mitigaciones posibles: rate limiting por IP (no nativo en Apps Script), validación de formato de email, captcha en el frontend, o un token simple compartido.

| Área | Observación | Severidad |
|------|-------------|-----------|
| **Correo de voto se envía siempre** | Cada vez que alguien cambia su voto, `sendVoteEmail` se dispara. Si un usuario cambia 10 veces, recibe 10 correos. Podría saturar la cuota diaria de `MailApp` (100 emails/día en cuentas gratuitas). | Alto |
| **No hay validación de formato de email** | El backend acepta cualquier string como email. El frontend tiene `type="email"` pero eso es solo validación del navegador. Alguien podría enviar `"asd"` como email vía Postman. | Medio |
| **El `catch(e) {}` en los envíos de correo es silencioso** | Si `MailApp.sendEmail` falla, se traga el error sin registrarlo. No hay log ni notificación. Si los correos dejan de funcionar, nadie se enteraría. | Medio |
| **Evento `arrastrar-sobre` en vez de `dragover`** | Línea 159 de `main.js`: `document.addEventListener('arrastrar-sobre', ...)`. Esto es un nombre en español que NO es un evento nativo del DOM. El evento real es `dragover`. Este listener nunca se ejecuta. Casualmente no causa bug visible porque el drop igual funciona, pero si el navegador necesita `preventDefault()` en `dragover` para permitir el drop, en algunos navegadores el drop podría fallar silenciosamente. | **Alto** |
| **Imágenes de Drive como `<img src>`** | Se usa `https://drive.google.com/thumbnail?id=...&sz=w1000`. Este endpoint funciona pero no es una API oficial documentada de Google. Puede dejar de funcionar sin previo aviso. Además, requiere que el archivo tenga permisos de lectura pública, lo cual se fuerza con `setSharing` pero solo para archivos nuevos (los existentes antes del cambio siguen bloqueados). | Medio |

---

## 3. Perspectiva Diseño Gráfico

### Identidad visual

| Token | Valor | Comentario |
|-------|-------|------------|
| Fondo principal | `#151515` | Negro profundo, elegante. Funciona bien para un sitio nocturno/premium. |
| Acento | `#B4F556` | Verde lima vibrante. Contraste excelente contra el fondo oscuro. |
| Card clara | `#F3F3F3` | Blanco suave, buen respiro visual contra el negro. |
| Tipografía display | `Syne` | Geométrica, moderna, con personalidad. Buena elección para títulos scouts. |
| Tipografía body | `Plus Jakarta Sans` | Legible, neutral, profesional. Complementa bien a Syne. |

### Lo que está bien
- **Paleta restringida y coherente**: Solo 3 colores base + 3 colores de categoría (`#C9920A` dorado, `#0A7FC9` azul, `#B4F556` verde). No hay contaminación visual.
- **Glassmorphism sutil**: Los modales usan `backdrop-filter: blur(24px) saturate(1.4)` con fondos semitransparentes. Es moderno sin ser agresivo.
- **Animaciones con propósito**: El `scale(0.85) → scale(1)` al abrir modales con `cubic-bezier(0.34, 1.56, 0.64, 1)` genera un efecto "pop" elástico que se siente vivo. Las `transition` en hover de tarjetas (`translateY(-5px)`) dan sensación de profundidad.
- **Parche scout en galería**: El badge dorado con `⚜` antes del año, borde punteado interior y textura tipo cuero (`linear-gradient #2a1f0e → #3d2c14`) es un detalle gráfico que conecta directamente con la identidad scout. Muy bueno.

### Observaciones gráficas

| Área | Observación |
|------|-------------|
| **Hero image sin fallback** | Si `hero-scout.jpg` no carga, queda un espacio vacío enorme. No hay color de fondo de respaldo ni imagen placeholder. |
| **Correos HTML genéricos** | Los correos de confirmación usan un verde institucional `#2D5A27` que no coincide con la paleta web (`#B4F556` / `#151515`). El diseño del correo es una tabla básica con `Arial` que no refleja la identidad visual premium del sitio. Hay una desconexión de marca entre la web y los correos. |
| **Favicon ausente** | No hay `<link rel="icon">` en el `<head>`. En la pestaña del navegador aparece el ícono genérico. Para un concurso, el logo del grupo como favicon da identidad inmediata. |
| **Meta tags SEO/social** | No hay `<meta name="description">`, ni `og:image`, ni `og:title`. Si alguien comparte el link por WhatsApp o Instagram, aparece solo el título sin imagen ni descripción. Para un concurso que necesita difusión, esto es una oportunidad perdida. |
| **Contraste en `<option>` de selects** | Los `<option style="color: black;">` son un hack que no funciona en Safari/iOS. En esos navegadores, las opciones heredan el color del `<select>` padre (blanco) sobre fondo blanco nativo del SO = texto invisible. |
| **Carrusel sin indicador de posición** | Tanto el carrusel de galería como el de votación no tienen puntos (`dots`) ni contador (`1/4`) que indique cuántas imágenes hay y dónde se encuentra el usuario. |
| **Logo en footer con `style` inline** | El logo del footer tiene `style="width: 90px; margin-bottom: 1rem;"` directamente en el HTML. Debería estar en CSS para mantener la separación de intereses y facilitar cambios responsivos. |

---

## 4. Resumen de Prioridades

### 🔴 Prioridad Alta (Corregir antes de publicar)

1. **Llenar las fechas placeholder** en la card "Fechas Clave" y su modal de detalle.
2. **Corregir el evento `arrastrar-sobre`** → debe ser `dragover` (evento nativo del DOM).
3. **Limitar envío de correo al cambiar voto** — enviar solo en el primer voto o mostrar un mensaje diferente cuando es un cambio.
4. **Actualizar el texto de la card de votaciones** para que refleje que el voto se puede cambiar.

### 🟡 Prioridad Media (Mejorar calidad)

5. Agregar **favicon** con el logo del grupo.
6. Agregar **meta tags** (`description`, `og:image`, `og:title`) para compartir en redes.
7. Rediseñar los **correos HTML** para que coincidan con la identidad visual de la web.
8. Agregar **indicador visual de voto previo** en la galería de cada categoría.
9. Mejorar el **cierre con Escape** para que cierre solo el modal del nivel más alto.
10. Mover el email de sesión a **`localStorage`** en lugar de `sessionStorage` para persistir entre pestañas.

### 🟢 Prioridad Baja (Pulir)

11. Agregar **dots/contador** al carrusel.
12. Reordenar campos del formulario (nombre primero, título después).
13. Eliminar estilos inline restantes del HTML.
14. Agregar un **color de fondo fallback** a la zona del hero.

---

> [!NOTE]
> Este análisis es una radiografía del estado actual. **No se ha modificado ningún archivo.** Cada punto listado es una observación para tu revisión antes de decidir qué implementar.
