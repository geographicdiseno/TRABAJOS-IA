/**
 * ============================================================================
 * AVANZADA ALEGRE JUVENTUD — Backend Oficial Google Apps Script (Web / PWA Vue 3)
 * ============================================================================
 * Archivo de respaldo oficial para copiar y pegar en Google Sheets.
 *
 * INSTRUCCIONES DE DESPLIEGUE PASO A PASO:
 * ----------------------------------------------------------------------------
 * 1. Abre tu hoja de cálculo de Google Sheets (donde viven los datos de Pioneros).
 * 2. En el menú superior ve a: Extensiones → Apps Script.
 * 3. Borra todo el código existente en el editor (Código.gs) y pega COMPLETO
 *    el contenido de este archivo.
 * 4. IMPORTANTE: Cambia el valor de CONFIG.STAFF_PIN (más abajo) por el PIN
 *    secreto real de tu staff ANTES de desplegar.
 * 5. Guarda los cambios (Ctrl + S o ícono del disquete).
 * 6. Haz clic en el botón azul "Implementar" → "Nueva implementación"
 *    (si ya tenías una URL activa y quieres mantenerla, usa
 *    "Implementar" → "Administrar implementaciones" → ícono lápiz → "Nueva versión").
 * 7. Configura la implementación así:
 *      - Seleccionar tipo: Aplicación web
 *      - Descripción: Backend AppPioneros v2 (con PIN staff)
 *      - Ejecutar como: Yo (tu cuenta de Google)
 *      - Quién tiene acceso: Cualquier persona
 * 8. Haz clic en "Implementar". Si es la primera vez, acepta los permisos de
 *    Google Sheets y Google Drive ("Configuración avanzada" → "Ir a proyecto").
 * 9. Copia la URL de la Aplicación Web generada (termina en /exec) y pégala en
 *    el archivo `.env` del proyecto web en la variable:
 *      VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/TU_ID/exec
 * ============================================================================
 */

// ============================================================================
// 1. CONFIGURACIÓN CENTRALIZADA
// ============================================================================
const CONFIG = {
  // ⚠️ IMPORTANTE: Cambia este valor por el PIN secreto del staff ANTES de desplegar.
  STAFF_PIN: '2026',

  // ID de la carpeta de Google Drive donde se almacenan las fotos de pioneros.
  DRIVE_FOLDER_ID: '1roZpVSGOTBVSkpzhsnT7xaUTBoUIZeof',

  // Carpetas de Google Drive para PDFs de Progresión (respaldo histórico).
  DRIVE_FOLDER_PASO_CLAN_ID: '10pY8do18e6_r7nZoTsQrXjasTMoZQbR6',
  DRIVE_FOLDER_CONSEJO_ID: '1mZ-_nsOWNVhwVGJS5W4Y_2xUXZCQ2lKH',

  // Nombres REALES de las hojas en Google Sheets (coinciden con Apppioneros.xlsx).
  SHEET_PIONEROS: 'Pioneros',
  SHEET_PROGRESION: 'Progresion',
  SHEET_CICLO_ITEMS: 'Ciclo',
  SHEET_CICLO_CONFIG: 'Config',
  SHEET_ACCESOS: 'Accesos',

  // Sal interna para derivar publicId opaco (pio_<hash>) sin exponer RUTs a beneficiarios.
  PUBLIC_ID_SALT: 'AJ_PIONEROS_2026_PRIV',
};

const PIONEROS_HEADERS = [
  'nombre',
  'RUT',
  'FechaNacimiento',
  'etapa',
  'Comunidad',
  'direccion',
  'correo',
  'telefono',
  'foto',
  'COORDS',
];

const PIONEROS_FIELD_ALIASES = {
  RUT: ['rut'],
  Nombre: ['nombre', 'name', 'nombrecompleto'],
  FechaNacimiento: ['fechanacimiento', 'fechadenacimiento', 'nacimiento'],
  Etapa: ['etapa'],
  Comunidad: ['comunidad'],
  Direccion: ['direccion', 'comuna', 'domicilio'],
  Correo: ['correo', 'email', 'correoelectronico'],
  Telefono: ['telefono', 'celular', 'fono'],
  Foto: ['foto', 'fotourl', 'photourl', 'imagen'],
  COORDS: ['coords', 'coordenadas', 'ubicacion'],
};

const PROGRESION_HEADERS = [
  'rut',
  'nombre',
  'competencia',
  'comentario',
  'promesa',
  'lugarpromesa',
  'bitacora',
  'bitacora_fecha',
];

const PROGRESION_FIELD_ALIASES = {
  RUT: ['rut'],
  Nombre: ['nombre', 'name', 'nombrecompleto'],
  Competencia: ['competencia'],
  Comentario: ['comentario', 'comentarios', 'observaciones'],
  Promesa: ['promesa', 'estadopromesa'],
  LugarPromesa: ['lugarpromesa', 'lugardepromesa', 'lugar'],
  Bitacora: ['bitacora', 'bitacorapersonal', 'diariopersonal'],
  BitacoraFecha: ['bitacorafecha', 'bitacora_fecha', 'fechabitacora', 'ultimabitacora'],
};

const CICLO_ITEMS_HEADERS = [
  'id',
  'seccion',
  'nombre',
  'estado',
  'fecha',
  'descripcion',
  'responsable',
  'desarrollo',
  'desarrollo_autor',
  'evaluacion',
];

const CICLO_ITEMS_ALIASES = {
  id: ['id'],
  seccion: ['seccion', 'tipo', 'categoria'],
  nombre: ['nombre', 'titulo', 'title'],
  estado: ['estado', 'status'],
  fecha: ['fecha', 'date'],
  descripcion: ['descripcion', 'detalle', 'description'],
  responsable: ['responsable', 'encargado', 'owner'],
  desarrollo: ['desarrollo', 'ejecucion', 'avance'],
  desarrolloAutor: ['desarrolloautor', 'desarrollo_autor', 'autordesarrollo'],
  evaluacion: ['evaluacion', 'evaluaciones', 'retroalimentacion'],
};

const CICLO_CONFIG_HEADERS = ['clave', 'valor'];

const ACCESOS_HEADERS = ['rut', 'nombre', 'pin', 'activo', 'actualizado'];

const ACCESOS_FIELD_ALIASES = {
  RUT: ['rut'],
  Nombre: ['nombre', 'name', 'nombrecompleto'],
  Pin: ['pin', 'clave', 'codigo'],
  Activo: ['activo', 'habilitado', 'estado'],
  Actualizado: ['actualizado', 'updatedat', 'ultimaactualizacion'],
};

// ============================================================================
// 2. ENTRY POINTS HTTP (doGet / doPost)
// ============================================================================

/**
 * Maneja todas las solicitudes GET:
 * - Sin acción ni type: ping de salud (público).
 * - ?action=verifyPin&pin=XXXX: valida el PIN del staff.
 * - ?action=getPioneros&pin=XXXX: lista de pioneros.
 * - ?action=getCiclo&pin=XXXX (o ?type=ciclo&pin=XXXX): configuración e ítems del ciclo.
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const rawAction = String(params.action || '').trim();
    const rawType = String(params.type || '').trim();

    // Ping de salud sin acción (no requiere PIN)
    if (!rawAction && !rawType) {
      return jsonResponse({
        status: 'ok',
        service: 'AppPioneros Backend',
        version: '3.0.0',
        timestamp: new Date().toISOString(),
      });
    }

    const action = rawAction || (rawType.toLowerCase() === 'ciclo' ? 'getCiclo' : rawType);
    const pin = sanitizePin(params.pin);
    const role = String(params.role || '').trim();
    const publicId = String(params.publicId || '').trim();

    if (action === 'verifyPin') {
      return handleVerifyPin(pin);
    }

    if (action === 'getLoginRoster') {
      return handleGetLoginRoster();
    }

    if (action === 'verifyBeneficiarioPin') {
      return handleVerifyBeneficiarioPin(publicId, pin);
    }

    const session = resolveSession(role, pin, publicId);
    if (!session.ok) {
      return unauthorizedResponse(session.message);
    }

    switch (action) {
      case 'getPioneros':
        return handleGetPioneros(session);

      case 'getCiclo':
        return handleGetCiclo();

      case 'getAccesosStaff':
        if (session.role !== 'staff') {
          return forbiddenResponse('Solo el staff puede consultar los PINes de acceso.');
        }
        return withScriptLock(function () {
          syncAccesosWithPioneros();
          return handleGetAccesosStaff();
        });

      default:
        return jsonResponse({
          status: 'error',
          message: 'Acción GET no reconocida: ' + action,
        });
    }
  } catch (err) {
    return jsonResponse({
      status: 'error',
      message: 'Error interno en GET: ' + (err && err.message ? err.message : String(err)),
    });
  }
}

/**
 * Maneja todas las solicitudes POST.
 * Compatible con Content-Type: text/plain;charset=utf-8 (sin preflight CORS).
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({
        status: 'error',
        message: 'Solicitud POST sin cuerpo de datos.',
      });
    }

    let payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (_parseErr) {
      return jsonResponse({
        status: 'error',
        message: 'El cuerpo de la solicitud no es un JSON válido.',
      });
    }

    if (!payload || typeof payload !== 'object') {
      return jsonResponse({
        status: 'error',
        message: 'Formato de payload inválido.',
      });
    }

    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(payload.action || '').trim();
    const pinFromBody = payload.pin !== undefined && payload.pin !== null ? payload.pin : '';
    const pinFromQuery = params.pin || '';
    const pin = sanitizePin(pinFromBody || pinFromQuery);
    const role = String(payload.role || params.role || '').trim();
    const publicId = String(payload.publicId || params.publicId || '').trim();

    if (action === 'verifyPin') {
      return handleVerifyPin(pin);
    }

    if (action === 'verifyBeneficiarioPin') {
      return handleVerifyBeneficiarioPin(publicId, pin);
    }

    const session = resolveSession(role, pin, publicId);
    if (!session.ok) {
      return unauthorizedResponse(session.message);
    }

    if (!action) {
      return jsonResponse({
        status: 'error',
        message: 'Falta el campo "action" en la solicitud POST.',
      });
    }

    // Acciones exclusivas de Beneficiarios
    if (action === 'appendBitacora') {
      if (session.role !== 'beneficiario') {
        return forbiddenResponse('Esta acción es exclusiva de la cuenta de beneficiario.');
      }
      return withScriptLock(function () {
        return handleAppendBitacora(session, payload);
      });
    }

    if (action === 'updateCicloBeneficiario') {
      if (session.role !== 'beneficiario') {
        return forbiddenResponse('Esta acción es exclusiva de la cuenta de beneficiario.');
      }
      return withScriptLock(function () {
        return handleUpdateCicloBeneficiario(session, payload);
      });
    }

    if (action === 'changeOwnPin') {
      if (session.role !== 'beneficiario') {
        return forbiddenResponse('Solo un beneficiario puede cambiar su PIN individual desde aquí.');
      }
      return withScriptLock(function () {
        return handleChangeOwnPin(session, pin, payload);
      });
    }

    // Acciones exclusivas de Staff
    if (session.role !== 'staff') {
      return forbiddenResponse('No tienes permisos de staff para realizar esta acción.');
    }

    switch (action) {
      case 'saveData':
        return withScriptLock(function () {
          return handleSavePionero(payload);
        });

      case 'deleteData':
        return withScriptLock(function () {
          return handleDeletePionero(payload);
        });

      case 'updateProgression':
        return withScriptLock(function () {
          return handleUpdateProgression(payload);
        });

      case 'uploadPhoto':
        return handleUploadPhoto(payload);

      case 'uploadPdf':
        return handleUploadPdf(payload);

      case 'getPhotosBase64':
        return handleGetPhotosBase64(payload);

      case 'saveCicloItem':
        return withScriptLock(function () {
          return handleSaveCicloItem(payload);
        });

      case 'deleteCicloItem':
        return withScriptLock(function () {
          return handleDeleteCicloItem(payload);
        });

      case 'setCicloFase':
        return withScriptLock(function () {
          return handleSetCicloFase(payload);
        });

      case 'setEnfasis':
        return withScriptLock(function () {
          return handleSetEnfasis(payload);
        });

      case 'saveAccesoStaff':
        return withScriptLock(function () {
          return handleSaveAccesoStaff(payload);
        });

      default:
        return jsonResponse({
          status: 'error',
          message: 'Acción POST no reconocida: ' + action,
        });
    }
  } catch (err) {
    return jsonResponse({
      status: 'error',
      message: 'Error interno en POST: ' + (err && err.message ? err.message : String(err)),
    });
  }
}

// ============================================================================
// 3. AUTENTICACIÓN DUAL (STAFF + BENEFICIARIOS / HOJA Accesos)
// ============================================================================

function isValidPin(pin) {
  return sanitizePin(pin) === sanitizePin(CONFIG.STAFF_PIN);
}

function unauthorizedResponse(message) {
  return jsonResponse({
    status: 'unauthorized',
    code: 401,
    message: message || 'PIN inválido o sesión expirada.',
  });
}

function forbiddenResponse(message) {
  return jsonResponse({
    status: 'forbidden',
    code: 403,
    message: message || 'No tienes permisos para realizar esta acción.',
  });
}

function handleVerifyPin(pin) {
  if (isValidPin(pin)) {
    return jsonResponse({
      status: 'success',
      valid: true,
      role: 'staff',
      message: 'PIN de staff verificado correctamente.',
    });
  }

  return jsonResponse({
    status: 'success',
    valid: false,
    code: 401,
    message: 'PIN de staff inválido.',
  });
}

function loadPioneroByPublicId(publicId) {
  const targetId = String(publicId || '').trim();
  if (!targetId) return null;

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_PIONEROS);
  if (!sheet) return null;

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return null;

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const colMap = buildFieldColumnMap(values[0], PIONEROS_FIELD_ALIASES);

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const isEmpty = row.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    const rawRut = colMap.RUT !== -1 ? String(row[colMap.RUT] || '').trim() : '';
    const nombre = colMap.Nombre !== -1 ? String(row[colMap.Nombre] || '').trim() : '';
    const pid = buildPublicId(rawRut, nombre);
    if (pid && pid === targetId) {
      return {
        publicId: pid,
        rut: rawRut,
        rutNorm: normalizeRut(rawRut),
        nombre: nombre,
        nameNorm: normalizeText(nombre),
        comunidad: colMap.Comunidad !== -1 ? String(row[colMap.Comunidad] || '').trim() : '',
      };
    }
  }

  return null;
}

function loadAccesosIndex() {
  const byRut = {};
  const byName = {};
  const byPublicId = {};
  const rows = [];

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.SHEET_ACCESOS);
  if (!sheet) {
    return { byRut: byRut, byName: byName, byPublicId: byPublicId, rows: rows };
  }

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) {
    return { byRut: byRut, byName: byName, byPublicId: byPublicId, rows: rows };
  }

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const colMap = buildFieldColumnMap(values[0], ACCESOS_FIELD_ALIASES);
  const tz = getSpreadsheetTimeZone();

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const isEmpty = row.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    const rawRut = colMap.RUT !== -1 ? String(row[colMap.RUT] || '').trim() : '';
    const nombre = colMap.Nombre !== -1 ? String(row[colMap.Nombre] || '').trim() : '';
    const pin = colMap.Pin !== -1 ? sanitizePin(row[colMap.Pin]) : '';
    const activo = colMap.Activo !== -1 ? normalizeActivoFlag(row[colMap.Activo]) : 'SI';
    const actualizadoRaw = colMap.Actualizado !== -1 ? row[colMap.Actualizado] : '';
    const actualizado = formatOutputCell(actualizadoRaw, 'actualizado', tz);
    const rutNorm = normalizeRut(rawRut);
    const nameNorm = normalizeText(nombre);
    const publicId = buildPublicId(rawRut, nombre);

    const entry = {
      rowIndex: i + 1,
      rut: rawRut,
      rutNorm: rutNorm,
      nombre: nombre,
      pin: pin,
      activo: activo,
      actualizado: String(actualizado || '').trim(),
      publicId: publicId,
    };

    rows.push(entry);
    if (rutNorm) byRut[rutNorm] = entry;
    if (nameNorm) byName[nameNorm] = entry;
    if (publicId) byPublicId[publicId] = entry;
  }

  return { byRut: byRut, byName: byName, byPublicId: byPublicId, rows: rows };
}

function resolveSession(roleRaw, pinRaw, publicIdRaw) {
  const roleNorm = String(roleRaw || '').trim().toLowerCase();
  const pin = sanitizePin(pinRaw);
  const publicId = String(publicIdRaw || '').trim();

  if (roleNorm === 'beneficiario' || publicId) {
    if (!publicId || !pin) {
      return {
        ok: false,
        code: 401,
        message: 'Debes seleccionar tu nombre e ingresar tu PIN individual.',
      };
    }

    const pionero = loadPioneroByPublicId(publicId);
    if (!pionero) {
      return {
        ok: false,
        code: 401,
        message: 'No se encontró tu cuenta de pioner@.',
      };
    }

    const accesos = loadAccesosIndex();
    const acceso =
      (pionero.rutNorm && accesos.byRut[pionero.rutNorm]) ||
      (pionero.nameNorm && accesos.byName[pionero.nameNorm]) ||
      accesos.byPublicId[pionero.publicId] ||
      null;

    if (!acceso || acceso.activo === 'NO') {
      return {
        ok: false,
        code: 401,
        message: 'Tu acceso aún no está habilitado. Consulta con el equipo de dirigentes.',
      };
    }

    if (!acceso.pin) {
      return {
        ok: false,
        code: 401,
        message: 'Aún no tienes un PIN asignado. Pídelo al equipo de dirigentes.',
      };
    }

    if (acceso.pin !== pin) {
      return {
        ok: false,
        code: 401,
        message: 'PIN individual incorrecto.',
      };
    }

    return {
      ok: true,
      role: 'beneficiario',
      publicId: pionero.publicId,
      rut: pionero.rut,
      rutNorm: pionero.rutNorm,
      nombre: pionero.nombre,
      comunidad: pionero.comunidad,
    };
  }

  if (isValidPin(pin)) {
    return {
      ok: true,
      role: 'staff',
    };
  }

  return {
    ok: false,
    code: 401,
    message: 'PIN de staff inválido.',
  };
}

function handleGetLoginRoster() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_PIONEROS);
  if (!sheet || sheet.getLastRow() <= 1 || sheet.getLastColumn() === 0) {
    return jsonResponse({ status: 'success', data: [] });
  }

  const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
  const colMap = buildFieldColumnMap(values[0], PIONEROS_FIELD_ALIASES);
  const accesos = loadAccesosIndex();
  const roster = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const isEmpty = row.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    const rawRut = colMap.RUT !== -1 ? String(row[colMap.RUT] || '').trim() : '';
    const nombre = colMap.Nombre !== -1 ? String(row[colMap.Nombre] || '').trim() : '';
    const comunidad = colMap.Comunidad !== -1 ? String(row[colMap.Comunidad] || '').trim() : '';
    if (!nombre) continue;

    const publicId = buildPublicId(rawRut, nombre);
    if (!publicId) continue;

    const rutNorm = normalizeRut(rawRut);
    const nameNorm = normalizeText(nombre);
    const acceso =
      (rutNorm && accesos.byRut[rutNorm]) ||
      (nameNorm && accesos.byName[nameNorm]) ||
      accesos.byPublicId[publicId] ||
      null;

    if (acceso && acceso.activo === 'NO') continue;

    roster.push({
      publicId: publicId,
      nombre: nombre,
      comunidad: comunidad,
      hasPin: Boolean(acceso && acceso.pin),
    });
  }

  roster.sort(function (a, b) {
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return jsonResponse({
    status: 'success',
    data: roster,
  });
}

function handleVerifyBeneficiarioPin(publicId, pin) {
  const session = resolveSession('beneficiario', pin, publicId);
  if (session.ok) {
    return jsonResponse({
      status: 'success',
      valid: true,
      role: 'beneficiario',
      profile: {
        publicId: session.publicId,
        nombre: session.nombre,
        comunidad: session.comunidad,
      },
      message: 'Acceso verificado correctamente.',
    });
  }

  return jsonResponse({
    status: 'success',
    valid: false,
    code: 401,
    message: session.message || 'PIN individual incorrecto.',
  });
}

function syncAccesosWithPioneros() {
  const pSheet = getOrCreateSheet(CONFIG.SHEET_PIONEROS, PIONEROS_HEADERS);
  const aSheet = getOrCreateSheet(CONFIG.SHEET_ACCESOS, ACCESOS_HEADERS);
  const aHeaders = ensureSheetHeaders(aSheet, ACCESOS_HEADERS, ACCESOS_FIELD_ALIASES);
  const aMap = buildFieldColumnMap(aHeaders, ACCESOS_FIELD_ALIASES);

  const pLastRow = pSheet.getLastRow();
  const pLastCol = pSheet.getLastColumn();
  if (pLastRow <= 1 || pLastCol === 0) return;

  const pValues = pSheet.getRange(1, 1, pLastRow, pLastCol).getValues();
  const pMap = buildFieldColumnMap(pValues[0], PIONEROS_FIELD_ALIASES);
  const accesos = loadAccesosIndex();
  let nextRowIndex = aSheet.getLastRow() + 1;

  for (let i = 1; i < pValues.length; i++) {
    const row = pValues[i];
    const isEmpty = row.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    const rawRut = pMap.RUT !== -1 ? String(row[pMap.RUT] || '').trim() : '';
    const nombre = pMap.Nombre !== -1 ? String(row[pMap.Nombre] || '').trim() : '';
    if (!rawRut && !nombre) continue;

    const rutNorm = normalizeRut(rawRut);
    const nameNorm = normalizeText(nombre);
    const existing =
      (rutNorm && accesos.byRut[rutNorm]) ||
      (nameNorm && accesos.byName[nameNorm]) ||
      null;

    if (existing) {
      if (aMap.Nombre !== -1 && nombre && existing.nombre !== nombre) {
        aSheet.getRange(existing.rowIndex, aMap.Nombre + 1).setValue(nombre);
        existing.nombre = nombre;
      }
      continue;
    }

    const rowValues = new Array(aHeaders.length).fill('');
    if (aMap.RUT !== -1) rowValues[aMap.RUT] = rawRut;
    if (aMap.Nombre !== -1) rowValues[aMap.Nombre] = nombre;
    if (aMap.Pin !== -1) rowValues[aMap.Pin] = '';
    if (aMap.Activo !== -1) rowValues[aMap.Activo] = 'SI';
    if (aMap.Actualizado !== -1) rowValues[aMap.Actualizado] = '';

    writeRowPreservingTextColumns(
      aSheet,
      nextRowIndex,
      rowValues,
      [aMap.RUT, aMap.Pin, aMap.Actualizado]
    );
    const newEntry = {
      rowIndex: nextRowIndex,
      rut: rawRut,
      rutNorm: rutNorm,
      nombre: nombre,
      pin: '',
      activo: 'SI',
      actualizado: '',
      publicId: buildPublicId(rawRut, nombre),
    };
    if (rutNorm) accesos.byRut[rutNorm] = newEntry;
    if (nameNorm) accesos.byName[nameNorm] = newEntry;
    nextRowIndex++;
  }
}

function upsertAccesoRow(rawRut, nombre, data) {
  const cleanRutVal = String(rawRut || '').trim();
  const cleanNameVal = String(nombre || '').trim();
  const targetRutNorm = normalizeRut(cleanRutVal);
  const targetNameNorm = normalizeText(cleanNameVal);
  if (!targetRutNorm && !targetNameNorm) return null;

  const sheet = getOrCreateSheet(CONFIG.SHEET_ACCESOS, ACCESOS_HEADERS);
  const headers = ensureSheetHeaders(sheet, ACCESOS_HEADERS, ACCESOS_FIELD_ALIASES);
  const colMap = buildFieldColumnMap(headers, ACCESOS_FIELD_ALIASES);
  const lastRow = sheet.getLastRow();

  let matchRowIndex = -1;
  let existingRow = null;

  if (lastRow > 1) {
    const allRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    if (targetRutNorm && colMap.RUT !== -1) {
      for (let i = 0; i < allRows.length; i++) {
        if (normalizeRut(allRows[i][colMap.RUT]) === targetRutNorm) {
          matchRowIndex = i + 2;
          existingRow = allRows[i].slice();
          break;
        }
      }
    }
    if (matchRowIndex === -1 && targetNameNorm && colMap.Nombre !== -1) {
      for (let i = 0; i < allRows.length; i++) {
        if (normalizeText(allRows[i][colMap.Nombre]) === targetNameNorm) {
          matchRowIndex = i + 2;
          existingRow = allRows[i].slice();
          break;
        }
      }
    }
  }

  const rowValues = existingRow ? existingRow : new Array(headers.length).fill('');
  if (colMap.RUT !== -1 && cleanRutVal) rowValues[colMap.RUT] = cleanRutVal;
  if (colMap.Nombre !== -1 && cleanNameVal) rowValues[colMap.Nombre] = cleanNameVal;

  if (!existingRow && colMap.Activo !== -1 && !rowValues[colMap.Activo]) {
    rowValues[colMap.Activo] = 'SI';
  }

  const payload = data || {};
  if (payload.pin !== undefined && colMap.Pin !== -1) {
    rowValues[colMap.Pin] = sanitizePin(payload.pin);
  }
  if (payload.activo !== undefined && colMap.Activo !== -1) {
    rowValues[colMap.Activo] = normalizeActivoFlag(payload.activo);
  }
  if (payload.actualizado !== undefined && colMap.Actualizado !== -1) {
    rowValues[colMap.Actualizado] = String(payload.actualizado || '').trim();
  }

  const targetRow = matchRowIndex !== -1 ? matchRowIndex : lastRow + 1;
  writeRowPreservingTextColumns(
    sheet,
    targetRow,
    rowValues,
    [colMap.RUT, colMap.Pin, colMap.Actualizado]
  );

  const outRut = colMap.RUT !== -1 ? String(rowValues[colMap.RUT] || '').trim() : cleanRutVal;
  const outNombre = colMap.Nombre !== -1 ? String(rowValues[colMap.Nombre] || '').trim() : cleanNameVal;
  const outPin = colMap.Pin !== -1 ? sanitizePin(rowValues[colMap.Pin]) : '';
  const outActivo = colMap.Activo !== -1 ? normalizeActivoFlag(rowValues[colMap.Activo]) : 'SI';
  const outActualizado = colMap.Actualizado !== -1 ? String(rowValues[colMap.Actualizado] || '').trim() : '';

  return {
    rut: outRut,
    nombre: outNombre,
    publicId: buildPublicId(outRut, outNombre),
    pin: outPin,
    activo: outActivo,
    hasPin: Boolean(outPin),
    actualizado: outActualizado,
  };
}

function handleGetAccesosStaff() {
  const pSheet = getOrCreateSheet(CONFIG.SHEET_PIONEROS, PIONEROS_HEADERS);
  const accesos = loadAccesosIndex();
  const comunidadByRut = {};
  const comunidadByName = {};

  if (pSheet.getLastRow() > 1 && pSheet.getLastColumn() > 0) {
    const pValues = pSheet.getRange(1, 1, pSheet.getLastRow(), pSheet.getLastColumn()).getValues();
    const pMap = buildFieldColumnMap(pValues[0], PIONEROS_FIELD_ALIASES);
    for (let i = 1; i < pValues.length; i++) {
      const row = pValues[i];
      const rawRut = pMap.RUT !== -1 ? String(row[pMap.RUT] || '').trim() : '';
      const nombre = pMap.Nombre !== -1 ? String(row[pMap.Nombre] || '').trim() : '';
      const com = pMap.Comunidad !== -1 ? String(row[pMap.Comunidad] || '').trim() : '';
      if (rawRut) comunidadByRut[normalizeRut(rawRut)] = com;
      if (nombre) comunidadByName[normalizeText(nombre)] = com;
    }
  }

  const data = accesos.rows.map(function (entry) {
    const comunidad =
      (entry.rutNorm && comunidadByRut[entry.rutNorm]) ||
      (normalizeText(entry.nombre) && comunidadByName[normalizeText(entry.nombre)]) ||
      '';
    return {
      rut: entry.rut,
      nombre: entry.nombre,
      comunidad: comunidad,
      publicId: entry.publicId,
      pin: entry.pin,
      activo: entry.activo,
      hasPin: Boolean(entry.pin),
      actualizado: entry.actualizado,
    };
  });

  data.sort(function (a, b) {
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return jsonResponse({
    status: 'success',
    data: data,
  });
}

function handleSaveAccesoStaff(payload) {
  const rawRut = String(payload.rut || '').trim();
  const rawNombre = String(payload.nombre || '').trim();
  if (!normalizeRut(rawRut) && !normalizeText(rawNombre)) {
    return jsonResponse({
      status: 'error',
      message: 'Debes indicar el RUT o Nombre del pionero.',
    });
  }

  const updateData = { actualizado: new Date().toISOString() };
  if (payload.pin !== undefined) {
    const cleanPin = sanitizePin(payload.pin);
    if (cleanPin !== '' && !isValidBeneficiarioPinFormat(cleanPin)) {
      return jsonResponse({
        status: 'error',
        message: 'El PIN debe ser numérico y tener entre 4 y 8 dígitos.',
      });
    }
    updateData.pin = cleanPin;
  }

  if (payload.activo !== undefined) {
    updateData.activo = normalizeActivoFlag(payload.activo);
  }

  const updated = upsertAccesoRow(rawRut, rawNombre, updateData);
  return jsonResponse({
    status: 'success',
    acceso: updated,
    message: 'Acceso actualizado correctamente.',
  });
}

function handleChangeOwnPin(session, currentSessionPin, payload) {
  const currentPin = sanitizePin(payload.currentPin);
  const newPin = sanitizePin(payload.newPin);

  if (!currentPin || currentPin !== sanitizePin(currentSessionPin)) {
    return jsonResponse({
      status: 'error',
      message: 'Tu PIN actual no coincide.',
    });
  }

  if (!isValidBeneficiarioPinFormat(newPin)) {
    return jsonResponse({
      status: 'error',
      message: 'El nuevo PIN debe ser numérico y tener entre 4 y 8 dígitos.',
    });
  }

  const updated = upsertAccesoRow(session.rut, session.nombre, {
    pin: newPin,
    activo: 'SI',
    actualizado: new Date().toISOString(),
  });

  if (!updated) {
    return jsonResponse({
      status: 'error',
      message: 'No se pudo actualizar tu PIN.',
    });
  }

  return jsonResponse({
    status: 'success',
    message: 'Tu PIN individual fue actualizado.',
  });
}

// ============================================================================
// 4. GESTIÓN DE PIONEROS (Pioneros + Progresion)
// ============================================================================

function loadProgresionIndex() {
  const byRut = {};
  const byName = {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.SHEET_PROGRESION);
  if (!sheet) return { byRut: byRut, byName: byName };

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return { byRut: byRut, byName: byName };

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const colMap = buildFieldColumnMap(values[0], PROGRESION_FIELD_ALIASES);
  const tz = getSpreadsheetTimeZone();

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const isRowEmpty = row.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isRowEmpty) continue;

    const rawBitFecha = colMap.BitacoraFecha !== -1 ? row[colMap.BitacoraFecha] : '';
    const entry = {
      Competencia: colMap.Competencia !== -1 ? String(row[colMap.Competencia] || '').trim() : '',
      Comentario: colMap.Comentario !== -1 ? String(row[colMap.Comentario] || '').trim() : '',
      Promesa: colMap.Promesa !== -1 ? String(row[colMap.Promesa] || '').trim() : '',
      LugarPromesa: colMap.LugarPromesa !== -1 ? String(row[colMap.LugarPromesa] || '').trim() : '',
      Bitacora: colMap.Bitacora !== -1 ? String(row[colMap.Bitacora] || '').trim() : '',
      BitacoraFecha: String(formatOutputCell(rawBitFecha, 'bitacorafecha', tz) || '').trim(),
    };

    const rutNorm = colMap.RUT !== -1 ? normalizeRut(row[colMap.RUT]) : '';
    const nameNorm = colMap.Nombre !== -1 ? normalizeText(row[colMap.Nombre]) : '';

    if (rutNorm) byRut[rutNorm] = entry;
    if (nameNorm) byName[nameNorm] = entry;
  }

  return { byRut: byRut, byName: byName };
}

function handleGetPioneros(session) {
  const sheet = getOrCreateSheet(CONFIG.SHEET_PIONEROS, PIONEROS_HEADERS);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastRow <= 1 || lastCol === 0) {
    return jsonResponse({ status: 'success', data: [] });
  }

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const rawHeaders = values[0];
  const canonicalKeys = rawHeaders.map(function (header) {
    return resolveCanonicalHeader(header, PIONEROS_FIELD_ALIASES) || String(header || '').trim();
  });

  const progIndex = loadProgresionIndex();
  const tz = getSpreadsheetTimeZone();
  const isBeneficiario = Boolean(session && session.role === 'beneficiario');
  const data = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const isRowEmpty = row.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isRowEmpty) continue;

    const record = {};
    for (let c = 0; c < canonicalKeys.length; c++) {
      const key = canonicalKeys[c];
      if (!key) continue;
      record[key] = formatOutputCell(row[c], key, tz);
    }

    const rutNorm = normalizeRut(record.RUT || '');
    const nameNorm = normalizeText(record.Nombre || '');
    const prog = (rutNorm && progIndex.byRut[rutNorm]) || (nameNorm && progIndex.byName[nameNorm]) || null;

    if (prog) {
      record.Competencia = prog.Competencia || record.Competencia || '';
      record.Comentario = prog.Comentario || record.Comentario || '';
      record.Promesa = prog.Promesa || record.Promesa || 'No promesado';
      record.LugarPromesa = prog.LugarPromesa || record.LugarPromesa || '';
      record.Bitacora = prog.Bitacora || '';
      record.BitacoraFecha = prog.BitacoraFecha || '';
    } else {
      record.Competencia = record.Competencia || '';
      record.Comentario = record.Comentario || '';
      record.Promesa = record.Promesa || 'No promesado';
      record.LugarPromesa = record.LugarPromesa || '';
      record.Bitacora = '';
      record.BitacoraFecha = '';
    }

    const publicId = buildPublicId(record.RUT || '', record.Nombre || '');
    record.publicId = publicId;

    if (isBeneficiario) {
      const isSelf = Boolean(publicId && session.publicId && publicId === session.publicId);
      record.isSelf = isSelf;
      // Seguridad en servidor: las notas del staff JAMÁS se envían a un beneficiario.
      record.Comentario = '';
      if (!isSelf) {
        record.RUT = '';
        record.Bitacora = '';
        record.BitacoraFecha = '';
      }
    } else {
      record.isSelf = false;
    }

    data.push(record);
  }

  return jsonResponse({
    status: 'success',
    data: data,
  });
}

function upsertProgresionRow(rawRut, nombre, progData) {
  const targetRutNorm = normalizeRut(rawRut);
  const targetNameNorm = normalizeText(nombre);
  if (!targetRutNorm && !targetNameNorm) return false;

  const sheet = getOrCreateSheet(CONFIG.SHEET_PROGRESION, PROGRESION_HEADERS);
  const headers = ensureSheetHeaders(sheet, PROGRESION_HEADERS, PROGRESION_FIELD_ALIASES);
  const colMap = buildFieldColumnMap(headers, PROGRESION_FIELD_ALIASES);
  const lastRow = sheet.getLastRow();

  let matchRowIndex = -1;
  let existingRow = null;

  if (lastRow > 1) {
    const allRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    if (targetRutNorm && colMap.RUT !== -1) {
      for (let i = 0; i < allRows.length; i++) {
        if (normalizeRut(allRows[i][colMap.RUT]) === targetRutNorm) {
          matchRowIndex = i + 2;
          existingRow = allRows[i].slice();
          break;
        }
      }
    }
    if (matchRowIndex === -1 && targetNameNorm && colMap.Nombre !== -1) {
      for (let i = 0; i < allRows.length; i++) {
        if (normalizeText(allRows[i][colMap.Nombre]) === targetNameNorm) {
          matchRowIndex = i + 2;
          existingRow = allRows[i].slice();
          break;
        }
      }
    }
  }

  const rowValues = existingRow ? existingRow : new Array(headers.length).fill('');
  if (colMap.RUT !== -1 && rawRut) rowValues[colMap.RUT] = rawRut;
  if (colMap.Nombre !== -1 && nombre) rowValues[colMap.Nombre] = nombre;

  if (progData.competencia !== undefined && colMap.Competencia !== -1) {
    rowValues[colMap.Competencia] = String(progData.competencia || '').trim();
  }
  if (progData.comentario !== undefined && colMap.Comentario !== -1) {
    rowValues[colMap.Comentario] = String(progData.comentario || '').trim();
  }
  if (progData.promesa !== undefined && colMap.Promesa !== -1) {
    rowValues[colMap.Promesa] = String(progData.promesa || 'No promesado').trim();
  } else if (!existingRow && colMap.Promesa !== -1 && !rowValues[colMap.Promesa]) {
    rowValues[colMap.Promesa] = 'No promesado';
  }
  if (progData.lugarPromesa !== undefined && colMap.LugarPromesa !== -1) {
    rowValues[colMap.LugarPromesa] = String(progData.lugarPromesa || '').trim();
  }
  if (progData.bitacora !== undefined && colMap.Bitacora !== -1) {
    rowValues[colMap.Bitacora] = String(progData.bitacora || '').trim();
  }
  if (progData.bitacoraFecha !== undefined && colMap.BitacoraFecha !== -1) {
    rowValues[colMap.BitacoraFecha] = String(progData.bitacoraFecha || '').trim();
  }

  const targetRow = matchRowIndex !== -1 ? matchRowIndex : lastRow + 1;
  writeRowPreservingTextColumns(sheet, targetRow, rowValues, [colMap.RUT, colMap.BitacoraFecha]);
  return true;
}

function handleAppendBitacora(session, payload) {
  const texto = String(payload.texto || '').trim();
  if (!texto) {
    return jsonResponse({
      status: 'error',
      message: 'Escribe un apunte antes de guardar en tu bitácora.',
    });
  }
  if (texto.length > 4000) {
    return jsonResponse({
      status: 'error',
      message: 'El apunte supera el máximo permitido (4000 caracteres).',
    });
  }

  const progIndex = loadProgresionIndex();
  const prevEntry =
    (session.rutNorm && progIndex.byRut[session.rutNorm]) ||
    (normalizeText(session.nombre) && progIndex.byName[normalizeText(session.nombre)]) ||
    null;

  const now = new Date();
  const prevBitacora = prevEntry && prevEntry.Bitacora ? String(prevEntry.Bitacora).trim() : '';
  const nuevaEntrada = '[' + formatDisplayTimestamp(now) + ']\n' + texto;
  const nextBitacora = prevBitacora ? (prevBitacora + '\n\n' + nuevaEntrada) : nuevaEntrada;
  const nextFecha = now.toISOString();

  upsertProgresionRow(session.rut, session.nombre, {
    bitacora: nextBitacora,
    bitacoraFecha: nextFecha,
  });

  return jsonResponse({
    status: 'success',
    bitacora: nextBitacora,
    bitacoraFecha: nextFecha,
    message: 'Apunte agregado a tu Bitácora Personal.',
  });
}

function handleSavePionero(payload) {
  const rawRut = String(payload.rut !== undefined ? payload.rut : (payload.RUT || '')).trim();
  const targetRutNorm = normalizeRut(rawRut);

  if (!targetRutNorm) {
    return jsonResponse({
      status: 'error',
      message: 'El campo RUT es obligatorio para guardar un pionero.',
    });
  }

  const sheet = getOrCreateSheet(CONFIG.SHEET_PIONEROS, PIONEROS_HEADERS);
  const headers = ensureSheetHeaders(sheet, PIONEROS_HEADERS, PIONEROS_FIELD_ALIASES);
  const colMap = buildFieldColumnMap(headers, PIONEROS_FIELD_ALIASES);

  const lastRow = sheet.getLastRow();
  let matchRowIndex = -1;
  let existingRow = null;

  if (lastRow > 1 && colMap.RUT !== -1) {
    const allRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    for (let i = 0; i < allRows.length; i++) {
      if (normalizeRut(allRows[i][colMap.RUT]) === targetRutNorm) {
        matchRowIndex = i + 2;
        existingRow = allRows[i].slice();
        break;
      }
    }
  }

  const direccionNueva = String(
    payload.direccion !== undefined
      ? payload.direccion
      : (payload.comuna !== undefined ? payload.comuna : (payload.Direccion || ''))
  ).trim();

  let coordsValue = formatCoords(payload.coords !== undefined ? payload.coords : payload.COORDS);
  if (
    existingRow &&
    !coordsValue &&
    (payload.coords === null || payload.coords === undefined) &&
    colMap.COORDS !== -1 &&
    colMap.Direccion !== -1
  ) {
    const prevDireccion = normalizeText(existingRow[colMap.Direccion]);
    if (prevDireccion && prevDireccion === normalizeText(direccionNueva)) {
      coordsValue = String(existingRow[colMap.COORDS] || '').trim();
    }
  }

  const nombreVal = String(payload.nombre || payload.name || payload.Nombre || '').trim();
  const fields = {
    RUT: rawRut,
    Nombre: nombreVal,
    FechaNacimiento: String(payload.fechaNacimiento || payload.FechaNacimiento || '').trim(),
    Etapa: String(
      payload.etapa !== undefined
        ? payload.etapa
        : payload.Etapa !== undefined
        ? payload.Etapa
        : ''
    ).trim(),
    Comunidad: String(payload.comunidad || payload.Comunidad || '').trim(),
    Direccion: direccionNueva,
    Correo: String(payload.correo || payload.email || payload.Correo || '').trim(),
    Telefono: String(payload.telefono || payload.Telefono || '').trim(),
    Foto: String(payload.foto || payload.photoUrl || payload.Foto || '').trim(),
    COORDS: coordsValue,
  };

  const rowValues = existingRow ? existingRow : new Array(headers.length).fill('');
  Object.keys(fields).forEach(function (fieldKey) {
    const idx = colMap[fieldKey];
    if (idx !== -1) {
      rowValues[idx] = fields[fieldKey];
    }
  });

  const targetRow = matchRowIndex !== -1 ? matchRowIndex : lastRow + 1;
  writeRowPreservingTextColumns(
    sheet,
    targetRow,
    rowValues,
    [colMap.RUT, colMap.FechaNacimiento, colMap.Telefono, colMap.COORDS]
  );

  // Sincronizar fila correspondiente en hoja Progresion
  const hasProgFields =
    payload.competencia !== undefined ||
    payload.comentario !== undefined ||
    payload.promesa !== undefined ||
    payload.lugarPromesa !== undefined ||
    matchRowIndex === -1;

  if (hasProgFields) {
    upsertProgresionRow(rawRut, nombreVal, {
      competencia: payload.competencia !== undefined ? payload.competencia : payload.Competencia,
      comentario: payload.comentario !== undefined ? payload.comentario : payload.Comentario,
      promesa: payload.promesa !== undefined ? payload.promesa : payload.Promesa,
      lugarPromesa: payload.lugarPromesa !== undefined ? payload.lugarPromesa : payload.LugarPromesa,
    });
  }

  // Asegurar fila sincronizada en hoja Accesos sin sobrescribir PIN ni estado activo
  upsertAccesoRow(rawRut, nombreVal, {});

  return jsonResponse({
    status: 'success',
    mode: matchRowIndex !== -1 ? 'updated' : 'created',
    rut: rawRut,
    message: matchRowIndex !== -1
      ? 'Pionero actualizado correctamente.'
      : 'Pionero registrado correctamente.',
  });
}

function handleDeletePionero(payload) {
  const rawRut = String(payload.rut || payload.id || payload.RUT || '').trim();
  const targetRutNorm = normalizeRut(rawRut);

  if (!targetRutNorm) {
    return jsonResponse({
      status: 'error',
      message: 'Falta el RUT del pionero a eliminar.',
    });
  }

  const sheet = getOrCreateSheet(CONFIG.SHEET_PIONEROS, PIONEROS_HEADERS);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastRow <= 1 || lastCol === 0) {
    return jsonResponse({
      status: 'error',
      message: 'No hay pioneros registrados para eliminar.',
    });
  }

  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const colMap = buildFieldColumnMap(headers, PIONEROS_FIELD_ALIASES);
  if (colMap.RUT === -1) {
    return jsonResponse({
      status: 'error',
      message: 'No se encontró la columna RUT en la hoja ' + CONFIG.SHEET_PIONEROS + '.',
    });
  }

  const rutColumnValues = sheet.getRange(2, colMap.RUT + 1, lastRow - 1, 1).getValues();
  let deletedCount = 0;

  for (let i = rutColumnValues.length - 1; i >= 0; i--) {
    if (normalizeRut(rutColumnValues[i][0]) === targetRutNorm) {
      sheet.deleteRow(i + 2);
      deletedCount++;
    }
  }

  // Limpiar también fila asociada en hoja Progresion
  const progSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_PROGRESION);
  if (progSheet && progSheet.getLastRow() > 1 && progSheet.getLastColumn() > 0) {
    const pHeaders = progSheet.getRange(1, 1, 1, progSheet.getLastColumn()).getValues()[0];
    const pMap = buildFieldColumnMap(pHeaders, PROGRESION_FIELD_ALIASES);
    if (pMap.RUT !== -1) {
      const pRuts = progSheet.getRange(2, pMap.RUT + 1, progSheet.getLastRow() - 1, 1).getValues();
      for (let j = pRuts.length - 1; j >= 0; j--) {
        if (normalizeRut(pRuts[j][0]) === targetRutNorm) {
          progSheet.deleteRow(j + 2);
        }
      }
    }
  }

  // Limpiar también fila asociada en hoja Accesos
  const accesosSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_ACCESOS);
  if (accesosSheet && accesosSheet.getLastRow() > 1 && accesosSheet.getLastColumn() > 0) {
    const aHeaders = accesosSheet.getRange(1, 1, 1, accesosSheet.getLastColumn()).getValues()[0];
    const aMap = buildFieldColumnMap(aHeaders, ACCESOS_FIELD_ALIASES);
    if (aMap.RUT !== -1) {
      const aRuts = accesosSheet.getRange(2, aMap.RUT + 1, accesosSheet.getLastRow() - 1, 1).getValues();
      for (let k = aRuts.length - 1; k >= 0; k--) {
        if (normalizeRut(aRuts[k][0]) === targetRutNorm) {
          accesosSheet.deleteRow(k + 2);
        }
      }
    }
  }

  if (deletedCount === 0) {
    return jsonResponse({
      status: 'error',
      message: 'No se encontró ningún pionero con el RUT especificado.',
    });
  }

  return jsonResponse({
    status: 'success',
    deleted: deletedCount,
    rut: rawRut,
    message: 'Pionero eliminado correctamente.',
  });
}

function handleUpdateProgression(payload) {
  const rawRut = String(payload.rut || payload.id || '').trim();
  const rawNombre = String(payload.nombre || payload.name || '').trim();
  const targetRutNorm = normalizeRut(rawRut);
  const targetNombreNorm = normalizeText(rawNombre);

  if (!targetRutNorm && !targetNombreNorm) {
    return jsonResponse({
      status: 'error',
      message: 'Debes indicar el RUT o Nombre del pionero para actualizar su progresión.',
    });
  }

  // 1. Actualizar o crear fila en hoja Progresion
  upsertProgresionRow(rawRut, rawNombre, {
    competencia: payload.competencia !== undefined ? payload.competencia : '',
    comentario: payload.comentario !== undefined ? payload.comentario : '',
    promesa: payload.promesa || 'No promesado',
    lugarPromesa: payload.lugarPromesa !== undefined ? payload.lugarPromesa : '',
  });

  // 2. Si viene etapa o comunidad en el payload, actualizarlas también en hoja Pioneros (permite limpiar a vacío)
  const hasEtapaUpdate = payload.etapa !== undefined;
  const hasComunidadUpdate = payload.comunidad !== undefined;
  if (hasEtapaUpdate || hasComunidadUpdate) {
    const etapaNueva = hasEtapaUpdate ? String(payload.etapa || '').trim() : '';
    const comunidadNueva = hasComunidadUpdate ? String(payload.comunidad || '').trim() : '';
    const pSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_PIONEROS);
    if (pSheet && pSheet.getLastRow() > 1 && pSheet.getLastColumn() > 0) {
      const pHeaders = pSheet.getRange(1, 1, 1, pSheet.getLastColumn()).getValues()[0];
      const pMap = buildFieldColumnMap(pHeaders, PIONEROS_FIELD_ALIASES);
      const canWriteEtapa = hasEtapaUpdate && pMap.Etapa !== -1;
      const canWriteComunidad = hasComunidadUpdate && pMap.Comunidad !== -1;
      if (canWriteEtapa || canWriteComunidad) {
        const allRows = pSheet.getRange(2, 1, pSheet.getLastRow() - 1, pHeaders.length).getValues();
        for (let i = 0; i < allRows.length; i++) {
          const matchRut = targetRutNorm && pMap.RUT !== -1 && normalizeRut(allRows[i][pMap.RUT]) === targetRutNorm;
          const matchName = !matchRut && targetNombreNorm && pMap.Nombre !== -1 && normalizeText(allRows[i][pMap.Nombre]) === targetNombreNorm;
          if (matchRut || matchName) {
            if (canWriteEtapa) {
              pSheet.getRange(i + 2, pMap.Etapa + 1).setValue(etapaNueva);
            }
            if (canWriteComunidad) {
              pSheet.getRange(i + 2, pMap.Comunidad + 1).setValue(comunidadNueva);
            }
            break;
          }
        }
      }
    }
  }

  return jsonResponse({
    status: 'success',
    message: 'Progresión actualizada correctamente.',
  });
}

// ============================================================================
// 5. SUBIDA DE FOTOS A GOOGLE DRIVE (Compatible Safari iOS)
// ============================================================================

function handleUploadPhoto(payload) {
  const rawImage = String(
    payload.base64 || payload.imagen_base64 || payload.image || ''
  ).trim();

  if (!rawImage) {
    return jsonResponse({
      status: 'error',
      message: 'No se recibió imagen en base64 para subir.',
    });
  }

  let mimeType = 'image/jpeg';
  let cleanBase64 = rawImage;

  const dataUriMatch = rawImage.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataUriMatch) {
    mimeType = dataUriMatch[1].trim().toLowerCase();
    cleanBase64 = dataUriMatch[2].trim();
  }

  const ext = getExtensionFromMimeType(mimeType);
  const rawRut = String(payload.rut || '').trim();
  const rutNorm = normalizeRut(rawRut);
  const nombreClean = sanitizeFileSlug(payload.nombre || payload.name || '');

  const baseName = rutNorm
    ? 'foto_' + rutNorm
    : (nombreClean ? 'foto_' + nombreClean : 'foto_' + Date.now());
  const fileName = baseName + '.' + ext;

  const folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);

  // Reemplazar foto anterior en Drive (por nombre base y por URL previa en la hoja)
  trashPreviousDriveFiles(folder, baseName);

  const bytes = Utilities.base64Decode(cleanBase64);
  const blob = Utilities.newBlob(bytes, mimeType, fileName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const fileId = file.getId();
  // URL thumbnail compatible con Safari iOS, Chrome y Firefox sin bloqueo de cookies de terceros
  const url = 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w800';

  let sheetUpdated = false;
  if (rutNorm) {
    withScriptLock(function () {
      const previousUrl = updatePioneroPhotoInSheet(rutNorm, url);
      if (previousUrl) {
        sheetUpdated = true;
        const oldFileId = extractDriveFileId(previousUrl);
        if (oldFileId && oldFileId !== fileId) {
          try {
            DriveApp.getFileById(oldFileId).setTrashed(true);
          } catch (_ignore) {
            // El archivo previo ya fue borrado o no existe
          }
        }
      }
      return null;
    });
  }

  return jsonResponse({
    status: 'success',
    url: url,
    foto_url: url,
    fileId: fileId,
    sheetUpdated: sheetUpdated,
    message: 'Foto subida correctamente a Google Drive.',
  });
}

// ============================================================================
// 5B. RESPALDO DE PDFS Y LECTURA DE FOTOS PARA PDF (Sin bloqueo CORS)
// ============================================================================

/**
 * Sube un PDF generado desde la App hacia la carpeta correspondiente en Drive
 * conservando todas las copias históricas generadas durante el año.
 */
function handleUploadPdf(payload) {
  const rawPdf = String(payload.base64 || payload.pdfBase64 || '').trim();
  if (!rawPdf) {
    return jsonResponse({
      status: 'error',
      message: 'No se recibió contenido PDF en base64 para subir.',
    });
  }

  let cleanBase64 = rawPdf;
  const dataUriMatch = rawPdf.match(/^data:application\/pdf[^;]*;base64,(.+)$/i);
  if (dataUriMatch) {
    cleanBase64 = dataUriMatch[1].trim();
  }

  const folderType = String(payload.folderType || '').trim().toLowerCase();
  const targetFolderId = folderType === 'consejo'
    ? CONFIG.DRIVE_FOLDER_CONSEJO_ID
    : CONFIG.DRIVE_FOLDER_PASO_CLAN_ID;

  let safeName = String(payload.fileName || '')
    .replace(/[\u0000-\u001F\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!safeName) {
    safeName = 'Progresion.pdf';
  }
  if (!/\.pdf$/i.test(safeName)) {
    safeName = safeName + '.pdf';
  }
  if (safeName.length > 120) {
    safeName = safeName.slice(0, 116).trim() + '.pdf';
  }

  const bytes = Utilities.base64Decode(cleanBase64);
  const blob = Utilities.newBlob(bytes, 'application/pdf', safeName);
  const folder = DriveApp.getFolderById(targetFolderId);
  const file = folder.createFile(blob);

  return jsonResponse({
    status: 'success',
    fileId: file.getId(),
    fileName: safeName,
    url: file.getUrl(),
    folderId: targetFolderId,
    message: 'PDF respaldado en Google Drive.',
  });
}

/**
 * Devuelve imágenes de Drive en DataURL base64 para incrustar fotos reales
 * en el generador PDF cliente evitando restricciones CORS del navegador.
 */
function handleGetPhotosBase64(payload) {
  const rawIds = Array.isArray(payload.fileIds) ? payload.fileIds : [];
  const uniqueIds = [];

  for (let i = 0; i < rawIds.length && uniqueIds.length < 50; i++) {
    const id = String(rawIds[i] || '').trim();
    if (/^[a-zA-Z0-9_-]{10,80}$/.test(id) && uniqueIds.indexOf(id) === -1) {
      uniqueIds.push(id);
    }
  }

  const photos = {};
  for (let j = 0; j < uniqueIds.length; j++) {
    const fileId = uniqueIds[j];
    try {
      const file = DriveApp.getFileById(fileId);
      const blob = file.getBlob();
      const mime = String(blob.getContentType() || 'image/jpeg').toLowerCase();
      if (mime.indexOf('image/') !== 0) continue;
      const bytes = blob.getBytes();
      if (!bytes || bytes.length === 0 || bytes.length > 1500000) continue;
      photos[fileId] = 'data:' + mime + ';base64,' + Utilities.base64Encode(bytes);
    } catch (_err) {
      // Si un archivo no existe o no es accesible, continúa con el resto
    }
  }

  return jsonResponse({
    status: 'success',
    photos: photos,
  });
}

function trashPreviousDriveFiles(folder, baseName) {
  const extensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  for (let i = 0; i < extensions.length; i++) {
    const candidateName = baseName + '.' + extensions[i];
    const files = folder.getFilesByName(candidateName);
    while (files.hasNext()) {
      try {
        files.next().setTrashed(true);
      } catch (_ignore) {
        // Continuar si un archivo no puede moverse a papelera
      }
    }
  }
}

function updatePioneroPhotoInSheet(rutNorm, photoUrl) {
  const sheet = getOrCreateSheet(CONFIG.SHEET_PIONEROS, PIONEROS_HEADERS);
  const headers = ensureSheetHeaders(sheet, PIONEROS_HEADERS, PIONEROS_FIELD_ALIASES);
  const colMap = buildFieldColumnMap(headers, PIONEROS_FIELD_ALIASES);
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1 || colMap.RUT === -1 || colMap.Foto === -1) {
    return '';
  }

  const allRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  for (let i = 0; i < allRows.length; i++) {
    if (normalizeRut(allRows[i][colMap.RUT]) === rutNorm) {
      const rowIndex = i + 2;
      const previousUrl = String(allRows[i][colMap.Foto] || '').trim();
      sheet.getRange(rowIndex, colMap.Foto + 1).setValue(photoUrl);
      return previousUrl || 'UPDATED_NO_PREVIOUS_URL';
    }
  }
  return '';
}

function extractDriveFileId(url) {
  const str = String(url || '');
  const idParamMatch = str.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) return idParamMatch[1];
  const filePathMatch = str.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch) return filePathMatch[1];
  return '';
}

function getExtensionFromMimeType(mimeType) {
  switch (mimeType) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'jpg';
  }
}

// ============================================================================
// 6. CICLO DE PROGRAMA (Config y Ciclo)
// ============================================================================

function getOrCreateCicloConfigSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_CICLO_CONFIG);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_CICLO_CONFIG);
    sheet.getRange(1, 1, 3, CICLO_CONFIG_HEADERS.length).setValues([
      CICLO_CONFIG_HEADERS,
      ['faseActual', '1'],
      ['enfasis', 'Sin énfasis'],
    ]);
    sheet.getRange(1, 1, 1, CICLO_CONFIG_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 3, CICLO_CONFIG_HEADERS.length).setValues([
      CICLO_CONFIG_HEADERS,
      ['faseActual', '1'],
      ['enfasis', 'Sin énfasis'],
    ]);
    sheet.getRange(1, 1, 1, CICLO_CONFIG_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function handleGetCiclo() {
  const configSheet = getOrCreateCicloConfigSheet();
  const itemsSheet = getOrCreateSheet(CONFIG.SHEET_CICLO_ITEMS, CICLO_ITEMS_HEADERS);

  // Leer configuración (faseActual, enfasis)
  let faseActual = 1;
  let enfasis = 'Sin énfasis';

  const cfgLastRow = configSheet.getLastRow();
  const cfgLastCol = configSheet.getLastColumn();
  if (cfgLastRow >= 1 && cfgLastCol >= 2) {
    const cfgValues = configSheet.getRange(1, 1, cfgLastRow, cfgLastCol).getValues();
    const firstHeader = normalizeHeader(cfgValues[0][0]);
    const startRow = (firstHeader === 'clave' || firstHeader === 'key' || firstHeader === 'parametro') ? 1 : 0;

    for (let i = startRow; i < cfgValues.length; i++) {
      const k = normalizeHeader(cfgValues[i][0]);
      const v = cfgValues[i][1];
      if (k === 'faseactual' || k === 'fase') {
        faseActual = Number(v) || 1;
      } else if (k === 'enfasis') {
        const text = String(v !== undefined && v !== null ? v : '').trim();
        enfasis = text || 'Sin énfasis';
      }
    }
  }

  // Leer ítems y agrupar por sección
  const actividades = [];
  const proyectos = [];
  const servicios = [];

  const itemsLastRow = itemsSheet.getLastRow();
  const itemsLastCol = itemsSheet.getLastColumn();
  if (itemsLastRow > 1 && itemsLastCol > 0) {
    const values = itemsSheet.getRange(1, 1, itemsLastRow, itemsLastCol).getValues();
    const rawHeaders = values[0];
    const canonicalKeys = rawHeaders.map(function (h) {
      return resolveCanonicalHeader(h, CICLO_ITEMS_ALIASES) || String(h || '').trim();
    });
    const tz = getSpreadsheetTimeZone();

    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const isEmpty = row.every(function (cell) {
        return cell === '' || cell === null || cell === undefined;
      });
      if (isEmpty) continue;

      const item = {};
      for (let c = 0; c < canonicalKeys.length; c++) {
        const key = canonicalKeys[c];
        if (!key) continue;
        item[key] = formatOutputCell(row[c], key, tz);
      }

      if (item.id !== undefined && item.id !== null) {
        item.id = String(item.id).trim();
      }
      const titleText = String(item.nombre || item.titulo || '').trim();
      item.nombre = titleText;
      item.titulo = titleText;

      const sec = normalizeSeccion(item.seccion);
      item.seccion = sec || item.seccion || '';
      item.desarrollo = String(item.desarrollo || '').trim();
      item.desarrolloAutor = String(item.desarrolloAutor || item.desarrollo_autor || '').trim();
      item.evaluacion = String(item.evaluacion || '').trim();

      if (sec === 'actividades') {
        actividades.push(item);
      } else if (sec === 'proyectos') {
        proyectos.push(item);
      } else if (sec === 'servicios') {
        servicios.push(item);
      }
    }
  }

  return jsonResponse({
    status: 'success',
    data: {
      faseActual: faseActual,
      enfasis: enfasis,
      actividades: actividades,
      proyectos: proyectos,
      servicios: servicios,
    },
  });
}

function handleSaveCicloItem(payload) {
  const itemData = (payload.item && typeof payload.item === 'object') ? payload.item : payload;
  const seccion = normalizeSeccion(payload.seccion || itemData.seccion);

  if (!seccion) {
    return jsonResponse({
      status: 'error',
      message: 'Sección inválida. Debe ser actividades, proyectos o servicios.',
    });
  }

  const sheet = getOrCreateSheet(CONFIG.SHEET_CICLO_ITEMS, CICLO_ITEMS_HEADERS);
  const headers = ensureSheetHeaders(sheet, CICLO_ITEMS_HEADERS, CICLO_ITEMS_ALIASES);
  const colMap = buildFieldColumnMap(headers, CICLO_ITEMS_ALIASES);

  const itemId = String(itemData.id || payload.id || Utilities.getUuid()).trim();
  const lastRow = sheet.getLastRow();
  let matchRowIndex = -1;
  let existingRow = null;

  if (lastRow > 1 && colMap.id !== -1) {
    const allRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
    for (let i = 0; i < allRows.length; i++) {
      if (String(allRows[i][colMap.id] || '').trim() === itemId) {
        matchRowIndex = i + 2;
        existingRow = allRows[i].slice();
        break;
      }
    }
  }

  const prevDesarrollo = existingRow && colMap.desarrollo !== -1
    ? String(existingRow[colMap.desarrollo] || '').trim()
    : '';
  const prevDesarrolloAutor = existingRow && colMap.desarrolloAutor !== -1
    ? String(existingRow[colMap.desarrolloAutor] || '').trim()
    : '';

  const fields = {
    id: itemId,
    seccion: seccion,
    nombre: String(itemData.nombre || itemData.titulo || '').trim(),
    estado: String(itemData.estado !== undefined ? itemData.estado : '').trim(),
    fecha: String(itemData.fecha || '').trim(),
    descripcion: String(itemData.descripcion || '').trim(),
    responsable: String(itemData.responsable || '').trim(),
  };

  if (itemData.desarrollo !== undefined) {
    const incomingDes = String(itemData.desarrollo || '').trim();
    fields.desarrollo = incomingDes;
    if (incomingDes !== prevDesarrollo) {
      fields.desarrolloAutor = incomingDes ? ('Staff · ' + formatDisplayTimestamp(new Date())) : '';
    } else {
      fields.desarrolloAutor = prevDesarrolloAutor;
    }
  }

  if (itemData.evaluacion !== undefined) {
    fields.evaluacion = String(itemData.evaluacion || '').trim();
  }

  const rowValues = existingRow ? existingRow : new Array(headers.length).fill('');
  Object.keys(fields).forEach(function (fieldKey) {
    const idx = colMap[fieldKey];
    if (idx !== undefined && idx !== -1) {
      rowValues[idx] = fields[fieldKey];
    }
  });

  const targetRow = matchRowIndex !== -1 ? matchRowIndex : lastRow + 1;
  writeRowPreservingTextColumns(sheet, targetRow, rowValues, [colMap.id, colMap.fecha]);

  return jsonResponse({
    status: 'success',
    mode: matchRowIndex !== -1 ? 'updated' : 'created',
    id: itemId,
    seccion: seccion,
    desarrollo: colMap.desarrollo !== -1 ? String(rowValues[colMap.desarrollo] || '').trim() : '',
    desarrolloAutor: colMap.desarrolloAutor !== -1 ? String(rowValues[colMap.desarrolloAutor] || '').trim() : '',
    evaluacion: colMap.evaluacion !== -1 ? String(rowValues[colMap.evaluacion] || '').trim() : '',
    message: matchRowIndex !== -1
      ? 'Ítem del ciclo actualizado correctamente.'
      : 'Ítem del ciclo creado correctamente.',
  });
}

function handleUpdateCicloBeneficiario(session, payload) {
  const itemId = String(payload.id || '').trim();
  if (!itemId) {
    return jsonResponse({
      status: 'error',
      message: 'Falta el identificador del ítem del ciclo.',
    });
  }

  const sheet = getOrCreateSheet(CONFIG.SHEET_CICLO_ITEMS, CICLO_ITEMS_HEADERS);
  const headers = ensureSheetHeaders(sheet, CICLO_ITEMS_HEADERS, CICLO_ITEMS_ALIASES);
  const colMap = buildFieldColumnMap(headers, CICLO_ITEMS_ALIASES);
  const lastRow = sheet.getLastRow();

  if (lastRow <= 1 || colMap.id === -1) {
    return jsonResponse({
      status: 'error',
      message: 'El ítem del ciclo no existe.',
    });
  }

  const allRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  let matchRowIndex = -1;
  let existingRow = null;

  for (let i = 0; i < allRows.length; i++) {
    if (String(allRows[i][colMap.id] || '').trim() === itemId) {
      matchRowIndex = i + 2;
      existingRow = allRows[i].slice();
      break;
    }
  }

  if (matchRowIndex === -1 || !existingRow) {
    return jsonResponse({
      status: 'error',
      message: 'El ítem del ciclo no existe o fue eliminado.',
    });
  }

  const now = new Date();
  const stamp = formatDisplayTimestamp(now);
  let nextDesarrollo = colMap.desarrollo !== -1 ? String(existingRow[colMap.desarrollo] || '').trim() : '';
  let nextDesarrolloAutor = colMap.desarrolloAutor !== -1 ? String(existingRow[colMap.desarrolloAutor] || '').trim() : '';
  let nextEvaluacion = colMap.evaluacion !== -1 ? String(existingRow[colMap.evaluacion] || '').trim() : '';

  if (payload.desarrollo !== undefined) {
    const incomingDes = String(payload.desarrollo || '').trim();
    if (incomingDes.length > 8000) {
      return jsonResponse({
        status: 'error',
        message: 'El texto de Desarrollo supera el máximo permitido (8000 caracteres).',
      });
    }
    if (incomingDes !== nextDesarrollo) {
      nextDesarrollo = incomingDes;
      nextDesarrolloAutor = incomingDes ? (session.nombre + ' · ' + stamp) : '';
    }
  }

  const nuevaEval = String(payload.nuevaEvaluacion || '').trim();
  if (nuevaEval) {
    if (nuevaEval.length > 4000) {
      return jsonResponse({
        status: 'error',
        message: 'El comentario de Evaluación supera el máximo permitido (4000 caracteres).',
      });
    }
    const evalEntry = '[' + stamp + ' · ' + session.nombre + ']\n' + nuevaEval;
    nextEvaluacion = nextEvaluacion ? (nextEvaluacion + '\n\n' + evalEntry) : evalEntry;
  }

  if (colMap.desarrollo !== -1) existingRow[colMap.desarrollo] = nextDesarrollo;
  if (colMap.desarrolloAutor !== -1) existingRow[colMap.desarrolloAutor] = nextDesarrolloAutor;
  if (colMap.evaluacion !== -1) existingRow[colMap.evaluacion] = nextEvaluacion;

  writeRowPreservingTextColumns(sheet, matchRowIndex, existingRow, [colMap.id, colMap.fecha]);

  const seccion = colMap.seccion !== -1 ? (normalizeSeccion(existingRow[colMap.seccion]) || String(existingRow[colMap.seccion] || '').trim()) : '';

  return jsonResponse({
    status: 'success',
    id: itemId,
    seccion: seccion,
    desarrollo: nextDesarrollo,
    desarrolloAutor: nextDesarrolloAutor,
    evaluacion: nextEvaluacion,
    message: 'Aporte guardado en el ciclo.',
  });
}

function handleDeleteCicloItem(payload) {
  const targetId = String(
    payload.id || (payload.item && payload.item.id) || ''
  ).trim();

  if (!targetId) {
    return jsonResponse({
      status: 'error',
      message: 'Falta el campo "id" para eliminar el ítem del ciclo.',
    });
  }

  const sheet = getOrCreateSheet(CONFIG.SHEET_CICLO_ITEMS, CICLO_ITEMS_HEADERS);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastRow <= 1 || lastCol === 0) {
    return jsonResponse({
      status: 'error',
      message: 'No hay ítems registrados en ' + CONFIG.SHEET_CICLO_ITEMS + '.',
    });
  }

  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const colMap = buildFieldColumnMap(headers, CICLO_ITEMS_ALIASES);
  if (colMap.id === -1) {
    return jsonResponse({
      status: 'error',
      message: 'No se encontró la columna "id" en ' + CONFIG.SHEET_CICLO_ITEMS + '.',
    });
  }

  const idValues = sheet.getRange(2, colMap.id + 1, lastRow - 1, 1).getValues();
  let deletedCount = 0;

  for (let i = idValues.length - 1; i >= 0; i--) {
    if (String(idValues[i][0] || '').trim() === targetId) {
      sheet.deleteRow(i + 2);
      deletedCount++;
    }
  }

  if (deletedCount === 0) {
    return jsonResponse({
      status: 'error',
      message: 'No se encontró ningún ítem con el id especificado.',
    });
  }

  return jsonResponse({
    status: 'success',
    deleted: deletedCount,
    id: targetId,
    message: 'Ítem del ciclo eliminado correctamente.',
  });
}

function handleSetCicloFase(payload) {
  const rawFase = payload.faseActual !== undefined
    ? payload.faseActual
    : (payload.fase !== undefined ? payload.fase : payload.valor);
  const faseNum = Number(rawFase);

  if (!isFinite(faseNum) || faseNum < 1) {
    return jsonResponse({
      status: 'error',
      message: 'El valor de faseActual debe ser un número válido mayor o igual a 1.',
    });
  }

  upsertCicloConfig('faseActual', String(faseNum));

  return jsonResponse({
    status: 'success',
    faseActual: faseNum,
    message: 'Fase del ciclo actualizada correctamente.',
  });
}

function handleSetEnfasis(payload) {
  const rawEnfasis = payload.enfasis !== undefined ? payload.enfasis : payload.valor;
  const enfasisText = String(rawEnfasis !== undefined && rawEnfasis !== null ? rawEnfasis : '').trim() || 'Sin énfasis';

  upsertCicloConfig('enfasis', enfasisText);

  return jsonResponse({
    status: 'success',
    enfasis: enfasisText,
    message: 'Énfasis del ciclo actualizado correctamente.',
  });
}

function upsertCicloConfig(clave, valor) {
  const sheet = getOrCreateCicloConfigSheet();
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 2);
  const nowIso = new Date().toISOString();
  const targetKeyNorm = normalizeHeader(clave);

  if (lastRow >= 1) {
    const rows = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const firstHeader = normalizeHeader(rows[0][0]);
    const startRow = (firstHeader === 'clave' || firstHeader === 'key' || firstHeader === 'parametro') ? 1 : 0;

    for (let i = startRow; i < rows.length; i++) {
      if (normalizeHeader(rows[i][0]) === targetKeyNorm) {
        const rowIndex = i + 1;
        sheet.getRange(rowIndex, 2).setNumberFormat('@').setValue(String(valor));
        if (lastCol >= 3) {
          sheet.getRange(rowIndex, 3).setValue(nowIso);
        }
        return;
      }
    }
  }

  const newRow = lastCol >= 3 ? [clave, String(valor), nowIso] : [clave, String(valor)];
  const targetRow = lastRow + 1;
  sheet.getRange(targetRow, 2).setNumberFormat('@');
  sheet.getRange(targetRow, 1, 1, newRow.length).setValues([newRow]);
}

// ============================================================================
// 7. UTILIDADES DE SHEETS, CONCURRENCIA Y NORMALIZACIÓN
// ============================================================================

function withScriptLock(fn) {
  const lock = LockService.getScriptLock();
  const acquired = lock.tryLock(15000);
  if (!acquired) {
    return jsonResponse({
      status: 'error',
      message: 'El servidor está ocupado procesando otro cambio. Intenta nuevamente en unos segundos.',
    });
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateSheet(sheetName, defaultHeaders) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return sheet;
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function ensureSheetHeaders(sheet, requiredHeaders, aliasMap) {
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    sheet.getRange(1, 1, 1, requiredHeaders.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return requiredHeaders.slice();
  }

  const currentHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  const colMap = buildFieldColumnMap(currentHeaders, aliasMap);
  const missingHeaders = [];

  for (let i = 0; i < requiredHeaders.length; i++) {
    const req = requiredHeaders[i];
    const canonical = resolveCanonicalHeader(req, aliasMap) || req;
    const mappedIdx = colMap[canonical];
    if (mappedIdx === undefined || mappedIdx === -1) {
      missingHeaders.push(req);
    }
  }

  if (missingHeaders.length > 0) {
    const startCol = currentHeaders.length + 1;
    sheet.getRange(1, startCol, 1, missingHeaders.length).setValues([missingHeaders]);
    sheet.getRange(1, startCol, 1, missingHeaders.length).setFontWeight('bold');
    return currentHeaders.concat(missingHeaders);
  }

  return currentHeaders;
}

function buildFieldColumnMap(headers, aliasMap) {
  const normalizedHeaders = headers.map(normalizeHeader);
  const map = {};

  Object.keys(aliasMap).forEach(function (canonicalKey) {
    const aliases = aliasMap[canonicalKey];
    let foundIdx = -1;
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (aliases.indexOf(normalizedHeaders[i]) !== -1) {
        foundIdx = i;
        break;
      }
    }
    map[canonicalKey] = foundIdx;
  });

  return map;
}

function resolveCanonicalHeader(rawHeader, aliasMap) {
  const norm = normalizeHeader(rawHeader);
  if (!norm) return '';
  const keys = Object.keys(aliasMap);
  for (let i = 0; i < keys.length; i++) {
    if (aliasMap[keys[i]].indexOf(norm) !== -1) {
      return keys[i];
    }
  }
  return '';
}

function writeRowPreservingTextColumns(sheet, rowIndex, rowValues, textColumnIndexes) {
  for (let i = 0; i < textColumnIndexes.length; i++) {
    const colIdx = textColumnIndexes[i];
    if (colIdx !== undefined && colIdx !== -1) {
      sheet.getRange(rowIndex, colIdx + 1).setNumberFormat('@');
    }
  }
  sheet.getRange(rowIndex, 1, 1, rowValues.length).setValues([rowValues]);
}

function formatOutputCell(value, fieldKey, timeZone) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const keyNorm = normalizeHeader(fieldKey);
    if (keyNorm === 'actualizado' || keyNorm === 'bitacorafecha') {
      return value.toISOString();
    }
    return Utilities.formatDate(value, timeZone, 'yyyy-MM-dd');
  }
  return value;
}

function buildPublicId(rawRut, rawNombre) {
  const rutNorm = normalizeRut(rawRut);
  const nameNorm = normalizeText(rawNombre);
  if (!rutNorm && !nameNorm) return '';

  const seed = rutNorm ? ('R:' + rutNorm) : ('N:' + nameNorm);
  const rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    CONFIG.PUBLIC_ID_SALT + '|' + seed,
    Utilities.Charset.UTF_8
  );
  let hex = '';
  for (let i = 0; i < rawBytes.length; i++) {
    const byteVal = rawBytes[i] < 0 ? rawBytes[i] + 256 : rawBytes[i];
    hex += ('0' + byteVal.toString(16)).slice(-2);
  }
  return 'pio_' + hex.slice(0, 12);
}

function formatDisplayTimestamp(dateObj) {
  const target = dateObj instanceof Date ? dateObj : new Date();
  return Utilities.formatDate(target, getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm');
}

function normalizeActivoFlag(raw) {
  const norm = normalizeHeader(raw);
  if (norm === 'no' || norm === 'false' || norm === '0' || norm === 'inactivo') {
    return 'NO';
  }
  return 'SI';
}

function sanitizePin(raw) {
  return String(raw !== undefined && raw !== null ? raw : '').trim();
}

function isValidBeneficiarioPinFormat(pin) {
  return /^\d{4,8}$/.test(sanitizePin(pin));
}

function getSpreadsheetTimeZone() {
  try {
    return SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || 'America/Santiago';
  } catch (_err) {
    return 'America/Santiago';
  }
}

function formatCoords(coords) {
  if (coords === null || coords === undefined || coords === '') return '';
  if (typeof coords === 'string') return coords.trim();
  if (Array.isArray(coords) && coords.length >= 2) {
    const lat = Number(coords[0]);
    const lng = Number(coords[1]);
    if (isFinite(lat) && isFinite(lng)) {
      return lat + ',' + lng;
    }
    return '';
  }
  if (typeof coords === 'object') {
    const lat = coords.lat !== undefined ? coords.lat : coords.latitude;
    const lng = coords.lng !== undefined ? coords.lng : coords.longitude;
    if (lat !== undefined && lng !== undefined && isFinite(Number(lat)) && isFinite(Number(lng))) {
      return Number(lat) + ',' + Number(lng);
    }
  }
  return '';
}

function normalizeRut(rut) {
  return String(rut || '')
    .trim()
    .replace(/\./g, '')
    .replace(/-/g, '')
    .replace(/\s+/g, '')
    .toUpperCase();
}

function normalizeHeader(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function normalizeSeccion(value) {
  const s = normalizeHeader(value);
  if (s === 'actividades' || s === 'actividad') return 'actividades';
  if (s === 'proyectos' || s === 'proyecto') return 'proyectos';
  if (s === 'servicios' || s === 'servicio') return 'servicios';
  return '';
}

function sanitizeFileSlug(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
