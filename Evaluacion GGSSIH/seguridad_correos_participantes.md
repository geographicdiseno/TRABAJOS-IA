# Seguridad y Privacidad de Correos Electrónicos — Evaluación GGSSIH

> **Propósito:** Documento de referencia técnica para recordar qué riesgos de exposición de datos existen en el flujo actual de correos de participantes y cómo mitigarlos o diagnosticarlos si surge algún problema en el futuro.  
> **Ubicación:** Mantener este archivo en la raíz del proyecto (fuera de `netlify_deploy/` para que no se publique en el sitio estático).

---

## 1. Estado Actual: ¿Dónde quedan expuestos los correos?

Actualmente, la aplicación web estática ([index.html](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/index.html)) se comunica directamente desde el navegador del usuario con el Web App de Google Apps Script ([codigo_apps_script.js](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/codigo_apps_script.js)), el cual está publicado con acceso **"Cualquier persona"**.

Eso genera **tres puntos de exposición**:

| # | Punto del flujo | Archivo y ubicación exacta | Qué ocurre hoy | Riesgo práctico |
|---|-----------------|----------------------------|----------------|-----------------|
| 1 | **Descarga pública del directorio completo (`GET`)** | [`doGet(e)`](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/codigo_apps_script.js#L136-L180) (líneas 163–168) | Al abrir la página, el script responde un JSON público con `{ nombre, correo, cargo, unidad }` de todos los registros de la hoja de cálculo. | Cualquier persona que conozca la URL de Netlify o del Apps Script (o abra *DevTools → Network*) puede obtener la lista completa de correos personales del grupo. |
| 2 | **Persistencia en el navegador (`localStorage`)** | [`FormularioIdentificacion.js`](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/javascript/componentes/FormularioIdentificacion.js#L258-L278) (`mounted()`, líneas 261 y 273) | La lista descargada (incluidos los correos) se guarda en `localStorage` bajo la clave `listaNombresGS`. | Si se usa un computador, tablet o celular compartido, los nombres y correos quedan guardados en el dispositivo incluso después de cerrar la pestaña. |
| 3 | **Destinatario enviado desde el cliente (`POST`)** | [`aplicacion-principal.js`](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/javascript/aplicacion-principal.js#L294-L359) y [`doPost(e)`](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/codigo_apps_script.js#L105-L133) | El frontend envía `correo` dentro de `payload` y `procesarEnvioPDF()` confía directamente en ese valor para llamar a `MailApp.sendEmail()`. | Un tercero podría enviar peticiones `POST` modificadas contra la URL del script para enviar correos a direcciones arbitrarias usando tu cuota diaria de Gmail (`MailApp`, 100 destinatarios/día en cuentas `@gmail.com`). |

---

## 2. Cómo Funciona el Flujo Hoy (Mapa Rápido)

```text
[Google Sheet] ──(doGet sin filtro)──► [Navegador: localStorage 'listaNombresGS' + input correo]
                                                        │
[Correo enviado] ◄──(MailApp)── [doPost confía en payload.correo] ◄──(POST FormData)──┘
```

- En [`FormularioIdentificacion.js`](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/javascript/componentes/FormularioIdentificacion.js#L432-L437), `aplicarMapeos(personaEncontrada)` copia `personaEncontrada.correo` al campo visible `#input-correo-evaluado` (líneas 81–90).
- En [`aplicacion-principal.js`](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/javascript/aplicacion-principal.js#L210-L219), `enviarPDFPorCorreo()` valida el formato del correo, arma `payloadPreparado.value` (líneas 294–300) y `confirmarEnvioCorreo()` lo envía mediante `fetch()` con `credentials: "omit"` (líneas 340–359).

---

## 3. Estrategias de Solución (Para Implementar a Futuro)

### Opción A — Resolución de correo 100% en el servidor (sin cambiar la experiencia de uso)

La idea central es que **los correos reales nunca salgan de Google Apps Script hacia el navegador**.

1. **En `doGet(e)` ([codigo_apps_script.js](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/codigo_apps_script.js#L136-L180)):**
   - Eliminar `persona.correo = ...` del JSON de salida.
   - Devolver solo `{ nombre, cargo, unidad }` y, opcionalmente, un indicador booleano o versión enmascarada (ejemplo: `tieneCorreo: true`, `correoEnmascarado: "cr***@gmail.com"`).
2. **En `FormularioIdentificacion.js` y `index.html`:**
   - Dejar de guardar correos reales en `localStorage` (`listaNombresGS`).
   - En lugar de mostrar el correo completo en el input, mostrar el estado (`"Correo institucional/registrado verificado"` o la versión enmascarada) y permitir escribir un correo manual **únicamente** si la persona no tiene correo en la planilla (o si es un evaluado externo no listado).
3. **En `procesarEnvioPDF(payload)` ([codigo_apps_script.js](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/codigo_apps_script.js#L19-L102)):**
   - Buscar en la Google Sheet la fila correspondiente a `payload.nombreEvaluado` y tomar el correo real **directamente desde la Sheet en el servidor**.
   - Si no existe coincidencia y no se permite envío libre, rechazar la solicitud con `{ ok: false, error: "..." }`.

**Qué resuelve:**
- Elimina los puntos **1**, **2** y **3** (nadie puede extraer los correos reales desde la web ni redirigir envíos hacia correos ajenos arbitrarios).

---

### Opción B — Opción A + PIN o clave de equipo evaluador

Además de resolver los correos en el servidor:

1. Definir una clave o PIN del equipo evaluador dentro de `codigo_apps_script.js` (idealmente guardada en `PropertiesService.getScriptProperties()` en Apps Script en lugar de dejarla escrita en el HTML).
2. Exigir ese código en `doGet(e)` y `doPost(e)` antes de devolver nombres o procesar envíos de PDF.
3. En el frontend, pedir el código una vez por sesión (`sessionStorage`, que se borra al cerrar la pestaña, en vez de `localStorage`).

**Qué agrega frente a la Opción A:**
- Impide que cualquier persona externa en internet que descubra la URL del formulario pueda listar nombres/cargos del grupo o gastar la cuota diaria de `MailApp`.

---

## 4. Guía Rápida de Diagnóstico y Recordatorios

Si en el futuro ocurre algún problema relacionado con la lista de participantes o privacidad al aplicar cambios:

1. **Los navegadores antiguos aún muestran correos en el caché local:**
   - `localStorage` persiste entre recargas aunque se actualice el código. Si se cambia el formato de `doGet(e)`, cambiar el nombre de la clave (por ejemplo, de `listaNombresGS` a `listaNombresGS_v2`) o ejecutar `localStorage.removeItem('listaNombresGS')` al iniciar para purgar copias previas con correos.
2. **El cambio en `codigo_apps_script.js` no se refleja en la web:**
   - Guardar en el editor de Apps Script **no actualiza** la URL `/exec`. Siempre hay que publicar mediante **Implementar → Gestionar implementaciones → Editar (lápiz) → Versión: Nueva versión → Implementar**.
3. **El cambio en el frontend no se ve en producción:**
   - Incrementar el sufijo `?v=...` de los `<script>` en [index.html](file:///c:/Users/user/Desktop/Evaluacion%20GGSSIH/index.html#L504-L511), copiar los cambios hacia `netlify_deploy/` y volver a desplegar en Netlify.
4. **Revisión de cuota y errores en Google:**
   - En el editor de Google Apps Script → menú **Ejecuciones (Executions)** se ven todas las llamadas `doGet` y `doPost` con su estado y logs (`console.error`).
   - Recuerda el límite de `MailApp`: en cuentas `@gmail.com` estándar es de **100 destinatarios por día** (cada evaluación con `to` + `bcc` distinto consume 2 destinatarios = máximo ~50 evaluaciones/día).
5. **No subir este archivo a Netlify:**
   - Verificar antes de desplegar que solo se publique la carpeta `netlify_deploy/`, manteniendo `codigo_apps_script.js` y este documento únicamente en la raíz local.
