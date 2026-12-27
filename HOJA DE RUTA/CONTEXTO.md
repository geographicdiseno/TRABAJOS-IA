# Contexto del Proyecto — Hoja de Ruta (Alegre Juventud)

- **Propósito:** Aplicación web estática para redactar, previsualizar, descargar y subir a Google Drive las *Hojas de Ruta* de la Avanzada Alegre Juventud (Grupo Santa Isabel de Hungría).
- **Stack:** HTML5, CSS3 (Custom Properties + Grid/Flexbox responsive mobile-first), Vanilla JS, `pdfmake 0.2.12` (PDF vectorial en cliente), `pdf.js 3.11.174` (vista previa multi-página), Google Apps Script (`doPost`) para guardado en Drive.

## Archivos Clave
- `index.html`: Estructura semántica responsive (`viewport=device-width`), favicon oficial, cabecera equilibrada, barra de acciones, fecha híbrida (texto libre + calendario nativo), modal de vista previa y overlay de carga con escudo.
- `style.css`: Tokens de diseño institucional (`#2E0854`, `#EDE2F8`, `#F6F3FA`, `#E6B800`), grillas adaptativas (`Desktop >768px`, `Tablet ≤768px`, `Móvil ≤640px/≤480px`), higiene táctil (`mobile-native`) y `@media print`.
- `app.js`: Generación PDF vectorial (`pdfmake` con fuente local `Lexend`, recuadros y pastillas redondeadas), vista previa (`pdf.js`), lista dinámica de materiales, autoguardado en `localStorage`, reinicio automático tras envío exitoso a Drive y subida verificada a Google Apps Script (sin `no-cors`).
- `assets/logo.png` y `assets/fonts/Lexend-*.ttf`: Escudo oficial (cabecera, favicon, loader y PDF) y tipografía `Lexend` incrustada en el PDF.
- `backend/Code.gs`: Código de referencia para desplegar en Google Apps Script con respuesta JSON verificable `{ ok, id, name, url }`.

## Decisiones Vigentes
- PDF 100% vectorial en cliente (`pdfmake` + `Lexend`), evitando `html2canvas` para impedir cortes de texto y texto angosto desde celulares.
- Los materiales vacíos se omiten automáticamente en el PDF.
- Al confirmar guardado en Google Drive, el formulario se reinicia limpio (conservando Grupo y Unidad) y borra el borrador local (`hoja_ruta_alegre_juventud_v2`).
- Producción en Netlify: sitio `hoja-de-ruta-aj` (`https://hoja-de-ruta-aj.netlify.app`).
