# CONTEXTO — Documentos Campamento (Grupo Guías y Scouts Santa Isabel de Hungría)

## Estructura del Repositorio
- `frontend/`: Aplicación oficial Vue 3 (autorización + ficha médica 4 hojas + vista previa + botón **Enviar PDF**).
- `backend/`: Puente Netlify (`netlify/functions/submit.mts`), validación/sanitización (`shared/`) y scripts Google Apps Script (`apps-script/SetupCamver2027.gs`, `apps-script/Code.gs`) para `santaisabeldehungria2020@gmail.com`.
- `netlify.toml` + `frontend/netlify/functions/submit.mts`: Despliegue unificado (`base = "frontend"`, `publish = "dist"`, ruta API `/.netlify/functions/submit`).
- `legacy-react/`: Respaldo intacto de la versión React original (no modificar).

## Stack Exacto
- `frontend/`: Vue `3.5`, Pinia `4`, Bootstrap `5.3.9`, Font Awesome `7.3.1`, jsPDF `4`, `pdf-lib`, `pdfjs-dist`, Vite `8`, TS `5.8`, Vitest `5` + `happy-dom`.
- `backend/`: TypeScript + Netlify Function ESM + Google Apps Script (`DriveApp`, `SpreadsheetApp`, `GmailApp`, `LockService`).

## Flujo y Reglas Vigentes
- **Autorización (`AuthorizationForm.vue`):** incluye `correoApoderado` obligatorio y desplegable `unidadBeneficiario` con las 6 unidades oficiales (`MANADA`, `GOLONDRINAS`, `COMPAÑÍA`, `TROPA`, `AVANZADA`, `CLAN`), sincronizados a Ficha Médica Hoja 1 y PDF.
- **Vista previa y envío (`BookPreview.vue` + `submissionService.ts`):** sin botón **Imprimir** ni descarga redundante; **Enviar PDF** valida, genera el PDF (con fragmentación automática si supera ~3.15 MB), sube al backend, descarga respaldo local `GSIH-0001_Nombre_Apellido.pdf`, muestra `"Recibidos los documentos GSIH-Nombre y Apellido"` (sin palabra "folio" ni número) y limpia el borrador local tras confirmar.
- **Duplicados por RUT:** diálogo modal para elegir **Reemplazar archivo anterior** o **Guardar como nueva versión** (`-v2`).
- **Privacidad y correo (`Code.gs`):** PDF privado en `CAMVER 2027/<UNIDAD>`; planilla `CAMVER 2027 - Base de Datos GSIH` registra solo `Alerta médica: Sí/No` (sin detalles médicos) y sanitiza fórmulas (`=`, `+`, `-`, `@`). Correo institucional enviado con banner del color de la unidad (`Config_Unidades`), escudo inline y CC visible a la unidad.

## Comandos
- Frontend (`cd frontend`): `npm run dev` · `npm run typecheck` · `npm run test` · `npm run build`
- Backend (`cd backend`): `npm run typecheck` · `npm run test` (usa herramientas instaladas en `frontend/node_modules`)
