export const SCRIPT_URL =
  import.meta.env?.VITE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbz7Rtgj3bb7IZtYMuF_x76aniwkjAnP4ZFHLBH91e_1gUuywJDd-RjGeM4BBkHFpIiL/exec';

async function parseJsonSafe(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { status: 'error', message: 'Respuesta no válida del servidor.', raw: text.slice(0, 200) };
  }
}

function buildAuthFields(authOrPin) {
  if (authOrPin && typeof authOrPin === 'object') {
    const role = authOrPin.role === 'beneficiario' ? 'beneficiario' : 'staff';
    const fields = {
      role,
      pin: String(authOrPin.pin || '').trim(),
    };
    if (authOrPin.publicId) {
      fields.publicId = String(authOrPin.publicId).trim();
    }
    return fields;
  }
  return { pin: String(authOrPin || '').trim() };
}

function assertAuthorized(data) {
  if (data && (data.status === 'unauthorized' || data.code === 401)) {
    const err = new Error(data.message || 'PIN inválido o sesión expirada.');
    err.code = 'UNAUTHORIZED';
    throw err;
  }
  if (data && (data.status === 'forbidden' || data.code === 403)) {
    const err = new Error(data.message || 'No tienes permisos para realizar esta acción.');
    err.code = 'FORBIDDEN';
    throw err;
  }
}

async function getJson(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val));
    }
  });
  query.set('t', String(Date.now()));

  const response = await fetch(`${SCRIPT_URL}?${query.toString()}`, {
    method: 'GET',
    redirect: 'follow',
  });
  return parseJsonSafe(response);
}

/**
 * Envío POST compatible con Google Apps Script y Safari iOS/Chrome sin preflight CORS.
 * Usa text/plain;charset=utf-8 (NUNCA mode: 'no-cors').
 */
async function postJson(payload, authOrPin = '') {
  const response = await fetch(SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify({ ...payload, ...buildAuthFields(authOrPin) }),
  });
  const data = await parseJsonSafe(response);
  assertAuthorized(data);
  return data;
}

/**
 * Valida el PIN del staff contra Google Apps Script (?action=verifyPin&pin=...).
 * Si el Apps Script desplegado aún no implementa verifyPin, devuelve status: 'legacy'.
 */
export async function verifyPinApi(pin) {
  try {
    const data = await getJson({ action: 'verifyPin', pin: String(pin || '').trim() });

    if (data && typeof data.valid === 'boolean') {
      return {
        status: 'success',
        valid: data.valid,
        message: data.message || '',
      };
    }

    if (data && data.status === 'success' && data.data && typeof data.data.valid === 'boolean') {
      return {
        status: 'success',
        valid: data.data.valid,
        message: data.message || '',
      };
    }

    if (data && (data.status === 'unauthorized' || data.code === 401)) {
      return {
        status: 'success',
        valid: false,
        message: data.message || 'PIN incorrecto.',
      };
    }

    // Apps Script antiguo que aún no tiene action=verifyPin
    return {
      status: 'legacy',
      valid: false,
      message:
        'El script de Google aún no tiene activo verifyPin. Despliega el nuevo backend/code.gs para validar en la nube.',
    };
  } catch (error) {
    console.error('[api] Error en verifyPinApi:', error);
    return {
      status: 'error',
      valid: false,
      message: 'No se pudo conectar con Google Apps Script. Revisa tu conexión.',
    };
  }
}

/**
 * Obtiene el listado público mínimo para el selector de acceso de beneficiarios
 * (solo publicId, nombre, comunidad y si tiene PIN asignado; jamás RUT ni PIN).
 */
export async function getLoginRosterApi() {
  try {
    const data = await getJson({ action: 'getLoginRoster' });
    if (data && data.status === 'success' && Array.isArray(data.data)) {
      return {
        status: 'success',
        data: data.data,
      };
    }

    if (
      data &&
      (data.status === 'unauthorized' ||
        data.code === 401 ||
        /no reconocida/i.test(data?.message || ''))
    ) {
      return {
        status: 'legacy',
        data: [],
        message:
          'El script de Google aún no tiene activo el acceso de beneficiarios. Despliega el nuevo backend/code.gs.',
      };
    }

    return {
      status: 'error',
      data: [],
      message: data?.message || 'No se pudo cargar la lista de pioner@s.',
    };
  } catch (error) {
    console.error('[api] Error en getLoginRosterApi:', error);
    return {
      status: 'error',
      data: [],
      message: 'No se pudo conectar con Google Apps Script. Revisa tu conexión.',
    };
  }
}

/**
 * Valida el PIN individual de un beneficiario contra la hoja Accesos.
 */
export async function verifyBeneficiarioPinApi(publicId, pin) {
  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        action: 'verifyBeneficiarioPin',
        publicId: String(publicId || '').trim(),
        pin: String(pin || '').trim(),
      }),
    });
    const data = await parseJsonSafe(response);

    if (data && data.valid === true) {
      return {
        status: 'success',
        valid: true,
        role: 'beneficiario',
        profile: data.profile || { publicId: String(publicId || '').trim(), nombre: '', comunidad: '' },
        message: data.message || '',
      };
    }

    if (data && (data.valid === false || data.status === 'unauthorized' || data.code === 401)) {
      return {
        status: 'success',
        valid: false,
        message: data.message || 'PIN individual incorrecto.',
      };
    }

    if (data && /no reconocida/i.test(data?.message || '')) {
      return {
        status: 'legacy',
        valid: false,
        message:
          'El script de Google aún no tiene activo el acceso de beneficiarios. Despliega el nuevo backend/code.gs.',
      };
    }

    return {
      status: 'error',
      valid: false,
      message: data?.message || 'No se pudo validar tu PIN individual.',
    };
  } catch (error) {
    console.error('[api] Error en verifyBeneficiarioPinApi:', error);
    return {
      status: 'error',
      valid: false,
      message: 'No se pudo conectar con Google Apps Script. Revisa tu conexión.',
    };
  }
}

export async function getPionerosApi(authOrPin = '') {
  const data = await getJson({ action: 'getPioneros', ...buildAuthFields(authOrPin) });
  assertAuthorized(data);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.pioneros)) return data.pioneros;
  return [];
}

export async function savePioneroApi(pionero, pin = '') {
  const payload = {
    action: 'saveData',
    nombre: pionero.name || pionero.nombre || '',
    rut: pionero.rut || '',
    fechaNacimiento: pionero.fechaNacimiento || '',
    etapa: pionero.etapa ?? '',
    comunidad: pionero.comunidad || '',
    direccion: pionero.comuna || pionero.direccion || '',
    correo: pionero.email || pionero.correo || '',
    telefono: pionero.telefono || '',
    foto: pionero.photoUrl || pionero.foto || '',
    coords: pionero.coords || null,
    competencia: pionero.competencia || '',
    comentario: pionero.comentario || '',
    promesa: pionero.promesa || 'No promesado',
    lugarPromesa: pionero.lugarPromesa || '',
  };

  const result = await postJson(payload, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function deletePioneroApi(rut, pin = '') {
  const rutLimpio = typeof rut === 'object' ? rut.rut || rut.id || '' : String(rut || '');
  const result = await postJson({ action: 'deleteData', rut: rutLimpio }, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function updateProgressionApi(payload, pin = '') {
  const body = {
    action: 'updateProgression',
    id: payload.id || payload.rut || '',
    rut: payload.rut || '',
    name: payload.name || payload.nombre || '',
    nombre: payload.nombre || payload.name || '',
    etapa: payload.etapa ?? '',
    competencia: payload.competencia || '',
    comentario: payload.comentario || '',
    promesa: payload.promesa || 'No promesado',
    lugarPromesa: payload.lugarPromesa || '',
  };
  if (payload.comunidad !== undefined) {
    body.comunidad = payload.comunidad;
  }

  const result = await postJson(body, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function uploadPhotoApi(base64, nombre, rut, pin = '') {
  const result = await postJson(
    {
      action: 'uploadPhoto',
      base64,
      imagen_base64: base64,
      nombre: nombre || '',
      rut: rut || '',
    },
    pin
  );

  const url =
    result.url ||
    result.foto_url ||
    result.photoUrl ||
    result.data?.url ||
    result.data?.foto_url ||
    '';

  return {
    ...result,
    url,
    success: result.status === 'success' || Boolean(url),
  };
}

/**
 * Respalda un PDF generado en la carpeta oficial de Drive ('consejo' o 'paso_clan').
 */
export async function uploadPdfApi({ base64, fileName, folderType = 'paso_clan' }, pin = '') {
  const result = await postJson(
    {
      action: 'uploadPdf',
      base64,
      fileName: fileName || 'Progresion.pdf',
      folderType,
    },
    pin
  );

  const isLegacy = Boolean(result?.message && /no reconocida/i.test(result.message));
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
    isLegacy,
  };
}

/**
 * Obtiene fotos reales desde Drive como DataURL base64 para incrustar en PDF sin CORS.
 */
export async function getPhotosBase64Api(fileIds = [], pin = '') {
  if (!Array.isArray(fileIds) || fileIds.length === 0) return {};

  try {
    const result = await postJson(
      {
        action: 'getPhotosBase64',
        fileIds,
      },
      pin
    );
    if (result?.status === 'success' && result.photos && typeof result.photos === 'object') {
      return result.photos;
    }
    return {};
  } catch {
    return {};
  }
}

function normalizeCicloItem(item, fallbackSeccion = '') {
  if (!item || typeof item !== 'object') return null;
  const titulo = String(item.titulo || item.nombre || '').trim();
  const rawFecha = item.fecha !== undefined && item.fecha !== null ? String(item.fecha).trim() : '';
  const fecha = /^\d{4}-\d{2}-\d{2}/.test(rawFecha) ? rawFecha.slice(0, 10) : rawFecha;
  return {
    ...item,
    id: item.id !== undefined && item.id !== null ? String(item.id).trim() : '',
    seccion: String(item.seccion || fallbackSeccion || '').trim(),
    nombre: titulo,
    titulo,
    estado: String(item.estado || 'pendiente').toLowerCase().trim(),
    fecha,
    descripcion: String(item.descripcion || '').trim(),
    responsable: String(item.responsable || item.encargado || '').trim(),
    desarrollo: String(item.desarrollo || '').trim(),
    desarrolloAutor: String(item.desarrolloAutor || item.desarrollo_autor || '').trim(),
    evaluacion: String(item.evaluacion || '').trim(),
  };
}

function normalizeCicloResponse(raw) {
  if (!raw || typeof raw !== 'object') return null;

  // Formato nuevo code.gs: { status: 'success', data: { faseActual, enfasis, actividades, proyectos, servicios } }
  const d = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  if (Array.isArray(d.actividades) || Array.isArray(d.proyectos) || Array.isArray(d.servicios)) {
    return {
      faseActual: Number(d.faseActual) || 1,
      enfasis: d.enfasis || 'Sin énfasis',
      actividades: (Array.isArray(d.actividades) ? d.actividades : [])
        .map((i) => normalizeCicloItem(i, 'actividades'))
        .filter(Boolean),
      proyectos: (Array.isArray(d.proyectos) ? d.proyectos : [])
        .map((i) => normalizeCicloItem(i, 'proyectos'))
        .filter(Boolean),
      servicios: (Array.isArray(d.servicios) ? d.servicios : [])
        .map((i) => normalizeCicloItem(i, 'servicios'))
        .filter(Boolean),
    };
  }

  // Formato legacy Sheets: { config: { faseActual, enfasis }, items: [...] }
  if (Array.isArray(raw.items)) {
    const items = raw.items;
    return {
      faseActual: Number(raw.config?.faseActual) || 1,
      enfasis: raw.config?.enfasis || 'Sin énfasis',
      actividades: items
        .filter((i) => i.seccion === 'actividades' || i.seccion === 'actividad')
        .map((i) => normalizeCicloItem(i, 'actividades'))
        .filter(Boolean),
      proyectos: items
        .filter((i) => i.seccion === 'proyectos' || i.seccion === 'proyecto')
        .map((i) => normalizeCicloItem(i, 'proyectos'))
        .filter(Boolean),
      servicios: items
        .filter((i) => i.seccion === 'servicios' || i.seccion === 'servicio')
        .map((i) => normalizeCicloItem(i, 'servicios'))
        .filter(Boolean),
    };
  }

  return null;
}

export async function getCicloApi(authOrPin = '') {
  const authFields = buildAuthFields(authOrPin);
  const primary = await getJson({ action: 'getCiclo', ...authFields });
  assertAuthorized(primary);
  const parsedPrimary = normalizeCicloResponse(primary);
  if (parsedPrimary) return parsedPrimary;

  // Fallback para despliegues legacy que esperan ?type=ciclo
  const legacy = await getJson({ type: 'ciclo', ...authFields });
  assertAuthorized(legacy);
  const parsedLegacy = normalizeCicloResponse(legacy);
  if (parsedLegacy) return parsedLegacy;

  return {
    faseActual: 1,
    enfasis: 'Sin énfasis',
    actividades: [],
    proyectos: [],
    servicios: [],
  };
}

export async function saveCicloItemApi(seccion, item, pin = '') {
  const titulo = String(item?.titulo || item?.nombre || '').trim();
  const normalizedItem = {
    ...item,
    id: item?.id !== undefined && item?.id !== null ? String(item.id).trim() : '',
    seccion: seccion || item?.seccion || '',
    nombre: titulo,
    titulo,
    estado: String(item?.estado || 'pendiente').toLowerCase().trim(),
    fecha: String(item?.fecha || '').trim(),
    descripcion: String(item?.descripcion || '').trim(),
    responsable: String(item?.responsable || '').trim(),
  };

  if (item?.desarrollo !== undefined) {
    normalizedItem.desarrollo = String(item.desarrollo || '').trim();
  }
  if (item?.evaluacion !== undefined) {
    normalizedItem.evaluacion = String(item.evaluacion || '').trim();
  }

  const result = await postJson({ action: 'saveCicloItem', seccion, item: normalizedItem }, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function deleteCicloItemApi(seccion, id, pin = '') {
  const result = await postJson({ action: 'deleteCicloItem', seccion, id }, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function setCicloFaseApi(faseActual, pin = '') {
  const result = await postJson({ action: 'setCicloFase', faseActual }, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function setEnfasisApi(enfasis, pin = '') {
  const result = await postJson({ action: 'setEnfasis', enfasis }, pin);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

// ============================================================================
// ENDPOINTS NUEVOS: BITÁCORA PERSONAL, CICLO BENEFICIARIOS Y ACCESOS (PINes)
// ============================================================================

export async function appendBitacoraApi(texto, auth) {
  const result = await postJson(
    {
      action: 'appendBitacora',
      texto: String(texto || '').trim(),
    },
    auth
  );
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function updateCicloBeneficiarioApi(
  { id, seccion, desarrollo, nuevaEvaluacion },
  auth
) {
  const payload = {
    action: 'updateCicloBeneficiario',
    id: String(id || '').trim(),
    seccion: String(seccion || '').trim(),
  };
  if (desarrollo !== undefined) {
    payload.desarrollo = String(desarrollo || '').trim();
  }
  if (nuevaEvaluacion !== undefined) {
    payload.nuevaEvaluacion = String(nuevaEvaluacion || '').trim();
  }

  const result = await postJson(payload, auth);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function changeOwnPinApi({ currentPin, newPin }, auth) {
  const result = await postJson(
    {
      action: 'changeOwnPin',
      currentPin: String(currentPin || '').trim(),
      newPin: String(newPin || '').trim(),
    },
    auth
  );
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}

export async function getAccesosStaffApi(auth) {
  const data = await getJson({ action: 'getAccesosStaff', ...buildAuthFields(auth) });
  assertAuthorized(data);
  if (data && data.status === 'success' && Array.isArray(data.data)) {
    return data.data;
  }
  throw new Error(data?.message || 'No se pudieron cargar los PINes de acceso.');
}

export async function saveAccesoStaffApi({ rut, nombre, pin, activo }, auth) {
  const payload = {
    action: 'saveAccesoStaff',
    rut: String(rut || '').trim(),
    nombre: String(nombre || '').trim(),
  };
  if (pin !== undefined) payload.pin = String(pin || '').trim();
  if (activo !== undefined) payload.activo = activo;

  const result = await postJson(payload, auth);
  return {
    ...result,
    success: result.status === 'success' || result.success === true,
  };
}
