/**
 * Backend en Google Apps Script para el Concurso Insignia
 * 
 * Funciones:
 * - Recibir propuestas de diseño y guardarlas en subcarpetas por categoría.
 * - Registrar propuestas en Google Sheets (con Título).
 * - Recibir votos en Google Sheets (Voto estricto, 1 por correo por categoría).
 * - Actualizar contabilidad de votos en la pestaña "Resumen Votos".
 * - Enviar correos de confirmación en formato HTML con lenguaje Scout.
 */

const FOLDER_ID = "1ojaK3dOd7FhHiylIEcAwWbiGiQMh1JVx";
const SPREADSHEET_ID = "11se12AhyPSDo81GWSx1PHK2Vg0N5MvtjAv65LKwr_fE";

// Clave Secreta de Cloudflare Turnstile (dejar vacía para permitir bypass en desarrollo local)
const TURNSTILE_SECRET_KEY = "0x4AAAAAAFh4cBkyeBTZO4Qxproe2ugXph8";

// PIN de acceso para visualizar el panel web estadisticas.html (cámbialo si lo deseas)
const STATS_PIN = "CAMVER2027";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const data = JSON.parse(e.postData.contents);
    let result = {};

    // Validación anti-bot Turnstile (si está configurada la llave secreta)
    if (TURNSTILE_SECRET_KEY && TURNSTILE_SECRET_KEY.trim() !== "") {
      if (data.action === "submit_vote" || data.action === "submit_design") {
        const token = (data.turnstileToken || "").trim();
        if (!token) {
          throw new Error("No se recibió el token de seguridad del navegador. Por favor recarga la página e intenta de nuevo.");
        }
        const verifyResult = verifyTurnstile(token);
        if (!verifyResult.success) {
          throw new Error("Verificación de seguridad rechazada por Cloudflare (" + verifyResult.reason + "). Verifica que la Secret Key coincida con la Site Key.");
        }
      }
    }

    // Validación de formato de email en el backend
    if (data.email && !isValidEmail(data.email)) {
      throw new Error("El correo proporcionado no tiene un formato válido.");
    }

    if (data.action === "submit_design") {
      // Validar email del contacto también
      if (data.contacto && !isValidEmail(data.contacto)) {
        throw new Error("El correo de contacto no tiene un formato válido.");
      }
      result = handleDesignSubmission(data);
    } else if (data.action === "submit_vote") {
      if (!data.email) {
        throw new Error("Se requiere un correo válido para votar.");
      }
      result = handleVote(data);
    } else if (data.action === "get_designs") {
      result = handleGetDesigns();
    } else if (data.action === "track_event") {
      result = handleTrackEvent(data);
    } else if (data.action === "get_stats") {
      result = handleGetStats(data);
    } else {
      throw new Error("Acción no reconocida.");
    }

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);

  } finally {
    lock.releaseLock();
  }
}

// Validación estricta de formato email
function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return re.test(String(email).trim());
}

// ── Verificación Anti-Bot (Cloudflare Turnstile) ──
function verifyTurnstile(token) {
  if (!TURNSTILE_SECRET_KEY || TURNSTILE_SECRET_KEY.trim() === "") {
    return { success: true, reason: "bypass" }; // Bypass seguro si aún no se configura la clave
  }
  if (!token) {
    return { success: false, reason: "token_vacio" };
  }
  try {
    const url = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
    const payload = {
      secret: TURNSTILE_SECRET_KEY.trim(),
      response: token.trim()
    };
    const options = {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    const res = UrlFetchApp.fetch(url, options);
    const json = JSON.parse(res.getContentText());
    if (json.success === true) {
      return { success: true };
    } else {
      const errorCodes = (json["error-codes"] || []).join(", ");
      console.error("Cloudflare Turnstile rechazó el token: " + errorCodes);
      return { success: false, reason: errorCodes || "rechazado_por_cloudflare" };
    }
  } catch (err) {
    console.error("Error al validar Turnstile: " + err.toString());
    return { success: false, reason: "error_de_conexion: " + err.message };
  }
}

// Función para forzar la ventana de autorización OAuth en Google Apps Script
function autorizarPermisosTurnstile() {
  // Llamada directa sin try/catch para obligar a Google a pedir autorización
  UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "post",
    payload: { secret: "test", response: "test" },
    muteHttpExceptions: true
  });
  Logger.log("¡Permisos de UrlFetchApp concedidos con éxito!");
}

// ── Manejo de Subida de Diseño ──
function handleDesignSubmission(data) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName("Propuestas");
  
  // Validación estricta: No permitir nombres de insignias duplicados ni similares
  if (sheet && data.titulo && sheet.getLastRow() > 1) {
    const values = sheet.getDataRange().getValues();
    // Normalizamos: quitamos todo lo que no sea letra o número (incluyendo espacios, comillas, símbolos) y pasamos a minúsculas
    const normalizar = (str) => String(str).toLowerCase().replace(/[^a-z0-9áéíóúüñ]/g, '');
    const tituloBuscado = normalizar(data.titulo);
    
    for (let i = 1; i < values.length; i++) {
      if (normalizar(values[i][5]) === tituloBuscado) {
        throw new Error("Ya existe una insignia llamada muy parecido a '" + data.titulo + "'. Por favor, elige un nombre más original para no confundir a los votantes.");
      }
    }
  }

  const categoria = data.categoria || "Sin_Categoria";
  const folder = getOrCreateSubfolder(FOLDER_ID, categoria);

  let fileUrl = "";
  let fileName = "";

  if (data.file && data.file.base64) {
    const decodedBytes = Utilities.base64Decode(data.file.base64);
    const blob = Utilities.newBlob(decodedBytes, data.file.mimeType, data.file.name);
    const file = folder.createFile(blob);
    // Forzamos el permiso público en el archivo para que el navegador pueda cargarlo
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    fileUrl = file.getUrl();
    fileName = file.getName();
  }

  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName("Propuestas");
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Fecha",
      "Categoría",
      "Nombre Completo",
      "Rama / Unidad",
      "Contacto / Email",
      "Título del Diseño",
      "Nombre Archivo",
      "Enlace al Archivo"
    ]);
  }

  sheet.appendRow([
    new Date(),
    categoria,
    data.nombre || "",
    data.unidad || "",
    data.contacto || "",
    data.titulo || "",
    fileName,
    fileUrl
  ]);

  if (data.contacto) {
    sendDesignEmail(data.contacto, data.nombre, data.titulo);
  }

  return {
    status: "success",
    message: "Propuesta registrada exitosamente",
    fileUrl: fileUrl
  };
}

// ── Manejo de Votaciones ──
function handleVote(data) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName("Votos");
  
  if (!sheet) {
    sheet = ss.insertSheet("Votos");
    sheet.appendRow(["Fecha", "Email", "Categoría", "Insignia"]);
  }

  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  let existingVoteRow = -1;
  let oldImageId = null;

  // Buscar si ya existe un voto de este correo en esta categoría
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] === data.email && values[i][2] === data.categoria) {
      existingVoteRow = i + 1; // getRange es 1-indexed
      oldImageId = values[i][3];
      break;
    }
  }

  // Comprobar si el usuario tiene algún voto registrado previamente en CUALQUIER categoría
  let isFirstVoteOverall = true;
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] === data.email) {
      isFirstVoteOverall = false;
      break;
    }
  }

  if (existingVoteRow !== -1) {
    // Si está intentando votar exactamente por la misma insignia de nuevo, lo ignoramos para ahorrar proceso
    if (oldImageId === data.imageId) {
      return { status: "success", message: "Tu voto por este diseño ya estaba registrado." };
    }
    // Si cambia el voto, actualizamos la fila en la hoja de Votos
    sheet.getRange(existingVoteRow, 4).setValue(data.imageId);
    sheet.getRange(existingVoteRow, 1).setValue(new Date());
  } else {
    // Si es un voto nuevo, lo añadimos
    sheet.appendRow([new Date(), data.email, data.categoria, data.imageId]);
  }
  
  // Contabilidad automática de votos
  if (oldImageId) {
    updateVoteCount(ss, oldImageId, data.categoria, -1);
  }
  updateVoteCount(ss, data.imageId, data.categoria, 1);

  // Enviar un ÚNICO correo informativo en la PRIMERA votación que realiza el usuario en toda la plataforma
  if (data.email && isFirstVoteOverall) {
    sendFirstVoteWelcomeEmail(data.email, data.categoria);
  }

  const esNuevo = existingVoteRow === -1;
  return {
    status: "success",
    message: esNuevo ? "Voto registrado exitosamente" : "Tu voto fue actualizado a '" + data.imageId + "'."
  };
}

function updateVoteCount(ss, imageId, categoria, delta) {
  let sheet = ss.getSheetByName("Resumen Votos");
  if (!sheet) {
    sheet = ss.insertSheet("Resumen Votos");
    sheet.appendRow(["Insignia", "Categoría", "Total Votos"]);
  }
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  let found = false;
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === imageId) {
      const currentVotes = Number(values[i][2]) || 0;
      sheet.getRange(i + 1, 3).setValue(Math.max(0, currentVotes + delta));
      found = true;
      break;
    }
  }
  
  if (!found && delta > 0) {
    sheet.appendRow([imageId, categoria, delta]);
  }
}

// ── Utilidades de Drive ──
function getOrCreateSubfolder(parentFolderId, folderName) {
  const parentFolder = DriveApp.getFolderById(parentFolderId);
  const folders = parentFolder.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return parentFolder.createFolder(folderName);
  }
}

// ── Correos ──
function sendDesignEmail(email, nombre, titulo) {
  const subject = "Concurso Insignia - ¡Propuesta Recibida!";
  const htmlBody = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: auto; background-color: #151515; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1e1e1e 0%, #2a2a2a 100%); padding: 30px; text-align: center; border-bottom: 3px solid #B4F556;">
        <h2 style="color: #F8F8F8; margin: 0 0 5px 0; font-size: 1.4rem;">¡Hermano Scout ${nombre || ""}!</h2>
        <p style="color: #B4F556; margin: 0; font-size: 0.9rem; font-weight: 600;">Propuesta Recibida</p>
      </div>
      <div style="padding: 25px 30px; color: #ccc; line-height: 1.6;">
        <p style="margin: 0 0 15px 0;">Hemos recibido correctamente tu propuesta <strong style="color: #B4F556;">"${titulo || 'Insignia'}"</strong> para el Concurso Insignia del Campamento 2027.</p>
        <p style="margin: 0 0 15px 0;">Agradecemos tu espíritu de servicio y tu talento al participar de esta iniciativa que quedará en la historia de nuestro campamento.</p>
        <p style="margin: 0 0 15px 0;">¡Te deseamos buena caza en las votaciones!</p>
      </div>
      <div style="background: #1a1a1a; padding: 20px 30px; text-align: center; border-top: 1px solid #333;">
        <p style="color: #888; font-size: 0.85rem; margin: 0;"><em>Siempre Listo,</em></p>
        <p style="color: #F8F8F8; font-weight: 700; margin: 5px 0 0 0;">Grupo Santa Isabel de Hungría</p>
      </div>
    </div>
  `;
  try {
    MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
  } catch(e) {
    console.error("Error al enviar correo de diseño a " + email + ": " + e.toString());
  }
}

function sendFirstVoteWelcomeEmail(email, categoria) {
  let catName = categoria;
  if (categoria === 'innato') catName = 'A MANO';
  if (categoria === 'digital') catName = 'Talento Digital';
  if (categoria === 'ia') catName = 'Talento IA';

  const subject = "Concurso Insignia CAMVER 2027 - ¡Tu participación ha comenzado!";
  const htmlBody = `
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: auto; background-color: #151515; border-radius: 16px; overflow: hidden; border: 1px solid #282828;">
      <div style="background: linear-gradient(135deg, #1e1e1e 0%, #252525 100%); padding: 32px 30px; text-align: center; border-bottom: 3px solid #B4F556;">
        <span style="display: inline-block; background: rgba(180, 245, 86, 0.15); color: #B4F556; border: 1px solid rgba(180, 245, 86, 0.4); font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 4px 12px; border-radius: 20px; margin-bottom: 12px;">Concurso Insignia CAMVER 2027</span>
        <h2 style="color: #F8F8F8; margin: 0 0 6px 0; font-size: 1.45rem; font-weight: 800;">¡Tu primer voto fue registrado!</h2>
        <p style="color: #A0A0A0; margin: 0; font-size: 0.9rem;">Categoría inicial: <strong style="color: #B4F556;">${catName}</strong></p>
      </div>

      <div style="padding: 28px 30px; color: #D0D0D0; line-height: 1.6; font-size: 0.95rem;">
        <p style="margin: 0 0 16px 0;">¡Buena Caza! Hemos contabilizado exitosamente tu primer voto en la plataforma oficial del concurso para la insignia de campamento.</p>
        
        <div style="background: #1c1c1c; border: 1px solid #333; border-left: 4px solid #B4F556; border-radius: 10px; padding: 18px 20px; margin: 20px 0;">
          <h4 style="color: #F8F8F8; margin: 0 0 12px 0; font-size: 1rem; font-weight: 700;">Reglas oficiales de votación:</h4>
          <ul style="margin: 0; padding-left: 20px; color: #C5C5C5; font-size: 0.88rem; line-height: 1.65;">
            <li style="margin-bottom: 8px;"><strong style="color: #F8F8F8;">1 voto por categoría:</strong> Tu correo tiene derecho a 1 voto activo en cada una de las 3 categorías (<em>A MANO</em>, <em>Talento Digital</em> y <em>Talento IA</em>).</li>
            <li style="margin-bottom: 8px;"><strong style="color: #F8F8F8;">Libertad de cambio:</strong> Puedes reingresar a la plataforma web y modificar tu voto en cualquier momento antes del cierre del concurso (18 de diciembre, 23:59 hrs).</li>
            <li style="margin-bottom: 8px;"><strong style="color: #B4F556;">Reemplazo automático:</strong> Si votas por otro diseño dentro de una misma categoría, tu nueva elección <strong>reemplaza de inmediato a la anterior dejando sin efecto el voto previo</strong>. Esta regla aplica de forma independiente en las 3 categorías.</li>
            <li><strong style="color: #F8F8F8;">Único correo informativo:</strong> Para evitar spam y no saturar tu bandeja, <strong>este es el único correo de confirmación que recibirás</strong> por tus votos. Cualquier cambio posterior se actualizará y confirmará en tiempo real en la pantalla de la web.</li>
          </ul>
        </div>

        <p style="margin: 18px 0 0 0; color: #9A9A9A; font-size: 0.88rem;">Gracias por participar con tu criterio y construir la historia de nuestro campamento.</p>
      </div>

      <div style="background: #181818; padding: 22px 30px; text-align: center; border-top: 1px solid #282828;">
        <p style="color: #888; font-size: 0.85rem; margin: 0;"><em>Siempre Listos Para Servir,</em></p>
        <p style="color: #F8F8F8; font-weight: 700; margin: 6px 0 0 0; font-size: 0.95rem;">Grupo Guías y Scouts Santa Isabel de Hungría</p>
      </div>
    </div>
  `;
  try {
    MailApp.sendEmail({ to: email, subject: subject, htmlBody: htmlBody });
  } catch(e) {
    console.error("Error al enviar correo de bienvenida a " + email + ": " + e.toString());
  }
}

// ── Obtener Diseños para Votación ──
function handleGetDesigns() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName("Propuestas");
  
  let designs = {
    innato: [],
    digital: [],
    ia: []
  };

  if (sheet && sheet.getLastRow() > 1) {
    const dataRange = sheet.getDataRange();
    const values = dataRange.getValues();
    
    for (let i = 1; i < values.length; i++) {
      let cat = String(values[i][1]).toLowerCase().trim();
      let title = String(values[i][5]);
      let url = String(values[i][7]);
      
      let fileIdMatch = url.match(/[-\w]{25,}/);
      let viewSrc = "";
      let imageId = "img_" + i;
      
      if (fileIdMatch) {
        let fileId = fileIdMatch[0];
        // Endpoint thumbnail: más estable para <img> tags que uc?export=view
        viewSrc = "https://lh3.googleusercontent.com/d/" + fileId + "=w1000";
        imageId = fileId;
      }
      
      // Normalizamos la categoría para comparar de forma segura
      if (cat === "innato" || cat === "digital" || cat === "ia") {
        designs[cat].push({
          id: imageId,
          title: title || "Sin título",
          src: viewSrc
        });
      }
    }
  }

  return {
    status: "success",
    designs: designs
  };
}

// ── Analítica y Estadísticas ──
const ALLOWED_STATS_EVENTS = [
  "page_view",
  "login_submit",
  "open_votaciones",
  "open_category",
  "open_upload",
  "open_gallery"
];

function sanitizeSheetText(value, maxLen) {
  let clean = String(value || "").replace(/[\r\n\t]+/g, " ").trim();
  if (/^[=+\-@]/.test(clean)) {
    clean = "'" + clean;
  }
  if (maxLen && clean.length > maxLen) {
    clean = clean.substring(0, maxLen);
  }
  return clean;
}

function ensureStatsSheets(ss) {
  let visitsSheet = ss.getSheetByName("Visitas");
  if (!visitsSheet) {
    visitsSheet = ss.insertSheet("Visitas");
    visitsSheet.appendRow([
      "Fecha",
      "Día",
      "Session ID",
      "Visitor ID",
      "Evento",
      "Detalle",
      "Dispositivo",
      "Origen",
      "Es Nuevo"
    ]);
    visitsSheet.setFrozenRows(1);
  }

  let summarySheet = ss.getSheetByName("Resumen Estadísticas");
  if (!summarySheet) {
    summarySheet = ss.insertSheet("Resumen Estadísticas");
    summarySheet.appendRow(["Métrica", "Total", "Descripción"]);
    summarySheet.appendRow([
      "Visitas totales (cargas)",
      '=COUNTIF(Visitas!E2:E,"page_view")',
      "Veces que se abrió la página"
    ]);
    summarySheet.appendRow([
      "Visitantes únicos",
      '=IFERROR(COUNTUNIQUE(FILTER(Visitas!D2:D,Visitas!E2:E="page_view")),0)',
      "Personas/navegadores distintos que visitaron la web"
    ]);
    summarySheet.appendRow([
      "Sesiones que ingresaron correo",
      '=IFERROR(COUNTUNIQUE(FILTER(Visitas!C2:C,Visitas!E2:E="login_submit")),0)',
      "Visitas que superaron la pantalla inicial de correo"
    ]);
    summarySheet.appendRow([
      "Sesiones que abrieron votaciones",
      '=IFERROR(COUNTUNIQUE(FILTER(Visitas!C2:C,Visitas!E2:E="open_votaciones")),0)',
      "Visitas que entraron a ver las categorías de votación"
    ]);
    summarySheet.appendRow([
      "Sesiones que vieron diseños",
      '=IFERROR(COUNTUNIQUE(FILTER(Visitas!C2:C,Visitas!E2:E="open_category")),0)',
      "Visitas que entraron al menos a una categoría"
    ]);
    summarySheet.appendRow([
      "Sesiones que abrieron subida",
      '=IFERROR(COUNTUNIQUE(FILTER(Visitas!C2:C,Visitas!E2:E="open_upload")),0)',
      "Visitas que pulsaron para subir una insignia"
    ]);
    summarySheet.appendRow([
      "Visitas desde Móvil",
      '=COUNTIFS(Visitas!E2:E,"page_view",Visitas!G2:G,"Móvil")',
      "Cargas desde teléfono o tablet"
    ]);
    summarySheet.appendRow([
      "Visitas desde PC",
      '=COUNTIFS(Visitas!E2:E,"page_view",Visitas!G2:G,"PC")',
      "Cargas desde computador"
    ]);
    summarySheet.appendRow([
      "Propuestas registradas",
      '=IFERROR(COUNTA(Propuestas!A2:A),0)',
      "Total de diseños recibidos en la hoja Propuestas"
    ]);
    summarySheet.appendRow([
      "Votos registrados",
      '=IFERROR(COUNTA(Votos!A2:A),0)',
      "Total de votos activos en la hoja Votos"
    ]);
    summarySheet.setFrozenRows(1);
    summarySheet.autoResizeColumns(1, 3);
  }

  return { visitsSheet: visitsSheet, summarySheet: summarySheet };
}

function handleTrackEvent(data) {
  const evento = String(data.evento || "").trim();
  if (ALLOWED_STATS_EVENTS.indexOf(evento) === -1) {
    throw new Error("Evento de analítica no permitido.");
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheets = ensureStatsSheets(ss);
  const now = new Date();
  const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  const dia = Utilities.formatDate(now, tz, "yyyy-MM-dd");

  const sessionId = sanitizeSheetText(data.sessionId || "anon", 64);
  const visitorId = sanitizeSheetText(data.visitorId || sessionId, 64);
  const detalle = sanitizeSheetText(data.detalle || "", 80);
  const dispositivo = data.dispositivo === "Móvil" ? "Móvil" : "PC";
  const origen = sanitizeSheetText(data.origen || "Directo", 80) || "Directo";
  const esNuevo = data.esNuevo === true || data.esNuevo === "Sí" ? "Sí" : "No";

  sheets.visitsSheet.appendRow([
    now,
    dia,
    sessionId,
    visitorId,
    evento,
    detalle,
    dispositivo,
    origen,
    esNuevo
  ]);

  return { status: "success" };
}

function handleGetStats(data) {
  const providedPin = String(data.pin || "").trim();
  if (!STATS_PIN || providedPin !== STATS_PIN) {
    throw new Error("PIN incorrecto. Verifica tu clave de organizador.");
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();

  const proposalsSheet = ss.getSheetByName("Propuestas");
  const votesSheet = ss.getSheetByName("Votos");
  const visitsSheet = ss.getSheetByName("Visitas");

  const propuestasPorCat = { innato: 0, digital: 0, ia: 0 };
  let totalPropuestas = 0;
  if (proposalsSheet && proposalsSheet.getLastRow() > 1) {
    const pValues = proposalsSheet.getDataRange().getValues();
    for (let i = 1; i < pValues.length; i++) {
      const cat = String(pValues[i][1] || "").toLowerCase().trim();
      if (cat || pValues[i][5]) {
        totalPropuestas++;
        if (propuestasPorCat.hasOwnProperty(cat)) {
          propuestasPorCat[cat]++;
        }
      }
    }
  }

  const votosPorCat = { innato: 0, digital: 0, ia: 0 };
  const votantesMap = {};
  let totalVotos = 0;
  if (votesSheet && votesSheet.getLastRow() > 1) {
    const vValues = votesSheet.getDataRange().getValues();
    for (let i = 1; i < vValues.length; i++) {
      const email = String(vValues[i][1] || "").toLowerCase().trim();
      const cat = String(vValues[i][2] || "").toLowerCase().trim();
      if (email || cat) {
        totalVotos++;
        if (email) votantesMap[email] = true;
        if (votosPorCat.hasOwnProperty(cat)) {
          votosPorCat[cat]++;
        }
      }
    }
  }

  let totalVisitas = 0;
  const visitantesMap = {};
  const nuevosMap = {};
  const dispositivos = { movil: 0, pc: 0 };
  const origenesMap = {};
  const diasMap = {};
  const vistasPorCat = { innato: 0, digital: 0, ia: 0 };
  const embudoSets = {
    page_view: {},
    login_submit: {},
    open_votaciones: {},
    open_category: {},
    open_upload: {},
    open_gallery: {}
  };

  if (visitsSheet && visitsSheet.getLastRow() > 1) {
    const rows = visitsSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      const rawDay = rows[i][1];
      let dia = "";
      if (rawDay instanceof Date) {
        dia = Utilities.formatDate(rawDay, tz, "yyyy-MM-dd");
      } else if (rows[i][0] instanceof Date) {
        dia = Utilities.formatDate(rows[i][0], tz, "yyyy-MM-dd");
      } else {
        dia = String(rawDay || "").trim();
      }

      const sid = String(rows[i][2] || "").trim() || ("row_" + i);
      const vid = String(rows[i][3] || "").trim() || sid;
      const evento = String(rows[i][4] || "").trim();
      const detalle = String(rows[i][5] || "").toLowerCase().trim();
      const dispositivo = String(rows[i][6] || "").trim();
      const origen = String(rows[i][7] || "Directo").trim() || "Directo";
      const esNuevo = String(rows[i][8] || "").trim();

      if (embudoSets.hasOwnProperty(evento)) {
        embudoSets[evento][sid] = true;
      }

      if (evento === "page_view") {
        totalVisitas++;
        visitantesMap[vid] = true;
        if (esNuevo === "Sí") {
          nuevosMap[vid] = true;
        }
        if (dispositivo === "Móvil") {
          dispositivos.movil++;
        } else {
          dispositivos.pc++;
        }
        origenesMap[origen] = (origenesMap[origen] || 0) + 1;

        if (dia) {
          if (!diasMap[dia]) {
            diasMap[dia] = { dia: dia, visitas: 0, visitors: {} };
          }
          diasMap[dia].visitas++;
          diasMap[dia].visitors[vid] = true;
        }
      } else if (evento === "open_category" && vistasPorCat.hasOwnProperty(detalle)) {
        vistasPorCat[detalle]++;
      }
    }
  }

  const visitantesUnicos = Object.keys(visitantesMap).length;
  const visitantesNuevos = Object.keys(nuevosMap).length;

  const porDia = Object.keys(diasMap)
    .sort()
    .slice(-14)
    .map(function (k) {
      return {
        dia: k,
        visitas: diasMap[k].visitas,
        unicos: Object.keys(diasMap[k].visitors).length
      };
    });

  const origenes = Object.keys(origenesMap)
    .map(function (k) {
      return { nombre: k, total: origenesMap[k] };
    })
    .sort(function (a, b) {
      return b.total - a.total;
    })
    .slice(0, 8);

  const countKeys = function (obj) {
    return Object.keys(obj).length;
  };

  return {
    status: "success",
    stats: {
      resumen: {
        totalVisitas: totalVisitas,
        visitantesUnicos: visitantesUnicos,
        visitantesNuevos: visitantesNuevos,
        visitantesRecurrentes: Math.max(0, visitantesUnicos - visitantesNuevos),
        totalPropuestas: totalPropuestas,
        totalVotos: totalVotos,
        votantesUnicos: Object.keys(votantesMap).length
      },
      embudo: {
        visitas: countKeys(embudoSets.page_view),
        login: countKeys(embudoSets.login_submit),
        votaciones: countKeys(embudoSets.open_votaciones),
        categorias: countKeys(embudoSets.open_category),
        subida: countKeys(embudoSets.open_upload),
        galeria: countKeys(embudoSets.open_gallery)
      },
      dispositivos: dispositivos,
      origenes: origenes,
      porDia: porDia,
      categorias: {
        propuestas: propuestasPorCat,
        votos: votosPorCat,
        vistas: vistasPorCat
      },
      ultimaActualizacion: new Date().toISOString()
    }
  };
}
