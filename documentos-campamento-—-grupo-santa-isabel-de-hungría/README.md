# Documentos de Campamento — Grupo Guías y Scouts Santa Isabel de Hungría

Aplicación web oficial para completar y enviar la **Autorización de Campamento** y la **Ficha Médica (4 hojas)** con vista previa paginada, generación de PDF Carta, respaldo local automático, almacenamiento privado por unidad en Google Drive, registro en Google Sheets y confirmación por correo institucional con banner de unidad.

## Estructura del proyecto

```text
.
├── frontend/          # Aplicación oficial en Vue 3 + Pinia + Bootstrap 5 + jsPDF / pdf-lib
├── backend/           # Puente Netlify Function, validaciones compartidas y scripts de Google Apps Script
├── legacy-react/      # Respaldo histórico de la primera versión en React (sin uso en producción)
├── netlify.toml       # Configuración de despliegue unificado en Netlify
├── CONTEXTO.md        # Mapa técnico rápido del proyecto
└── README.md
```

## Desarrollo y pruebas

### Frontend (`cd frontend`)
```bash
npm install
npm run dev        # Servidor local Vite (:5173)
npm run typecheck  # Verificación TypeScript (vue-tsc)
npm run test       # Suite Vitest
npm run build      # Compilación de producción
```

### Backend (`cd backend`)
```bash
npm run typecheck  # Verificación TypeScript
npm run test       # Suite Vitest (validación, sanitización y puente Netlify)
```

Consulta [backend/README.md](backend/README.md) para la guía de despliegue en Google Apps Script y variables de entorno en Netlify.
