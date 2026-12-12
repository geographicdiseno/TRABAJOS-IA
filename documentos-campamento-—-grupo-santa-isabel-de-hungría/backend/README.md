# Backend CAMVER 2027 — Grupo Guías y Scouts Santa Isabel de Hungría

Arquitectura puente en dos saltos para cuidar la seguridad, los datos médicos y el consumo de créditos en Netlify Free:

`Frontend (Vue 3)` → `Netlify Function (/.netlify/functions/submit)` → `Google Apps Script (santaisabeldehungria2020@gmail.com)` → `Google Drive (CAMVER 2027) + Google Sheets + Gmail`

## Archivos principales
- `apps-script/SetupCamver2027.gs`: script idempotente de 1 clic que crea la carpeta privada `CAMVER 2027`, las 6 subcarpetas privadas, la planilla `CAMVER 2027 - Base de Datos GSIH` y la clave secreta `CAMVER_SHARED_SECRET`.
- `apps-script/Code.gs`: receptor Web App (`doPost`) que asigna el código interno (`GSIH-0001`), guarda el PDF privado en la subcarpeta de la unidad, maneja duplicados por RUT (`Reemplazar` vs `Nueva versión`), escribe en `Inscripciones` con `Alerta médica: Sí / No` (sin diagnósticos detallados) y envía el correo con banner del color de la unidad, escudo y CC visible a la unidad.
- `netlify/functions/submit.mts` (enlazado desde `frontend/netlify/functions/submit.mts`): valida payload/RUT/correo/`%PDF-`, oculta `CAMVER_SHARED_SECRET` y reenvía hacia Apps Script.
- `shared/`: validación y sanitización anti-fórmulas de Google Sheets (`=`, `+`, `-`, `@`).

## Puesta en marcha (pasos finales del usuario)
1. En `https://script.google.com` (iniciado como `santaisabeldehungria2020@gmail.com`), abre tu proyecto **Backend CAMVER 2027 - GSIH**.
2. Actualiza `SetupCamver2027.gs` con los correos guardados (o pégalos directo en la pestaña `Config_Unidades` de la planilla) y agrega un archivo `Code.gs` pegando el contenido de `backend/apps-script/Code.gs`.
3. En **Configuración del proyecto -> Propiedades del script**, copia el valor de `CAMVER_SHARED_SECRET`.
4. Pulsa **Implementar -> Nueva implementación -> Aplicación web**:
   - **Ejecutar como:** Yo (`santaisabeldehungria2020@gmail.com`)
   - **Quién tiene acceso:** `Cualquier usuario`
   - Copia la URL terminada en `/exec`.
5. En Netlify (**Project configuration -> Environment variables**, scope **Functions**), crea:
   - `CAMVER_APPS_SCRIPT_URL` = tu URL `/exec`
   - `CAMVER_SHARED_SECRET` = la clave secreta copiada de Apps Script
6. Publica **1 sola vez** a producción para ahorrar créditos.

## Comandos (`cd backend`)
- Prerrequisito: tener instaladas las dependencias en `frontend/` (`cd frontend && npm install`).
- `npm run typecheck`: verificación estricta TypeScript.
- `npm run test`: suite de validación, sanitización y puente Netlify.
