// ==========================================================================
// AVANZADA ALEGRE JUVENTUD - Backend API (Google Apps Script)
// Versión: 1.0.0
// Descripción: API REST para gestión de fotos de pioneros.
//              Recibe datos via doPost, guarda imagen en Drive y
//              actualiza la URL en Google Sheets.
// ==========================================================================

// --- CONFIGURACIÓN GLOBAL ---
const CONFIG = {
  DRIVE_FOLDER_ID: "1roZpVSGOTBVSkpzhsnT7xaUTBoUIZeof",
  SHEET_NAME: "Datos_Pioneros",
  FOTO_COLUMN_HEADER: "Foto",
  RUT_COLUMN_HEADER: "RUT",
  CICLO_ITEMS_SHEET: "Ciclo_Items",     // Hoja para actividades/proyectos/servicios
  CICLO_CONFIG_SHEET: "Ciclo_Config",   // Hoja para faseActual y enfasis
};

// ==========================================================================
// ENTRY POINT GET - Lee y devuelve la lista de pioneros desde Sheets
// ==========================================================================

/**
 * Maneja peticiones HTTP GET.
 * Uso: .../exec?action=getPioneros
 * Devuelve: { status: "success", data: [ {RUT, Nombre, ...}, ... ] }
 *
 * @param {Object} e - Objeto de evento con e.parameter
 * @returns {ContentService.TextOutput} Respuesta JSON.
 */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';

  try {
    if (action === 'getPioneros') {
      return _leerPioneros();
    }
    if (action === 'getCiclo') {
      return _leerCiclo();
    }
    // Sin acción específica → respuesta de salud
    return _buildSuccessResponse({ message: 'AppPioneros API activa. Usa ?action=getPioneros o ?action=getCiclo' });
  } catch (err) {
    Logger.log('ERROR en doGet: ' + err.toString());
    return _buildErrorResponse(500, 'Error interno en doGet: ' + err.message);
  }
}

/**
 * Lee todas las filas de la hoja CONFIG.SHEET_NAME y las convierte
 * en un array de objetos JSON usando la primera fila como claves.
 *
 * @returns {ContentService.TextOutput} { status, data: [ {RUT, Nombre, ...}, ... ] }
 */
function _leerPioneros() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const hoja = spreadsheet.getSheetByName(CONFIG.SHEET_NAME);

  if (!hoja) {
    return _buildErrorResponse(404, 'La hoja "' + CONFIG.SHEET_NAME + '" no existe en el Spreadsheet.');
  }

  const datosCompletos = hoja.getDataRange().getValues();

  // Si la hoja sólo tiene encabezados o está vacía
  if (datosCompletos.length <= 1) {
    return _buildSuccessResponse([]);  // array vacío directamente como data
  }

  // Primera fila = encabezados (keys)
  const encabezados = datosCompletos[0].map(function(h) {
    return String(h).trim();
  });

  // Filas de datos (desde índice 1 en adelante)
  const pioneros = datosCompletos.slice(1)
    .filter(function(row) {
      // Omitir filas completamente vacías
      return row.some(function(cell) { return cell !== ''; });
    })
    .map(function(row) {
      var obj = {};
      encabezados.forEach(function(key, i) {
        var valor = row[i];
        // Las fechas de Sheets son objetos Date → convertir a string legible
        if (valor instanceof Date) {
          obj[key] = Utilities.formatDate(valor, Session.getScriptTimeZone(), 'dd/MM/yyyy');
        } else {
          obj[key] = (valor !== undefined && valor !== null) ? valor : '';
        }
      });
      return obj;
    });

  Logger.log('_leerPioneros: devolviendo ' + pioneros.length + ' registros.');
  // Devuelve array directo como 'data' → { status:"success", code:200, data:[...] }
  // El api.js del cliente lee json.data ?? []
  return _buildSuccessResponse(pioneros);
}

// ==========================================================================
// ENTRY POINT PRINCIPAL - Maneja todas las solicitudes POST
// ==========================================================================

/**
 * Función principal que recibe las peticiones HTTP POST desde la app.
 * @param {Object} e - El objeto de evento con los datos de la solicitud.
 * @returns {ContentService.TextOutput} Respuesta JSON con resultado.
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return _buildErrorResponse(400, "Solicitud vacía o sin cuerpo (body).");
    }

    let payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseError) {
      return _buildErrorResponse(400, "JSON inválido: " + parseError.message);
    }

    const action = payload.action || '';

    // ── Rutas del Ciclo ──
    if (action === 'saveCicloItem') {
      return _guardarCicloItem(payload.seccion, payload.item);
    }
    if (action === 'deleteCicloItem') {
      return _eliminarCicloItem(payload.seccion, payload.id);
    }
    if (action === 'setCicloFase') {
      return _actualizarCicloConfig('faseActual', String(payload.faseActual));
    }
    if (action === 'setEnfasis') {
      return _actualizarCicloConfig('enfasis', payload.enfasis);
    }

    // ── Ruta de Foto de Pionero (comportamiento original) ──
    const { rut, imagen_base64 } = payload;

    if (!rut || typeof rut !== "string" || rut.trim() === "") {
      return _buildErrorResponse(400, "El campo 'rut' es obligatorio.");
    }
    if (!imagen_base64 || typeof imagen_base64 !== "string") {
      return _buildErrorResponse(400, "El campo 'imagen_base64' es obligatorio para guardar foto.");
    }

    const rutLimpio = rut.trim().replace(/\./g, "").toUpperCase();

    const driveResult = _guardarImagenEnDrive(imagen_base64, rutLimpio);
    if (!driveResult.success) {
      return _buildErrorResponse(500, "Error al guardar en Drive: " + driveResult.error);
    }

    const fotoUrl = driveResult.url;
    const sheetsResult = _actualizarFotoEnSheets(rutLimpio, fotoUrl);
    if (!sheetsResult.success) {
      return _buildErrorResponse(500, "Error al actualizar Sheets: " + sheetsResult.error);
    }

    return _buildSuccessResponse({
      message: "Foto actualizada correctamente.",
      rut: rutLimpio,
      foto_url: fotoUrl,
      fila_actualizada: sheetsResult.fila,
    });

  } catch (globalError) {
    Logger.log("ERROR GLOBAL en doPost: " + globalError.toString());
    return _buildErrorResponse(500, "Error interno del servidor: " + globalError.message);
  }
}

// ==========================================================================
// MÓDULO: CICLO DE PROGRAMA
// ==========================================================================

/**
 * Lee el estado completo del Ciclo desde Sheets:
 *   - Hoja CONFIG.CICLO_CONFIG_SHEET → faseActual, enfasis
 *   - Hoja CONFIG.CICLO_ITEMS_SHEET  → actividades, proyectos, servicios
 * @returns {ContentService.TextOutput} { status, data: { faseActual, enfasis, actividades, proyectos, servicios } }
 */
function _leerCiclo() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ── 1. Leer configuración (fase y énfasis) ──
  let faseActual = 1;
  let enfasis = 'Énfasis';
  const hojaConfig = ss.getSheetByName(CONFIG.CICLO_CONFIG_SHEET);
  if (hojaConfig) {
    const configData = hojaConfig.getDataRange().getValues();
    // Estructura esperada: columnas [clave, valor]
    configData.slice(1).forEach(function(row) {
      const clave = String(row[0]).trim();
      const valor = row[1];
      if (clave === 'faseActual' && valor !== '') faseActual = Number(valor) || 1;
      if (clave === 'enfasis'    && valor !== '') enfasis    = String(valor);
    });
  } else {
    // Crear hoja si no existe
    _crearHojaCicloConfig(ss);
  }

  // ── 2. Leer ítems (actividades / proyectos / servicios) ──
  const actividades = [];
  const proyectos   = [];
  const servicios   = [];

  const hojaItems = ss.getSheetByName(CONFIG.CICLO_ITEMS_SHEET);
  if (hojaItems) {
    const itemsData = hojaItems.getDataRange().getValues();
    if (itemsData.length > 1) {
      const headers = itemsData[0].map(function(h) { return String(h).trim(); });
      itemsData.slice(1).forEach(function(row) {
        if (!row.some(function(c) { return c !== ''; })) return; // omitir vacías
        var obj = {};
        headers.forEach(function(h, i) { obj[h] = row[i]; });
        const seccion = String(obj.seccion || '').toLowerCase();
        const item = {
          id: obj.id || Date.now(),
          nombre: obj.nombre || '',
          estado: obj.estado || 'pendiente',
          fecha: obj.fecha || '',
          descripcion: obj.descripcion || '',
        };
        if (seccion === 'actividades') actividades.push(item);
        else if (seccion === 'proyectos') proyectos.push(item);
        else if (seccion === 'servicios') servicios.push(item);
      });
    }
  } else {
    _crearHojaCicloItems(ss);
  }

  return _buildSuccessResponse({
    faseActual: faseActual,
    enfasis: enfasis,
    actividades: actividades,
    proyectos: proyectos,
    servicios: servicios,
  });
}

/**
 * Guarda o actualiza un ítem del Ciclo en la hoja CICLO_ITEMS_SHEET.
 * Si ya existe un ítem con el mismo `id`, lo actualiza (upsert).
 * @param {string} seccion - 'actividades' | 'proyectos' | 'servicios'
 * @param {Object} item    - { id, nombre, estado, fecha, descripcion }
 */
function _guardarCicloItem(seccion, item) {
  if (!seccion || !item || !item.id) {
    return _buildErrorResponse(400, 'Faltan campos obligatorios: seccion o item.id');
  }

  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let hoja    = ss.getSheetByName(CONFIG.CICLO_ITEMS_SHEET);
  if (!hoja) hoja = _crearHojaCicloItems(ss);

  const data    = hoja.getDataRange().getValues();
  const headers = data[0].map(function(h) { return String(h).trim(); });

  // Columnas esperadas: id | seccion | nombre | estado | fecha | descripcion
  const colId  = headers.indexOf('id');
  const colSec = headers.indexOf('seccion');

  // Buscar fila existente con mismo id Y misma seccion
  let filaExistente = -1;
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][colId]) === String(item.id) &&
        String(data[i][colSec]).toLowerCase() === seccion.toLowerCase()) {
      filaExistente = i + 1; // 1-indexed para Sheets
      break;
    }
  }

  const rowValues = [
    String(item.id),
    seccion,
    item.nombre   || '',
    item.estado   || 'pendiente',
    item.fecha    || '',
    item.descripcion || '',
  ];

  if (filaExistente > 0) {
    // Actualizar fila existente
    hoja.getRange(filaExistente, 1, 1, rowValues.length).setValues([rowValues]);
    Logger.log('CicloItem actualizado. id=' + item.id + ' seccion=' + seccion);
  } else {
    // Agregar nueva fila al final
    hoja.appendRow(rowValues);
    Logger.log('CicloItem nuevo. id=' + item.id + ' seccion=' + seccion);
  }

  return _buildSuccessResponse({ message: 'Item guardado', id: item.id, seccion: seccion });
}

/**
 * Elimina un ítem del Ciclo de la hoja CICLO_ITEMS_SHEET.
 * @param {string} seccion - Sección del ítem a eliminar
 * @param {string|number} id - ID del ítem a eliminar
 */
function _eliminarCicloItem(seccion, id) {
  if (!seccion || id === undefined) {
    return _buildErrorResponse(400, 'Faltan campos: seccion o id');
  }

  const ss   = SpreadsheetApp.getActiveSpreadsheet();
  const hoja = ss.getSheetByName(CONFIG.CICLO_ITEMS_SHEET);
  if (!hoja) return _buildSuccessResponse({ message: 'Nada que eliminar (hoja inexistente)' });

  const data    = hoja.getDataRange().getValues();
  const headers = data[0].map(function(h) { return String(h).trim(); });
  const colId   = headers.indexOf('id');
  const colSec  = headers.indexOf('seccion');

  // Recorrer en orden inverso para no desplazar índices al eliminar
  var eliminado = false;
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][colId]) === String(id) &&
        String(data[i][colSec]).toLowerCase() === seccion.toLowerCase()) {
      hoja.deleteRow(i + 1); // +1 para 1-indexed
      eliminado = true;
      Logger.log('CicloItem eliminado. id=' + id + ' seccion=' + seccion);
      break;
    }
  }

  return _buildSuccessResponse({ message: eliminado ? 'Eliminado' : 'No encontrado', id: id, seccion: seccion });
}

/**
 * Actualiza una clave en la hoja CICLO_CONFIG_SHEET (faseActual o enfasis).
 * @param {string} clave  - Nombre de la clave a actualizar
 * @param {string} valor  - Nuevo valor
 */
function _actualizarCicloConfig(clave, valor) {
  const ss   = SpreadsheetApp.getActiveSpreadsheet();
  let hoja   = ss.getSheetByName(CONFIG.CICLO_CONFIG_SHEET);
  if (!hoja) hoja = _crearHojaCicloConfig(ss);

  const data = hoja.getDataRange().getValues();

  // Buscar la fila con esa clave (columna 0)
  var filaEncontrada = -1;
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === clave) {
      filaEncontrada = i + 1; // 1-indexed
      break;
    }
  }

  if (filaEncontrada > 0) {
    hoja.getRange(filaEncontrada, 2).setValue(valor);
  } else {
    hoja.appendRow([clave, valor]);
  }

  Logger.log('CicloConfig actualizado: ' + clave + ' = ' + valor);
  return _buildSuccessResponse({ message: 'Config actualizada', clave: clave, valor: valor });
}

// ── Helpers de creación de hojas ──

function _crearHojaCicloItems(ss) {
  const hoja = ss.insertSheet(CONFIG.CICLO_ITEMS_SHEET);
  hoja.appendRow(['id', 'seccion', 'nombre', 'estado', 'fecha', 'descripcion']);
  hoja.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#4B0082').setFontColor('#FFD700');
  Logger.log('Hoja ' + CONFIG.CICLO_ITEMS_SHEET + ' creada.');
  return hoja;
}

function _crearHojaCicloConfig(ss) {
  const hoja = ss.insertSheet(CONFIG.CICLO_CONFIG_SHEET);
  hoja.appendRow(['clave', 'valor']);
  hoja.appendRow(['faseActual', '1']);
  hoja.appendRow(['enfasis', 'Énfasis']);
  hoja.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#4B0082').setFontColor('#FFD700');
  Logger.log('Hoja ' + CONFIG.CICLO_CONFIG_SHEET + ' creada.');
  return hoja;
}

// ==========================================================================
// MÓDULO: GOOGLE DRIVE
// ==========================================================================

/**
 * Decodifica una imagen Base64, la guarda en la carpeta de Drive configurada,
 * establece permisos públicos y retorna la URL de visualización.
 *
 * @param {string} base64String - La imagen en formato Base64 (puede incluir el prefijo data:image/...;base64,).
 * @param {string} rut - El RUT del pionero, usado para nombrar el archivo.
 * @returns {{success: boolean, url?: string, fileId?: string, error?: string}}
 */
function _guardarImagenEnDrive(base64String, rut) {
  try {
    // a) Limpiar el prefijo Data URI si existe (ej: "data:image/jpeg;base64,")
    let base64Data = base64String;
    let mimeType = "image/jpeg"; // Tipo MIME por defecto

    const dataUriMatch = base64String.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
    if (dataUriMatch) {
      mimeType = dataUriMatch[1];
      base64Data = dataUriMatch[2];
    }

    // Determinar extensión del archivo según el MIME type
    const extensionMap = {
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/png": "png",
      "image/gif": "gif",
      "image/webp": "webp",
    };
    const extension = extensionMap[mimeType] || "jpg";
    const nombreArchivo = `${rut}_foto.${extension}`;

    // b) Decodificar Base64 a bytes
    const decodedBytes = Utilities.base64Decode(base64Data);
    const blob = Utilities.newBlob(decodedBytes, mimeType, nombreArchivo);

    // c) Obtener la carpeta de destino en Drive
    let carpeta;
    try {
      carpeta = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
    } catch (folderError) {
      return { success: false, error: "No se pudo acceder a la carpeta de Drive (ID: " + CONFIG.DRIVE_FOLDER_ID + "). Verifica el ID y los permisos." };
    }

    // d) Eliminar archivo previo con el mismo nombre si existe (evitar duplicados)
    const archivosExistentes = carpeta.getFilesByName(nombreArchivo);
    while (archivosExistentes.hasNext()) {
      archivosExistentes.next().setTrashed(true);
      Logger.log("Archivo previo eliminado: " + nombreArchivo);
    }

    // e) Crear el nuevo archivo en Drive
    const archivo = carpeta.createFile(blob);

    // f) Establecer permisos PÚBLICOS (cualquier persona con el enlace puede ver)
    archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

    // g) Construir URL de descarga/visualización directa
    const fileId = archivo.getId();
    // URL optimizada para visualización directa (compatible con cached_network_image en Flutter)
    const urlVisualizacion = `https://drive.google.com/uc?export=view&id=${fileId}`;

    Logger.log(`Imagen guardada en Drive. Nombre: ${nombreArchivo}, ID: ${fileId}`);

    return {
      success: true,
      url: urlVisualizacion,
      fileId: fileId,
      fileName: nombreArchivo,
    };

  } catch (error) {
    Logger.log("Error en _guardarImagenEnDrive: " + error.toString());
    return { success: false, error: error.message };
  }
}

// ==========================================================================
// MÓDULO: GOOGLE SHEETS
// ==========================================================================

/**
 * Busca al pionero por RUT en la hoja "Datos_Pioneros" y actualiza
 * la celda de la columna "Foto" con la URL de la imagen.
 *
 * @param {string} rut - El RUT limpio del pionero a buscar.
 * @param {string} fotoUrl - La URL pública de la imagen en Drive.
 * @returns {{success: boolean, fila?: number, error?: string}}
 */
function _actualizarFotoEnSheets(rut, fotoUrl) {
  try {
    // a) Obtener la hoja activa del Spreadsheet
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    const hoja = spreadsheet.getSheetByName(CONFIG.SHEET_NAME);

    if (!hoja) {
      return {
        success: false,
        error: `No se encontró la hoja '${CONFIG.SHEET_NAME}' en el Spreadsheet.`,
      };
    }

    // b) Obtener todos los datos de la hoja para buscar columnas y filas
    const datosCompletos = hoja.getDataRange().getValues();

    if (datosCompletos.length === 0) {
      return { success: false, error: "La hoja está vacía, no hay encabezados." };
    }

    // c) Leer la fila de encabezados (primera fila) y encontrar los índices de columna
    const encabezados = datosCompletos[0].map((h) => String(h).trim().toUpperCase());
    const colRut = encabezados.indexOf(CONFIG.RUT_COLUMN_HEADER.toUpperCase());
    const colFoto = encabezados.indexOf(CONFIG.FOTO_COLUMN_HEADER.toUpperCase());

    if (colRut === -1) {
      return {
        success: false,
        error: `Columna '${CONFIG.RUT_COLUMN_HEADER}' no encontrada. Encabezados disponibles: [${encabezados.join(", ")}]`,
      };
    }
    if (colFoto === -1) {
      return {
        success: false,
        error: `Columna '${CONFIG.FOTO_COLUMN_HEADER}' no encontrada. Encabezados disponibles: [${encabezados.join(", ")}]`,
      };
    }

    // d) Buscar la fila que coincide con el RUT (búsqueda insensible a mayúsculas/puntos)
    let filaEncontrada = -1;
    for (let i = 1; i < datosCompletos.length; i++) {
      const rutEnHoja = String(datosCompletos[i][colRut])
        .trim()
        .replace(/\./g, "")
        .toUpperCase();

      if (rutEnHoja === rut) {
        filaEncontrada = i + 1; // +1 porque getValues() es 0-indexed pero Sheets es 1-indexed
        break;
      }
    }

    if (filaEncontrada === -1) {
      return {
        success: false,
        error: `No se encontró ningún pionero con el RUT '${rut}' en la hoja '${CONFIG.SHEET_NAME}'.`,
      };
    }

    // e) Actualizar la celda de la columna "Foto" en la fila encontrada
    // colFoto es 0-indexed, Sheets usa 1-indexed → colFoto + 1
    hoja.getRange(filaEncontrada, colFoto + 1).setValue(fotoUrl);

    Logger.log(`Foto actualizada en Sheets. RUT: ${rut}, Fila: ${filaEncontrada}, URL: ${fotoUrl}`);

    return {
      success: true,
      fila: filaEncontrada,
    };

  } catch (error) {
    Logger.log("Error en _actualizarFotoEnSheets: " + error.toString());
    return { success: false, error: error.message };
  }
}

// ==========================================================================
// HELPERS: CONSTRUCTORES DE RESPUESTA JSON
// ==========================================================================

/**
 * Construye una respuesta JSON de ÉXITO (HTTP 200).
 * @param {Object} data - Los datos a incluir en la respuesta.
 * @returns {ContentService.TextOutput}
 */
function _buildSuccessResponse(data) {
  const response = {
    status: "success",
    code: 200,
    data: data,
  };
  Logger.log("Respuesta exitosa: " + JSON.stringify(response));
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Construye una respuesta JSON de ERROR con el código HTTP especificado.
 * @param {number} code - El código de error HTTP (ej: 400, 500).
 * @param {string} message - El mensaje descriptivo del error.
 * @returns {ContentService.TextOutput}
 */
function _buildErrorResponse(code, message) {
  const response = {
    status: "error",
    code: code,
    message: message,
  };
  Logger.log("Respuesta de error (" + code + "): " + message);
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==========================================================================
// MÓDULO: CICLO DE PROGRAMA
// ==========================================================================

/**
 * Devuelve el estado completo del Ciclo (config + items) desde Sheets.
 * GET ?action=getCiclo
 */
function _leerCiclo() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // ── Leer Ciclo_Config (faseActual, enfasis) ──
  let faseActual = 1;
  let enfasis = 'Énfasis';
  const hojaConfig = ss.getSheetByName(CONFIG.CICLO_CONFIG_SHEET);
  if (hojaConfig) {
    const cfg = hojaConfig.getDataRange().getValues();
    cfg.forEach(function(row) {
      if (row[0] === 'faseActual') faseActual = Number(row[1]) || 1;
      if (row[0] === 'enfasis')   enfasis    = String(row[1] || 'Énfasis');
    });
  }

  // ── Leer Ciclo_Items (actividades, proyectos, servicios) ──
  const actividades = [], proyectos = [], servicios = [];
  const hojaItems = ss.getSheetByName(CONFIG.CICLO_ITEMS_SHEET);
  if (hojaItems) {
    const datos = hojaItems.getDataRange().getValues();
    if (datos.length > 1) {
      const heads = datos[0].map(function(h) { return String(h).trim(); });
      datos.slice(1).forEach(function(row) {
        var obj = {};
        heads.forEach(function(k, i) { obj[k] = row[i]; });
        var sec = String(obj['seccion'] || '');
        if (sec === 'actividades') actividades.push(obj);
        else if (sec === 'proyectos') proyectos.push(obj);
        else if (sec === 'servicios')  servicios.push(obj);
      });
    }
  }

  return _buildSuccessResponse({ faseActual: faseActual, enfasis: enfasis, actividades: actividades, proyectos: proyectos, servicios: servicios });
}

/**
 * Guarda (upsert) un ítem del Ciclo en la hoja Ciclo_Items.
 * Columnas: id | seccion | nombre | fecha | descripcion | estado
 */
function _guardarCicloItem(seccion, item) {
  if (!seccion || !item || !item.id) {
    return _buildErrorResponse(400, 'seccion e item.id requeridos');
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = ss.getSheetByName(CONFIG.CICLO_ITEMS_SHEET);
  if (!hoja) {
    hoja = ss.insertSheet(CONFIG.CICLO_ITEMS_SHEET);
    hoja.appendRow(['id', 'seccion', 'nombre', 'fecha', 'descripcion', 'estado']);
  }

  const datos = hoja.getDataRange().getValues();
  const heads = datos[0].map(function(h) { return String(h).trim(); });
  const colId = heads.indexOf('id');

  // Buscar fila existente
  var filaExistente = -1;
  for (var i = 1; i < datos.length; i++) {
    if (String(datos[i][colId]) === String(item.id)) { filaExistente = i + 1; break; }
  }

  const fila = [
    String(item.id || ''),
    String(seccion),
    String(item.nombre || ''),
    String(item.fecha || ''),
    String(item.descripcion || ''),
    String(item.estado || 'pendiente'),
  ];

  if (filaExistente > 0) {
    hoja.getRange(filaExistente, 1, 1, fila.length).setValues([fila]);
  } else {
    hoja.appendRow(fila);
  }

  Logger.log('[Ciclo] Item guardado: ' + JSON.stringify(item));
  return _buildSuccessResponse({ message: 'Item guardado', id: item.id });
}

/**
 * Elimina un ítem del Ciclo por id de la hoja Ciclo_Items.
 */
function _eliminarCicloItem(seccion, id) {
  if (!id) return _buildErrorResponse(400, 'id requerido');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const hoja = ss.getSheetByName(CONFIG.CICLO_ITEMS_SHEET);
  if (!hoja) return _buildSuccessResponse({ message: 'Hoja no existe, nada que eliminar' });

  const datos = hoja.getDataRange().getValues();
  const colId = datos[0].map(function(h) { return String(h).trim(); }).indexOf('id');

  for (var i = datos.length - 1; i >= 1; i--) {
    if (String(datos[i][colId]) === String(id)) {
      hoja.deleteRow(i + 1);
      Logger.log('[Ciclo] Item eliminado id=' + id);
      return _buildSuccessResponse({ message: 'Item eliminado', id: id });
    }
  }
  return _buildSuccessResponse({ message: 'Item no encontrado (ya eliminado?)', id: id });
}

/**
 * Actualiza un campo de configuración del Ciclo (faseActual | enfasis) en Ciclo_Config.
 * Formato de la hoja: clave | valor (una fila por clave)
 */
function _actualizarCicloConfig(clave, valor) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = ss.getSheetByName(CONFIG.CICLO_CONFIG_SHEET);
  if (!hoja) {
    hoja = ss.insertSheet(CONFIG.CICLO_CONFIG_SHEET);
    hoja.appendRow(['clave', 'valor']);
  }

  const datos = hoja.getDataRange().getValues();
  var filaExistente = -1;
  for (var i = 1; i < datos.length; i++) {
    if (String(datos[i][0]).trim() === clave) { filaExistente = i + 1; break; }
  }

  if (filaExistente > 0) {
    hoja.getRange(filaExistente, 2).setValue(valor);
  } else {
    hoja.appendRow([clave, valor]);
  }

  Logger.log('[Ciclo] Config actualizada: ' + clave + ' = ' + valor);
  return _buildSuccessResponse({ message: 'Config actualizada', clave: clave, valor: valor });
}

// ==========================================================================
// FUNCIONES DE PRUEBA LOCAL (Ejecutar manualmente desde el editor de GAS)
// ==========================================================================

/**
 * Prueba manual del doGet → _leerPioneros.
 * Selecciona esta función en el editor y presiona ▶ para ejecutarla.
 * Revisa el resultado en Ver → Registros de ejecución.
 */
function _testDoGet() {
  const mockEvent = { parameter: { action: 'getPioneros' } };
  const resultado = doGet(mockEvent);
  Logger.log('Resultado _testDoGet: ' + resultado.getContent());
}

/**
 * Función de prueba para verificar el script sin necesidad de hacer un POST real.
 * Ejecuta desde el editor de Google Apps Script seleccionando esta función.
 * IMPORTANTE: Reemplaza el valor de BASE64_TEST con una imagen real en Base64.
 */
function _testDoPost() {
  // Imagen PNG de 1x1 pixel transparente en Base64 (para prueba mínima)
  const BASE64_TEST =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

  const mockEvent = {
    postData: {
      contents: JSON.stringify({
        rut: "12.345.678-9",
        nombre: "Juan Pionero",
        imagen_base64: BASE64_TEST,
      }),
    },
  };

  const resultado = doPost(mockEvent);
  Logger.log("Resultado del test: " + resultado.getContent());
}
