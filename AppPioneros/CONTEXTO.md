# CONTEXTO · App Pioneros (Alegre Juventud)

## Resumen y ramas Git
- Web App PWA responsiva (iPhone, Android, Desktop) para el staff de la Avanzada de Pioneros Alegre Juventud.
- Repositorio GitHub: `geographicdiseno/TRABAJOS-IA` (carpeta `AppPioneros/`).
- `main`: respaldo intacto de la versión anterior React + Capacitor.
- `feat/apppioneros-web-pwa-vue3`: nueva versión Web/PWA limpia en Vue 3.

## Stack y comandos
- Vue 3 (`^3.5.13`), Vite 6 (`^6.2.0`), Bootstrap 5 modular (solo `reboot`, `grid`, `utilities`), Font Awesome 6 (`@fortawesome/fontawesome-free`), Leaflet (`^1.9.4`).
- Comandos: `npm run dev` | `npm run build` | `npm run preview`.
- Variables en `.env` (no commitear; plantilla en `.env.example`): `VITE_APPS_SCRIPT_URL`, `VITE_GOOGLE_MAPS_KEY`.

## Estructura clave
- `public/`: `logo.png` (256x256), `manifest.json`, `icons/icon-{180,192,512}.png`.
- `backend/code.gs`: API Google Apps Script conectada a Google Sheets + Drive.
- `src/main.js` y `src/styles/theme.css`: sistema visual "Bitácora Estelar" (Indigo `#2E0854`/`#3F1068` + Gold `#FFD700`/`#E6B800`, fuentes `Bricolage Grotesque` + `Manrope`).
- `src/services/api.js`: cliente fetch hacia Apps Script (`Content-Type: text/plain;charset=utf-8` sin `no-cors`; envía `pin` en GET y POST).
- `src/stores/useAppStore.js`: estado reactivo global + caché `localStorage` (`app_pioneros_web_v1`), auth PIN, pioner@s, ciclo y UI.
- `src/utils/helpers.js` y `src/utils/image.js`: edad, RUT, WhatsApp/tel/mailto/Maps, normalización de comunidades, miniaturas Drive y compresión Canvas JPEG.
- `src/App.vue` y `src/components/`: `LoginPin.vue`, `DashboardView.vue`, `PionerosView.vue`, `CicloView.vue`, `ProgresionView.vue`, `MapaUnidadView.vue`.

## Reglas de backend y PIN
- Autenticación del staff vía `?action=verifyPin&pin=...` y campo `pin` en todas las peticiones.
- Fallback local temporal con PIN por defecto `2026` (o `VITE_STAFF_PIN`) mientras no se despliegue el nuevo `backend/code.gs`.
- Fotos: comprimir en cliente con `compressImageToBase64()` y mostrar con `getDriveThumbUrl()` (`drive.google.com/thumbnail?id=...`) para compatibilidad Safari iOS.
