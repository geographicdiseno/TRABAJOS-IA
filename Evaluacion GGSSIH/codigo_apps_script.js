/**
 * ============================================================================
 * BACKEND GOOGLE APPS SCRIPT — EVALUACIÓN DE DESEMPEÑO GGSSIH (v2.0)
 * ============================================================================
 * CHECKLIST DE PUBLICACIÓN (3 PASOS OBLIGATORIOS):
 *   1. Pegar este archivo completo en el editor de Google Apps Script y guardar (Ctrl + S).
 *   2. En la barra superior, seleccionar la función `concederPermisos` y pulsar "Ejecutar"
 *      para autorizar los 4 permisos (MailApp, GmailApp, DriveApp y SpreadsheetApp).
 *   3. Publicar sin cambiar la URL `/exec`:
 *      Implementar -> Gestionar implementaciones -> Editar (lápiz) -> Versión: Nueva versión -> Implementar.
 * ============================================================================
 */

var CORREO_RESPALDO_INSTITUCIONAL = "santaisabeldehungria2020@gmail.com";
var ID_HOJA_DIRECTORIO = "1LHiEvdfCfR7MT_NATXPWj--7YT3n3at3gScseo8tutQ";
var ID_CARPETA_DRIVE = "16EijWqLvw45KHP38Js0lSftUgjZQVfF8";
var NOMBRE_HOJA_LOG = "Log_Envios";
var NOMBRE_ETIQUETA_GMAIL = "Evaluaciones";
var VERSION_BACKEND = "2.0";

var CACHE_KEY_DIRECTORIO = "directorio_sanitizado_v2";
var CACHE_TTL_DIRECTORIO_SEG = 300;      // 5 minutos
var CACHE_TTL_IDEMPOTENCIA_SEG = 21600;  // 6 horas
var LOCK_TIMEOUT_MS = 25000;             // 25 segundos
var REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

var ENCABEZADOS_LOG_ENVIOS = [
  "FechaHora",
  "RequestID",
  "Evaluado",
  "Cargo",
  "Unidad",
  "Puntaje",
  "ModoEntrega",
  "DestinatarioEnmascarado",
  "EstadoCorreo",
  "EtiquetaGmail",
  "DriveGuardado",
  "DriveURL",
  "CuotaRestante"
];

function crearRespuestaJSON(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

function escaparHTML(texto) {
  if (texto === null || texto === undefined) return "";
  return texto.toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizarTexto(texto) {
  if (texto === null || texto === undefined) return "";
  var s = texto.toString().trim().toLowerCase();
  if (typeof s.normalize === "function") {
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  } else {
    s = s
      .replace(/[áàäâ]/g, "a")
      .replace(/[éèëê]/g, "e")
      .replace(/[íìïî]/g, "i")
      .replace(/[óòöô]/g, "o")
      .replace(/[úùüû]/g, "u")
      .replace(/ñ/g, "n");
  }
  return s.replace(/\s+/g, " ");
}

function esCorreoValido(correo) {
  if (!correo) return false;
  return REGEX_CORREO.test(correo.toString().trim());
}

function enmascararCorreo(correo) {
  if (!correo) return "";
  var limpio = correo.toString().trim();
  var idxArroba = limpio.indexOf("@");
  if (idxArroba <= 0 || idxArroba === limpio.length - 1) return "";

  var local = limpio.substring(0, idxArroba);
  var dominio = limpio.substring(idxArroba + 1);

  if (local.length <= 3) {
    return local.charAt(0) + "***@" + dominio;
  }
  return local.substring(0, 2) + "***" + local.charAt(local.length - 1) + "@" + dominio;
}

function sanitizarNombrePDF(nombrePDF, nombreEvaluado) {
  var base = (nombrePDF && nombrePDF.toString().trim())
    ? nombrePDF.toString().trim()
    : ("Evaluacion_" + ((nombreEvaluado && nombreEvaluado.toString().trim()) ? nombreEvaluado.toString().trim() : "Informe"));

  // Quitar extensión temporalmente para sanitizar el nombre base
  base = base.replace(/\.pdf$/i, "");
  base = base
    .replace(/[\/\\:\*\?"<>\|]+/g, "_")
    .replace(/[\x00-\x1f]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_\.]+|[_\.]+$/g, "");

  if (!base) {
    base = "Evaluacion";
  }
  if (base.length > 120) {
    base = base.substring(0, 120);
  }
  return base + ".pdf";
}

function limpiarClientRequestId(rawId) {
  if (!rawId) return "";
  return rawId.toString().trim().replace(/[^a-zA-Z0-9_\-]/g, "").substring(0, 80);
}

function extraerYValidarPDF(pdfBase64, nombrePDF, nombreEvaluado) {
  if (typeof pdfBase64 !== "string" || !pdfBase64) {
    throw new Error("El archivo PDF no se recibió en formato Base64 válido.");
  }

  var rawBase64 = "";
  var idxMarcador = pdfBase64.indexOf(";base64,");
  if (idxMarcador !== -1) {
    rawBase64 = pdfBase64.substring(idxMarcador + 8);
  } else {
    var idxComa = pdfBase64.indexOf(",");
    if (idxComa !== -1) {
      rawBase64 = pdfBase64.substring(idxComa + 1);
    } else {
      throw new Error("El archivo PDF no se recibió en formato Base64 válido.");
    }
  }

  var base64Data = rawBase64.replace(/\s+/g, "");
  if (!base64Data) {
    throw new Error("El contenido Base64 del PDF está vacío.");
  }

  var bytes = Utilities.base64Decode(base64Data);
  // Verificar firma mágica "%PDF-" (bytes ASCII 37, 80, 68, 70, 45)
  if (!bytes || bytes.length < 5 ||
      bytes[0] !== 37 || bytes[1] !== 80 || bytes[2] !== 68 || bytes[3] !== 70 || bytes[4] !== 45) {
    throw new Error("El archivo decodificado no corresponde a un documento PDF válido (%PDF-).");
  }

  var nombreSeguro = sanitizarNombrePDF(nombrePDF, nombreEvaluado);
  return Utilities.newBlob(bytes, "application/pdf", nombreSeguro);
}

/**
 * Lectura interna del directorio desde Google Sheets (USO EXCLUSIVO EN SERVIDOR).
 * Los correos reales jamás deben devolverse fuera de este módulo.
 */
function leerDirectorioInternoDesdeSheet() {
  var ss = SpreadsheetApp.openById(ID_HOJA_DIRECTORIO);
  var sheet = ss.getSheets()[0];
  var data = sheet.getDataRange().getValues();
  if (!data || data.length < 2) {
    return [];
  }

  var headers = data[0];
  var colNombre = -1;
  var colCorreo = -1;
  var colCargo = -1;
  var colUnidad = -1;

  for (var j = 0; j < headers.length; j++) {
    var headerText = headers[j] ? headers[j].toString().toLowerCase() : "";
    if (headerText.indexOf("nombre") > -1) colNombre = j;
    if (headerText.indexOf("correo") > -1 || headerText.indexOf("email") > -1) colCorreo = j;
    if (headerText.indexOf("cargo") > -1 || headerText.indexOf("función") > -1 || headerText.indexOf("funcion") > -1) colCargo = j;
    if (headerText.indexOf("unidad") > -1 || headerText.indexOf("rama") > -1) colUnidad = j;
  }

  if (colNombre === -1) colNombre = 0;

  var registros = [];
  for (var i = 1; i < data.length; i++) {
    var fila = data[i];
    var nombre = (colNombre !== -1 && fila[colNombre]) ? fila[colNombre].toString().trim() : "";
    if (!nombre) continue;

    var correo = (colCorreo !== -1 && fila[colCorreo]) ? fila[colCorreo].toString().trim() : "";
    var cargo = (colCargo !== -1 && fila[colCargo]) ? fila[colCargo].toString().trim() : "";
    var unidad = (colUnidad !== -1 && fila[colUnidad]) ? fila[colUnidad].toString().trim() : "";

    registros.push({
      nombre: nombre,
      nombreNormalizado: normalizarTexto(nombre),
      correo: correo,
      cargo: cargo,
      unidad: unidad
    });
  }

  return registros;
}

function construirDirectorioSanitizado(registrosInternos) {
  var personas = [];
  for (var i = 0; i < registrosInternos.length; i++) {
    var r = registrosInternos[i];
    var correoValido = esCorreoValido(r.correo);
    personas.push({
      nombre: r.nombre,
      cargo: r.cargo || "",
      unidad: r.unidad || "",
      tieneCorreo: correoValido,
      correoEnmascarado: correoValido ? enmascararCorreo(r.correo) : ""
    });
  }
  return personas;
}

/**
 * Resolución 100% en servidor del destinatario desde la Sheet.
 * Jamás confía en un campo `correo` enviado por el cliente.
 */
function resolverDestinatarioEnServidor(nombreEvaluado) {
  var objetivo = normalizarTexto(nombreEvaluado);
  var correoBaseLower = CORREO_RESPALDO_INSTITUCIONAL.toLowerCase();

  if (objetivo) {
    try {
      var registros = leerDirectorioInternoDesdeSheet();
      for (var i = 0; i < registros.length; i++) {
        if (registros[i].nombreNormalizado === objetivo) {
          var correoSheet = registros[i].correo ? registros[i].correo.toString().trim() : "";
          if (esCorreoValido(correoSheet) && correoSheet.toLowerCase() !== correoBaseLower) {
            return {
              destinatario: correoSheet,
              enviadoSoloACorreoBase: false
            };
          }
          break;
        }
      }
    } catch (errSheet) {
      console.error("Advertencia: no se pudo consultar la Sheet para resolver correo; se usará correo base: " + errSheet.toString());
    }
  }

  return {
    destinatario: CORREO_RESPALDO_INSTITUCIONAL,
    enviadoSoloACorreoBase: true
  };
}

function aplicarEtiquetaGmailAislada(destinatario, codigoRef) {
  var resultado = { etiquetaAplicada: false, etiquetaError: null };
  try {
    var etiqueta = GmailApp.getUserLabelByName(NOMBRE_ETIQUETA_GMAIL);
    if (!etiqueta) {
      etiqueta = GmailApp.createLabel(NOMBRE_ETIQUETA_GMAIL);
    }

    var consulta = 'in:sent to:"' + destinatario + '" "' + codigoRef + '"';
    var hilos = GmailApp.search(consulta, 0, 5);
    if (!hilos || hilos.length === 0) {
      Utilities.sleep(1200);
      hilos = GmailApp.search(consulta, 0, 5);
    }

    if (hilos && hilos.length > 0) {
      etiqueta.addToThread(hilos[0]);
      resultado.etiquetaAplicada = true;
    } else {
      resultado.etiquetaError = "No se encontró el hilo enviado para aplicar la etiqueta.";
    }
  } catch (errEtiqueta) {
    resultado.etiquetaError = errEtiqueta.toString();
    console.error("Advertencia: correo enviado, pero falló etiqueta Gmail: " + resultado.etiquetaError);
  }
  return resultado;
}

function respaldarEnDriveAislado(pdfBlob) {
  var resultado = { driveGuardado: false, driveUrl: "", driveError: null };
  try {
    var carpeta = DriveApp.getFolderById(ID_CARPETA_DRIVE);
    var archivo = carpeta.createFile(pdfBlob);
    resultado.driveGuardado = true;
    resultado.driveUrl = (archivo && typeof archivo.getUrl === "function") ? archivo.getUrl() : "";
  } catch (errDrive) {
    resultado.driveError = errDrive.toString();
    console.error("Advertencia: correo enviado, pero falló respaldo en Drive: " + resultado.driveError);
  }
  return resultado;
}

function obtenerOCrearHojaLog(ss) {
  var hoja = ss.getSheetByName(NOMBRE_HOJA_LOG);
  if (!hoja) {
    hoja = ss.insertSheet(NOMBRE_HOJA_LOG);
  }
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(ENCABEZADOS_LOG_ENVIOS);
  }
  return hoja;
}

function registrarLogEnvioAislado(datosLog) {
  var resultado = { logGuardado: false, logError: null };
  try {
    var ss = SpreadsheetApp.openById(ID_HOJA_DIRECTORIO);
    var hojaLog = obtenerOCrearHojaLog(ss);

    var fechaHora = "";
    try {
      var zona = (typeof Session !== "undefined" && Session.getScriptTimeZone) ? Session.getScriptTimeZone() : "America/Santiago";
      fechaHora = Utilities.formatDate(new Date(), zona || "America/Santiago", "yyyy-MM-dd HH:mm:ss");
    } catch (_) {
      fechaHora = new Date().toISOString();
    }

    hojaLog.appendRow([
      fechaHora,
      datosLog.requestId || "",
      datosLog.evaluado || "",
      datosLog.cargo || "",
      datosLog.unidad || "",
      datosLog.puntaje !== undefined && datosLog.puntaje !== null ? datosLog.puntaje : "",
      datosLog.modoEntrega || "",
      datosLog.destinatarioEnmascarado || "",
      datosLog.estadoCorreo || "Enviado",
      datosLog.etiquetaGmail || "",
      datosLog.driveGuardado || "",
      datosLog.driveUrl || "",
      datosLog.cuotaRestante !== undefined && datosLog.cuotaRestante !== null ? datosLog.cuotaRestante : ""
    ]);
    resultado.logGuardado = true;
  } catch (errLog) {
    resultado.logError = errLog.toString();
    console.error("Advertencia: correo enviado, pero falló registro en Log_Envios: " + resultado.logError);
  }
  return resultado;
}

function obtenerRespuestaCacheadaIdempotencia(clientRequestId) {
  if (!clientRequestId) return null;
  try {
    var cache = CacheService.getScriptCache();
    var guardado = cache.get("req_" + clientRequestId);
    if (!guardado) return null;
    var parsed = JSON.parse(guardado);
    parsed.duplicadoEvitado = true;
    return parsed;
  } catch (errCache) {
    console.error("Advertencia al leer caché de idempotencia: " + errCache.toString());
    return null;
  }
}

function guardarRespuestaCacheadaIdempotencia(clientRequestId, respuestaObjeto) {
  if (!clientRequestId || !respuestaObjeto) return;
  try {
    var copia = {
      ok: true,
      mensaje: respuestaObjeto.mensaje,
      destinatarioEnmascarado: respuestaObjeto.destinatarioEnmascarado,
      enviadoSoloACorreoBase: respuestaObjeto.enviadoSoloACorreoBase,
      driveGuardado: respuestaObjeto.driveGuardado,
      driveUrl: respuestaObjeto.driveUrl || "",
      driveError: respuestaObjeto.driveError ? respuestaObjeto.driveError.toString().substring(0, 300) : null,
      etiquetaAplicada: respuestaObjeto.etiquetaAplicada,
      etiquetaError: respuestaObjeto.etiquetaError ? respuestaObjeto.etiquetaError.toString().substring(0, 300) : null,
      logGuardado: respuestaObjeto.logGuardado,
      cuotaRestante: respuestaObjeto.cuotaRestante,
      duplicadoEvitado: false,
      requestId: respuestaObjeto.requestId,
      version: VERSION_BACKEND
    };
    var serializado = JSON.stringify(copia);
    if (serializado.length > 90000) {
      copia.driveError = copia.driveError ? copia.driveError.substring(0, 100) : null;
      copia.etiquetaError = copia.etiquetaError ? copia.etiquetaError.substring(0, 100) : null;
      serializado = JSON.stringify(copia);
    }
    CacheService.getScriptCache().put("req_" + clientRequestId, serializado, CACHE_TTL_IDEMPOTENCIA_SEG);
  } catch (errCache) {
    console.error("Advertencia al guardar caché de idempotencia: " + errCache.toString());
  }
}

function procesarEnvioPDF(payload) {
  if (!payload || typeof payload !== "object") {
    throw new Error("El payload recibido no es un objeto JSON válido.");
  }

  var clientRequestId = limpiarClientRequestId(payload.clientRequestId);
  var requestId = clientRequestId || ("srv_" + new Date().getTime() + "_" + Math.floor(Math.random() * 100000));

  // 1. Validar y decodificar PDF (incluye firma mágica %PDF-)
  var nombreEvaluadoTexto = (payload.nombreEvaluado && payload.nombreEvaluado.toString().trim())
    ? payload.nombreEvaluado.toString().trim()
    : "Integrante";
  var cargoTexto = (payload.cargo && payload.cargo.toString().trim())
    ? payload.cargo.toString().trim()
    : "Sin cargo especificado";
  var unidadTexto = (payload.unidad && payload.unidad.toString().trim())
    ? payload.unidad.toString().trim()
    : "";
  var puntajeTotal = (payload.puntajeTotal !== undefined && payload.puntajeTotal !== null && payload.puntajeTotal !== "")
    ? payload.puntajeTotal
    : "";
  var nivelGestionTexto = (payload.nivelGestion && payload.nivelGestion.toString().trim())
    ? payload.nivelGestion.toString().trim()
    : "";

  var pdfBlob = extraerYValidarPDF(payload.pdfBase64, payload.nombrePDF, nombreEvaluadoTexto);

  // 2. Resolución 100% en servidor del destinatario (ignora cualquier correo del cliente)
  var resolucion = resolverDestinatarioEnServidor(nombreEvaluadoTexto);
  var destinatario = resolucion.destinatario;
  var enviadoSoloACorreoBase = resolucion.enviadoSoloACorreoBase;
  var destinatarioEnmascarado = enmascararCorreo(destinatario);

  // 3. Verificar cuota diaria de MailApp (envío a 1 solo destinatario, sin auto-BCC)
  var cuotaAntes = MailApp.getRemainingDailyQuota();
  if (cuotaAntes < 1) {
    throw new Error("Se agotó la cuota diaria de envío de correos de Google (MailApp). Intente mañana.");
  }

  // 4. Preparar correo con referencia única para etiquetado seguro en Gmail
  var refSufijo = requestId.replace(/[^a-zA-Z0-9]/g, "");
  if (refSufijo.length > 12) {
    refSufijo = refSufijo.substring(refSufijo.length - 12);
  }
  var codigoRef = "REF-" + refSufijo.toUpperCase();

  var asunto = "Resultados Evaluación - " + nombreEvaluadoTexto;
  var detalleRol = escaparHTML(cargoTexto) + (unidadTexto ? " — " + escaparHTML(unidadTexto) : "");
  var notaRespaldoBase = enviadoSoloACorreoBase
    ? "<p><em>Nota institucional: Este informe fue dirigido al correo base del grupo porque el evaluado no registra un correo individual en la planilla.</em></p>"
    : "";
  var lineaPuntaje = puntajeTotal !== ""
    ? "<p><strong>Puntaje obtenido:</strong> " + escaparHTML(puntajeTotal) + " / 100 pts" + (nivelGestionTexto ? " (" + escaparHTML(nivelGestionTexto) + ")" : "") + "</p>"
    : "";

  var cuerpoHTML =
    "<h3>Hola,</h3>" +
    "<p>Adjuntamos el informe de la evaluación correspondiente a <b>" + escaparHTML(nombreEvaluadoTexto) + "</b> (" + detalleRol + ").</p>" +
    lineaPuntaje +
    notaRespaldoBase +
    "<p>Saludos cordiales,<br>Grupo Guías y Scouts Santa Isabel de Hungría.</p>" +
    '<p style="font-size:11px;color:#6b7280;margin-top:16px;">Referencia de seguimiento: ' + escaparHTML(codigoRef) + "</p>";

  // Envío directo a 1 solo destinatario (SIN bcc redundante → duplica capacidad diaria a 100/día)
  MailApp.sendEmail({
    to: destinatario,
    subject: asunto,
    htmlBody: cuerpoHTML,
    attachments: [pdfBlob]
  });

  var cuotaRestante = Math.max(0, cuotaAntes - 1);
  try {
    cuotaRestante = MailApp.getRemainingDailyQuota();
  } catch (_) {}

  // 5. Etiquetar hilo en Gmail bajo "Evaluaciones" (aislado)
  var resEtiqueta = aplicarEtiquetaGmailAislada(destinatario, codigoRef);

  // 6. Respaldar PDF en Google Drive (aislado)
  var resDrive = respaldarEnDriveAislado(pdfBlob);

  // 7. Registrar envío en pestaña Log_Envios (aislado)
  var resLog = registrarLogEnvioAislado({
    requestId: requestId,
    evaluado: nombreEvaluadoTexto,
    cargo: cargoTexto,
    unidad: unidadTexto,
    puntaje: puntajeTotal,
    modoEntrega: enviadoSoloACorreoBase ? "Solo Correo Base" : "Evaluado (Enviados + Etiqueta)",
    destinatarioEnmascarado: destinatarioEnmascarado,
    estadoCorreo: "Enviado",
    etiquetaGmail: resEtiqueta.etiquetaAplicada ? "OK" : ("Error: " + (resEtiqueta.etiquetaError || "No aplicada")),
    driveGuardado: resDrive.driveGuardado ? "OK" : ("Error: " + (resDrive.driveError || "No guardado")),
    driveUrl: resDrive.driveUrl,
    cuotaRestante: cuotaRestante
  });

  var respuesta = {
    ok: true,
    mensaje: "Correo enviado exitosamente.",
    destinatarioEnmascarado: destinatarioEnmascarado,
    enviadoSoloACorreoBase: enviadoSoloACorreoBase,
    driveGuardado: resDrive.driveGuardado,
    driveUrl: resDrive.driveUrl,
    driveError: resDrive.driveError,
    etiquetaAplicada: resEtiqueta.etiquetaAplicada,
    etiquetaError: resEtiqueta.etiquetaError,
    logGuardado: resLog.logGuardado,
    cuotaRestante: cuotaRestante,
    duplicadoEvitado: false,
    requestId: requestId,
    version: VERSION_BACKEND
  };

  if (clientRequestId) {
    guardarRespuestaCacheadaIdempotencia(clientRequestId, respuesta);
  }

  return respuesta;
}

function extraerPayloadString(e) {
  if (!e) return null;
  var contentType = (e.postData && e.postData.type) ? e.postData.type.toString().toLowerCase() : "";

  // Ruta principal v2.0: text/plain o application/json (lee e.postData.contents directamente)
  if (contentType.indexOf("text/plain") !== -1 || contentType.indexOf("application/json") !== -1) {
    if (e.postData && e.postData.contents) {
      return e.postData.contents;
    }
    if (e.parameter && e.parameter.payload) {
      return e.parameter.payload;
    }
    return null;
  }

  // Compatibilidad con clientes heredados que envían FormData / x-www-form-urlencoded
  if (e.parameter && e.parameter.payload) {
    return e.parameter.payload;
  }
  if (e.postData && e.postData.contents) {
    return e.postData.contents;
  }
  return null;
}

// Endpoint POST: recibe PDF vectorial y metadatos (sin correo en claro)
function doPost(e) {
  var lock = null;
  var tieneLock = false;

  try {
    var payloadString = extraerPayloadString(e);
    if (!payloadString) {
      return crearRespuestaJSON({
        ok: false,
        retryable: false,
        error: "No se recibió payload en la solicitud.",
        version: VERSION_BACKEND
      });
    }

    var payload = JSON.parse(payloadString);
    var clientRequestId = limpiarClientRequestId(payload && payload.clientRequestId);

    // Chequeo rápido de idempotencia antes de adquirir lock
    if (clientRequestId) {
      var cachePrevio = obtenerRespuestaCacheadaIdempotencia(clientRequestId);
      if (cachePrevio) {
        return crearRespuestaJSON(cachePrevio);
      }
    }

    // Control de concurrencia para ráfagas simultáneas
    lock = LockService.getScriptLock();
    tieneLock = lock.tryLock(LOCK_TIMEOUT_MS);
    if (!tieneLock) {
      return crearRespuestaJSON({
        ok: false,
        retryable: true,
        error: "El servidor está procesando otros envíos. Reintentando automáticamente...",
        version: VERSION_BACKEND
      });
    }

    // Doble chequeo de idempotencia tras adquirir el lock (cubre reintentos simultáneos)
    if (clientRequestId) {
      var cacheTrasLock = obtenerRespuestaCacheadaIdempotencia(clientRequestId);
      if (cacheTrasLock) {
        return crearRespuestaJSON(cacheTrasLock);
      }
    }

    var resultado = procesarEnvioPDF(payload);
    return crearRespuestaJSON(resultado);
  } catch (error) {
    var msgError = error ? error.toString() : "Error desconocido en el servidor.";
    console.error("Error en doPost: " + msgError);
    var esReintentable = msgError.indexOf("short time") !== -1 ||
      msgError.indexOf("Service invoked too many times in a short time") !== -1 ||
      msgError.indexOf("temporarily unavailable") !== -1;

    return crearRespuestaJSON({
      ok: false,
      retryable: esReintentable,
      error: msgError,
      version: VERSION_BACKEND
    });
  } finally {
    if (tieneLock && lock) {
      try {
        lock.releaseLock();
      } catch (errLock) {
        console.error("Advertencia al liberar lock: " + errLock.toString());
      }
    }
  }
}

// Endpoint GET: devuelve directorio sanitizado (SIN correos reales) con caché de 5 min
function doGet(e) {
  try {
    var cache = CacheService.getScriptCache();
    var forzarRefresco = Boolean(e && e.parameter && e.parameter.refresh && e.parameter.refresh.toString() === "1");

    if (forzarRefresco) {
      try {
        cache.remove(CACHE_KEY_DIRECTORIO);
      } catch (_) {}
    } else {
      try {
        var cacheado = cache.get(CACHE_KEY_DIRECTORIO);
        if (cacheado) {
          return ContentService
            .createTextOutput(cacheado)
            .setMimeType(ContentService.MimeType.JSON);
        }
      } catch (_) {}
    }

    var registrosInternos = leerDirectorioInternoDesdeSheet();
    var personas = construirDirectorioSanitizado(registrosInternos);
    var respuestaObj = {
      ok: true,
      version: VERSION_BACKEND,
      personas: personas
    };
    var jsonRespuesta = JSON.stringify(respuestaObj);

    try {
      if (jsonRespuesta.length < 95000) {
        cache.put(CACHE_KEY_DIRECTORIO, jsonRespuesta, CACHE_TTL_DIRECTORIO_SEG);
      }
    } catch (_) {}

    return ContentService
      .createTextOutput(jsonRespuesta)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    console.error("Error en doGet: " + error.toString());
    return crearRespuestaJSON({
      ok: false,
      version: VERSION_BACKEND,
      error: error.toString(),
      personas: []
    });
  }
}

// ============================================================================
// EJECUTA ESTA FUNCIÓN MANUALMENTE PARA CONCEDER TODOS LOS PERMISOS (v2.0)
// ============================================================================
function concederPermisos() {
  // 1. Permiso MailApp (cuota + correo de verificación al correo base)
  var cuota = MailApp.getRemainingDailyQuota();
  MailApp.sendEmail({
    to: CORREO_RESPALDO_INSTITUCIONAL,
    subject: "Permisos OK - Evaluación GGSSIH v" + VERSION_BACKEND,
    htmlBody: "<p>Los permisos de <b>MailApp, GmailApp, DriveApp y SpreadsheetApp</b> fueron verificados correctamente.</p><p>Cuota restante estimada: " + cuota + " correos/día.</p>"
  });

  // 2. Permiso GmailApp (etiqueta "Evaluaciones")
  var etiqueta = GmailApp.getUserLabelByName(NOMBRE_ETIQUETA_GMAIL);
  if (!etiqueta) {
    etiqueta = GmailApp.createLabel(NOMBRE_ETIQUETA_GMAIL);
  }

  // 3. Permiso DriveApp (acceso explícito a la carpeta de respaldo)
  var carpeta = DriveApp.getFolderById(ID_CARPETA_DRIVE);
  var nombreCarpeta = carpeta.getName();

  // 4. Permiso SpreadsheetApp (acceso explícito a la planilla y creación/verificación de Log_Envios)
  var ss = SpreadsheetApp.openById(ID_HOJA_DIRECTORIO);
  var hojaDirectorio = ss.getSheets()[0];
  var totalFilas = hojaDirectorio.getLastRow();
  var hojaLog = obtenerOCrearHojaLog(ss);

  console.log(
    "Permisos OK | MailApp cuota=" + cuota +
    " | Gmail etiqueta=" + etiqueta.getName() +
    " | Drive carpeta=" + nombreCarpeta +
    " | Sheet filas=" + totalFilas +
    " | Hoja log=" + hojaLog.getName()
  );
}
