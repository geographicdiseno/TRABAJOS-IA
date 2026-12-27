# CONTEXTO · App Pioneros (Alegre Juventud)

## Resumen y ramas Git
- Web App PWA responsiva (iPhone, Android, Desktop) con roles `Staff` y `Beneficiario` para la Avanzada de Pioneros Alegre Juventud.
- Repositorio GitHub: `geographicdiseno/TRABAJOS-IA` (carpeta `AppPioneros/`).
- `main`: respaldo intacto de la versión anterior React + Capacitor.
- `feat/apppioneros-web-pwa-vue3`: versión Web/PWA limpia en Vue 3 desplegada en Netlify (`app-pioneros-aj.netlify.app`).

## Stack y comandos
- Vue 3 (`^3.5.13`), Vite 6 (`^6.2.0`), Bootstrap 5 modular (`reboot`, `grid`, `utilities`), Font Awesome 6 (`@fortawesome/fontawesome-free`), `jsPDF`, Google Maps JS API + Places API (New).
- Comandos: `npm run dev` | `npm run build` | `npm run preview`.
- Variables en `.env` (no commitear; plantilla en `.env.example`): `VITE_APPS_SCRIPT_URL`, `VITE_GOOGLE_MAPS_KEY` (restringida por HTTP Referrer en Google Cloud).

## Estructura clave
- `public/`: `logo.png`, `manifest.json`, `icons/icon-{180,192,512}.png`.
- `backend/code.gs` (v3.0.0): API Google Apps Script con Google Sheets + Drive, auth dual `Staff`/`Beneficiario`, filtrado estricto por rol y `publicId` opaco (`pio_<hash>`).
- Hojas/columnas nuevas: hoja `Accesos` (`rut`, `nombre`, `pin`, `activo`, `actualizado`), `Progresion` (`bitacora`, `bitacora_fecha`) y `Ciclo` (`desarrollo`, `desarrollo_autor`, `evaluacion`).
- `src/main.js` y `src/styles/theme.css`: sistema visual "Bitácora Estelar" (Indigo `#2E0854`/`#3F1068` + Gold `#FFD700`/`#E6B800`, fuentes `Bricolage Grotesque` + `Manrope`).
- `src/services/api.js`: cliente fetch hacia Apps Script (`Content-Type: text/plain;charset=utf-8` sin `no-cors`; envía credenciales `auth` por rol en GET y POST).
- `src/services/googleMaps.js`: cargador singleton async (`callback=` + `importLibrary('maps'|'places')`) y helpers de Places API (New) para Chile (`AutocompleteSuggestion` con `sessionToken`, `fetchFields` Essentials `['formattedAddress', 'location']`, `Place.searchByText`).
- `src/services/pdfProgresion.js`: generador PDF Carta con `jsPDF` para *Seguimiento Consejo* y *Paso a Clan Pumanque* (incluye Observaciones del Staff y Bitácora Personal del beneficiario sin cortar firmas) con respaldo en Drive vía `backend/code.gs`.
- `src/stores/useAppStore.js`: estado reactivo global + caché `localStorage` (`app_pioneros_web_v1` y `app_pioneros_bitacora_seen_v1`), auth dual, pioner@s, ciclo y gestión de PINes.
- `src/utils/helpers.js`, `src/utils/image.js` y `src/utils/backNavigation.js`: edad, RUT, tel/mailto/Maps, WhatsApp (`intent://` en Android Chromium con fallback `wa.me`), normalización de comunidades, miniaturas Drive, compresión Canvas JPEG y Atrás en 3 niveles.
- `src/App.vue` y `src/components/`: `LoginPin.vue` (selector `Soy Pioner@` / `Equipo Staff`), `ChangeOwnPinModal.vue`, `AccesosPinModal.vue`, `DashboardView.vue` (bienvenida + atajo a Bitácora), `PionerosView.vue` (solo lectura sin RUT ajeno para beneficiarios; gestión PINes para Staff), `PioneroFormModal.vue`, `CicloView.vue` (Desarrollo colaborativo, Evaluación por aportes y filtro `Mis responsabilidades`), `ProgresionView.vue` (Bitácora Personal + aviso dorado de apuntes nuevos para Staff) y `MapaUnidadView.vue` (claves `publicId`).

## Reglas de backend, PIN y privacidad
- `Staff`: acceso total con PIN de staff (`verifyPin`, fallback local temporal `2026` o `VITE_STAFF_PIN` solo si el script es legacy) + lectura de Bitácora Personal y administración de hoja `Accesos`.
- `Beneficiario`: selector público `getLoginRoster` + PIN individual validado en `Accesos` (`verifyBeneficiarioPin`). El backend jamás entrega `comentario` del Staff ni `rut`/`bitacora` ajenos; solo permite `appendBitacora` propia, `updateCicloBeneficiario` (solo `desarrollo`/`evaluacion`) y `changeOwnPin`.
- Fotos: compresión cliente con `compressImageToBase64()`, inputs separados en móvil y `getDriveThumbUrl()` (`referrerpolicy="no-referrer"`).
