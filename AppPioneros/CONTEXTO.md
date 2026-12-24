# CONTEXTO · App Pioneros (Alegre Juventud)

## Resumen y ramas Git
- Web App PWA responsiva (iPhone, Android, Desktop) para el staff de la Avanzada de Pioneros Alegre Juventud.
- Repositorio GitHub: `geographicdiseno/TRABAJOS-IA` (carpeta `AppPioneros/`).
- `main`: respaldo intacto de la versión anterior React + Capacitor.
- `feat/apppioneros-web-pwa-vue3`: versión Web/PWA limpia en Vue 3 desplegada en Netlify (`app-pioneros-aj.netlify.app`).

## Stack y comandos
- Vue 3 (`^3.5.13`), Vite 6 (`^6.2.0`), Bootstrap 5 modular (`reboot`, `grid`, `utilities`), Font Awesome 6 (`@fortawesome/fontawesome-free`), `jsPDF`, Google Maps JS API + Places API (New).
- Comandos: `npm run dev` | `npm run build` | `npm run preview`.
- Variables en `.env` (no commitear; plantilla en `.env.example`): `VITE_APPS_SCRIPT_URL`, `VITE_GOOGLE_MAPS_KEY` (restringida por HTTP Referrer en Google Cloud).

## Estructura clave
- `public/`: `logo.png`, `manifest.json`, `icons/icon-{180,192,512}.png`.
- `backend/code.gs`: API Google Apps Script conectada a Google Sheets + Drive.
- `src/main.js` y `src/styles/theme.css`: sistema visual "Bitácora Estelar" (Indigo `#2E0854`/`#3F1068` + Gold `#FFD700`/`#E6B800`, fuentes `Bricolage Grotesque` + `Manrope`).
- `src/services/api.js`: cliente fetch hacia Apps Script (`Content-Type: text/plain;charset=utf-8` sin `no-cors`; envía `pin` en GET y POST).
- `src/services/googleMaps.js`: cargador singleton async (`callback=` + `importLibrary('maps'|'places')`) y helpers de Places API (New) para Chile (`AutocompleteSuggestion` con `sessionToken`, `fetchFields` Essentials `['formattedAddress', 'location']`, `Place.searchByText`).
- `src/services/pdfProgresion.js`: generador PDF Carta con `jsPDF` para *Seguimiento Consejo* (grupal, datos esenciales) y *Paso a Clan Pumanque* (individual, ficha completa + firmas), descarga móvil/PC y respaldo en 2 carpetas Drive vía `backend/code.gs`.
- `src/stores/useAppStore.js`: estado reactivo global + caché `localStorage` (`app_pioneros_web_v1`), auth PIN, pioner@s, ciclo y UI.
- `src/utils/helpers.js`, `src/utils/image.js` y `src/utils/backNavigation.js`: edad, RUT, tel/mailto/Maps, WhatsApp (en Android Chromium usa `intent://` hacia `com.whatsapp` con fallback a `wa.me`; iOS/PC mantienen `wa.me`), normalización de comunidades, miniaturas Drive, compresión Canvas JPEG y control de botón/gesto Atrás en 3 niveles (capas/modales → directo a Inicio → doble atrás para salir) con reinicio de scroll al tope.
- `src/App.vue` y `src/components/`: `LoginPin.vue`, `DashboardView.vue`, `PionerosView.vue` (visor modal de foto estilo WP Índigo Nocturno con zoom y eliminación múltiple con confirmación), `PioneroFormModal.vue` (autocompletado Places New + mini-mapa Google Maps Calle/Satélite + botones separados Tomar foto/Galería en móvil táctil), `CicloView.vue` (incluye `responsable` en `CICLO_ITEMS_HEADERS` y validación de respuestas API), `ProgresionView.vue` (`referrerpolicy="no-referrer"` en miniaturas Drive), `MapaUnidadView.vue` (Google Maps Calle/Satélite con pines SVG Indigo & Gold vía `OverlayView`, GPS y detalle del pionero).

## Reglas de backend, PIN y fotos
- Autenticación del staff vía `?action=verifyPin&pin=...` y campo `pin` en todas las peticiones (fallback local temporal `2026` o `VITE_STAFF_PIN` si Apps Script es legacy).
- Fotos: compresión cliente con `compressImageToBase64()`, inputs separados en móvil (`capture="environment"` vs galería) y renderizado con `getDriveThumbUrl()` para Safari iOS.
