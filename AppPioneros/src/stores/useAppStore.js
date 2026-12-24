import { reactive, computed, watch } from 'vue';
import {
  verifyPinApi,
  getPionerosApi,
  savePioneroApi,
  deletePioneroApi,
  updateProgressionApi,
  uploadPhotoApi,
  getCicloApi,
  saveCicloItemApi,
  deleteCicloItemApi,
  setCicloFaseApi,
  setEnfasisApi,
} from '../services/api';
import { getDriveThumbUrl, compressImageToBase64 } from '../utils/image';
import { normalizarComunidad, cleanRut } from '../utils/helpers';

export const STORAGE_KEY = 'app_pioneros_web_v1';
export const DEFAULT_LEGACY_PIN = import.meta.env.VITE_STAFF_PIN || '2026';

const INITIAL_CICLO = () => ({
  faseActual: 1,
  enfasis: 'Sin énfasis',
  porcentajeTotal: 0,
  actividades: [],
  proyectos: [],
  servicios: [],
});

export function calcularPorcentajeCiclo(ciclo) {
  const tareas = [
    ...(ciclo?.actividades || []),
    ...(ciclo?.proyectos || []),
    ...(ciclo?.servicios || []),
  ];
  if (tareas.length === 0) return 0;

  let suma = 0;
  tareas.forEach((t) => {
    const est = String(t.estado || '').toLowerCase().trim();
    if (est === 'completado') suma += 100;
    else if (est === 'en_curso') suma += 50;
  });
  return Math.round(suma / tareas.length);
}

function getFieldCI(obj, ...keys) {
  if (!obj || typeof obj !== 'object') return '';
  const lc = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v]));
  for (const key of keys) {
    const v = lc[key.toLowerCase()];
    if (v !== undefined && v !== null && v !== '') return String(v).trim();
  }
  return '';
}

function parseCoords(rawObj) {
  if (!rawObj || typeof rawObj !== 'object') return null;

  if (Array.isArray(rawObj.coords) && rawObj.coords.length >= 2) {
    const lat = parseFloat(rawObj.coords[0]);
    const lng = parseFloat(rawObj.coords[1]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) return [lat, lng];
  }

  const gpsText = getFieldCI(rawObj, 'COORDS', 'coords', 'coordenadas');
  if (gpsText && gpsText.includes(',')) {
    const parts = gpsText.split(',').map((v) => parseFloat(v.trim()));
    if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      return [parts[0], parts[1]];
    }
  }

  const lat = parseFloat(getFieldCI(rawObj, 'Latitud', 'latitud', 'lat'));
  const lng = parseFloat(getFieldCI(rawObj, 'Longitud', 'longitud', 'lng'));
  if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
    return [lat, lng];
  }

  return null;
}

function mapRawPionero(p, index) {
  const name = getFieldCI(p, 'Nombre', 'nombre', 'Name', 'name');
  const rut = getFieldCI(p, 'RUT', 'rut', 'Rut', 'id');
  if (!name && !rut) return null;

  const rawTel = getFieldCI(p, 'Telefono', 'telefono', 'Teléfono', 'phone');
  const telefono = rawTel.replace(/^\+/, '');
  const rawFoto = getFieldCI(p, 'Foto', 'foto', 'FotoUrl', 'photoUrl');
  const rawComunidad = getFieldCI(p, 'Comunidad', 'comunidad');

  return {
    id: rut || `pionero-${index}-${Date.now()}`,
    rut,
    name,
    email: getFieldCI(p, 'Correo', 'correo', 'Email', 'email'),
    telefono,
    comunidad: rawComunidad ? normalizarComunidad(rawComunidad) : '',
    etapa: getFieldCI(p, 'Etapa', 'etapa') || '',
    fechaNacimiento: getFieldCI(p, 'FechaNacimiento', 'fechanacimiento', 'Fecha_Nacimiento'),
    comuna: getFieldCI(p, 'Direccion', 'direccion', 'Dirección', 'Comuna', 'comuna', 'Address'),
    photoUrl: getDriveThumbUrl(rawFoto, 400) || null,
    coords: parseCoords(p),
    competencia: getFieldCI(p, 'Competencia', 'competencia'),
    comentario: getFieldCI(p, 'Comentario', 'comentario'),
    promesa: getFieldCI(p, 'Promesa', 'promesa') || 'No promesado',
    lugarPromesa: getFieldCI(p, 'LugarPromesa', 'lugarpromesa', 'lugar promesa', 'lugar'),
  };
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const saved = loadPersistedState();
let toastTimer = null;

function createStore() {
  const state = reactive({
    // Auth
    isAuthenticated: Boolean(saved?.isAuthenticated && saved?.staffPin),
    staffPin: saved?.staffPin || '',
    authMode: saved?.authMode === 'local' ? 'local' : 'backend',
    authError: null,
    isVerifyingPin: false,
    legacyPinNotice: null,

    // Pioneros
    pioneros: Array.isArray(saved?.pioneros) ? saved.pioneros : [],
    isLoading: false,
    isSaving: false,
    error: null,
    lastSyncAt: saved?.lastSyncAt || null,

    // Ciclo de Programa
    ciclo: saved?.ciclo
      ? {
          ...INITIAL_CICLO(),
          ...saved.ciclo,
          porcentajeTotal: calcularPorcentajeCiclo(saved.ciclo),
        }
      : INITIAL_CICLO(),

    // UI compartida
    activeTab: 'dashboard',
    toastMessage: '',
    toastType: 'info',

    // Getters computados
    totalPioneros: computed(() => state.pioneros.length),
    comunidades: computed(() => {
      const set = new Set();
      state.pioneros.forEach((p) => {
        if (p.comunidad && p.comunidad.trim()) {
          set.add(normalizarComunidad(p.comunidad));
        }
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
    }),
    pionerosConMapa: computed(() =>
      state.pioneros.filter(
        (p) =>
          Array.isArray(p.coords) &&
          p.coords.length >= 2 &&
          !Number.isNaN(Number(p.coords[0])) &&
          !Number.isNaN(Number(p.coords[1]))
      )
    ),
    pionerosPromesados: computed(
      () =>
        state.pioneros.filter((p) => {
          const val = String(p.promesa || '').toLowerCase().trim();
          return val !== '' && val !== 'no promesado' && val !== 'sin promesa' && val !== 'no';
        }).length
    ),

    // Métodos de UI
    setActiveTab(tab) {
      const valid = ['dashboard', 'pioneros', 'ciclo', 'progresion', 'mapa'];
      if (valid.includes(tab)) {
        state.activeTab = tab;
      }
    },

    showToast(msg, type = 'info', duration = 3000) {
      state.toastMessage = msg;
      state.toastType = type;
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        state.toastMessage = '';
      }, duration);
    },

    clearError() {
      state.error = null;
    },

    dismissLegacyNotice() {
      state.legacyPinNotice = null;
    },

    // Métodos de Auth
    async loginWithPin(pin) {
      const cleanPin = String(pin || '').trim();
      state.authError = null;

      if (!cleanPin) {
        state.authError = 'Ingresa el PIN del equipo para continuar.';
        return { ok: false };
      }

      state.isVerifyingPin = true;
      try {
        const res = await verifyPinApi(cleanPin);

        if (res.status === 'success' && res.valid) {
          state.isAuthenticated = true;
          state.staffPin = cleanPin;
          state.authMode = 'backend';
          state.legacyPinNotice = null;
          state.authError = null;
          state.syncAll();
          return { ok: true, mode: 'backend' };
        }

        if (res.status === 'success' && !res.valid) {
          state.authError = 'PIN incorrecto. Verifica con el equipo de la Avanzada.';
          return { ok: false };
        }

        if (res.status === 'legacy') {
          if (cleanPin === DEFAULT_LEGACY_PIN) {
            state.isAuthenticated = true;
            state.staffPin = cleanPin;
            state.authMode = 'local';
            state.legacyPinNotice =
              'Acceso con PIN local activo. Despliega el nuevo backend/code.gs en Google Apps Script para validar el PIN en la nube.';
            state.authError = null;
            state.syncAll();
            return { ok: true, mode: 'local' };
          }
          state.authError =
            'PIN incorrecto. Además, el script de Google aún no tiene activo verifyPin (actualiza backend/code.gs).';
          return { ok: false };
        }

        // Error de red
        state.authError = res.message || 'No se pudo validar el PIN. Revisa tu conexión a internet.';
        return { ok: false };
      } finally {
        state.isVerifyingPin = false;
      }
    },

    logout() {
      state.isAuthenticated = false;
      state.staffPin = '';
      state.authError = null;
      state.legacyPinNotice = null;
      state.activeTab = 'dashboard';
      state.showToast('Sesión cerrada correctamente.', 'info', 2200);
    },

    // Métodos de Pioneros
    async fetchPioneros() {
      state.isLoading = true;
      state.error = null;
      try {
        const rawList = await getPionerosApi(state.staffPin);
        const mapped = rawList.map(mapRawPionero).filter(Boolean);
        state.pioneros = mapped;
        state.lastSyncAt = new Date().toISOString();
        return mapped;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu PIN ya no es válido. Ingresa nuevamente.';
          state.logout();
          return [];
        }
        console.error('[store] Error en fetchPioneros:', err);
        state.error = 'No se pudieron cargar los datos de pioner@s.';
        return state.pioneros;
      } finally {
        state.isLoading = false;
      }
    },

    async savePionero(pionero) {
      const prev = [...state.pioneros];
      const normCom = pionero.comunidad ? normalizarComunidad(pionero.comunidad) : '';
      const normalized = {
        ...pionero,
        id: pionero.rut || pionero.id || `pionero-${Date.now()}`,
        comunidad: normCom === 'Sin comunidad' ? '' : normCom,
        photoUrl: pionero.photoUrl ? getDriveThumbUrl(pionero.photoUrl, 400) || pionero.photoUrl : null,
      };

      const targetKey = cleanRut(normalized.rut) || normalized.id;
      const existsIdx = prev.findIndex(
        (p) => (cleanRut(p.rut) && cleanRut(p.rut) === targetKey) || p.id === normalized.id
      );

      if (existsIdx >= 0) {
        state.pioneros = prev.map((p, i) => (i === existsIdx ? { ...p, ...normalized } : p));
      } else {
        state.pioneros = [normalized, ...prev];
      }

      state.isSaving = true;
      state.error = null;

      try {
        const res = await savePioneroApi(normalized, state.staffPin);
        if (!res || res.success === false) {
          throw new Error(res?.message || 'El servidor rechazó los datos.');
        }
        state.showToast('Ficha guardada en Google Sheets.', 'success');
        return true;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return false;
        }
        console.error('[store] Error en savePionero:', err);
        state.pioneros = prev;
        state.error = 'No se pudo guardar en Google Sheets. Se restauró la versión anterior.';
        state.showToast('Error al guardar la ficha.', 'error');
        return false;
      } finally {
        state.isSaving = false;
      }
    },

    async deletePionero(rutOrId) {
      const prev = [...state.pioneros];
      const target = prev.find(
        (p) =>
          p.id === rutOrId ||
          p.rut === rutOrId ||
          (cleanRut(p.rut) && cleanRut(p.rut) === cleanRut(rutOrId))
      );
      const rutToDelete = target?.rut || rutOrId;

      state.pioneros = prev.filter((p) => p !== target && p.id !== rutOrId && p.rut !== rutOrId);
      state.isSaving = true;
      state.error = null;

      try {
        const res = await deletePioneroApi(rutToDelete, state.staffPin);
        if (!res || res.success === false) {
          throw new Error(res?.message || 'No se pudo eliminar.');
        }
        state.showToast('Registro eliminado de la planilla.', 'success');
        return true;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return false;
        }
        console.error('[store] Error en deletePionero:', err);
        state.pioneros = prev;
        state.error = 'No se pudo eliminar el registro en Google Sheets.';
        state.showToast('Error al eliminar registro.', 'error');
        return false;
      } finally {
        state.isSaving = false;
      }
    },

    async deletePioneros(targets) {
      if (!Array.isArray(targets) || targets.length === 0) {
        return { deleted: 0, failed: 0, failedKeys: [] };
      }

      const prev = [...state.pioneros];
      const matched = [];
      const seen = new Set();

      targets.forEach((entry) => {
        const rutOrId = typeof entry === 'object' ? (entry?.rut || entry?.id) : entry;
        const found = prev.find(
          (p) =>
            p === entry ||
            p.id === rutOrId ||
            p.rut === rutOrId ||
            (cleanRut(p.rut) && cleanRut(p.rut) === cleanRut(rutOrId))
        );
        if (found && !seen.has(found)) {
          seen.add(found);
          matched.push(found);
        }
      });

      if (matched.length === 0) {
        return { deleted: 0, failed: 0, failedKeys: [] };
      }

      const matchedSet = new Set(matched);
      state.pioneros = prev.filter((p) => !matchedSet.has(p));
      state.isSaving = true;
      state.error = null;

      const deletedSet = new Set();
      const failedKeys = [];

      try {
        for (const pionero of matched) {
          const rutToDelete = pionero.rut || pionero.id;
          try {
            const res = await deletePioneroApi(rutToDelete, state.staffPin);
            if (!res || res.success === false) {
              failedKeys.push(cleanRut(pionero.rut) || String(pionero.id || pionero.name || ''));
            } else {
              deletedSet.add(pionero);
            }
          } catch (err) {
            if (err?.code === 'UNAUTHORIZED') {
              state.pioneros = prev.filter((p) => !deletedSet.has(p));
              state.logout();
              return { deleted: deletedSet.size, failed: matched.length - deletedSet.size, failedKeys };
            }
            console.error('[store] Error en deletePioneros:', err);
            failedKeys.push(cleanRut(pionero.rut) || String(pionero.id || pionero.name || ''));
          }
        }

        if (failedKeys.length > 0) {
          state.pioneros = prev.filter((p) => !deletedSet.has(p));
          if (deletedSet.size > 0) {
            state.showToast(
              `Se eliminaron ${deletedSet.size} registros; ${failedKeys.length} no se pudieron borrar.`,
              'error',
              3600
            );
          } else {
            state.showToast('No se pudieron eliminar los registros en Google Sheets.', 'error');
          }
        } else {
          const count = deletedSet.size;
          state.showToast(
            count === 1
              ? '1 registro eliminado de la planilla.'
              : `${count} registros eliminados de la planilla.`,
            'success'
          );
        }

        return { deleted: deletedSet.size, failed: failedKeys.length, failedKeys };
      } finally {
        state.isSaving = false;
      }
    },

    async updateProgression(id, competencia, comentario, promesa, lugarPromesa, etapa, comunidad) {
      const prev = [...state.pioneros];
      const target = prev.find((p) => p.id === id || p.rut === id);
      if (!target) return false;

      const nextEtapa = etapa !== undefined ? etapa : target.etapa;
      let nextComunidad = target.comunidad || '';
      if (comunidad !== undefined) {
        const normCom = comunidad ? normalizarComunidad(comunidad) : '';
        nextComunidad = normCom === 'Sin comunidad' ? '' : normCom;
      }
      const comunidadChanged = comunidad !== undefined && nextComunidad !== (target.comunidad || '');

      const updatedFields = {
        competencia: competencia ?? target.competencia ?? '',
        comentario: comentario ?? target.comentario ?? '',
        promesa: promesa || target.promesa || 'No promesado',
        lugarPromesa: lugarPromesa ?? target.lugarPromesa ?? '',
        etapa: nextEtapa,
        comunidad: nextComunidad,
      };

      state.pioneros = prev.map((p) => (p.id === target.id ? { ...p, ...updatedFields } : p));
      state.isSaving = true;
      state.error = null;

      try {
        const res = await updateProgressionApi(
          {
            id: target.id,
            rut: target.rut,
            name: target.name,
            etapa: updatedFields.etapa,
            comunidad: updatedFields.comunidad,
            competencia: updatedFields.competencia,
            comentario: updatedFields.comentario,
            promesa: updatedFields.promesa,
            lugarPromesa: updatedFields.lugarPromesa,
          },
          state.staffPin
        );

        if (!res || res.success === false) {
          throw new Error(res?.message || 'Error al guardar progresión.');
        }

        // Respaldo compatible si el Apps Script desplegado aún no procesa comunidad en updateProgression
        if (comunidadChanged && target.rut) {
          const syncRes = await savePioneroApi({ ...target, ...updatedFields }, state.staffPin);
          if (!syncRes || syncRes.success === false) {
            throw new Error(syncRes?.message || 'Error al actualizar comunidad en planilla.');
          }
        }

        state.showToast('Progresión actualizada.', 'success');
        return true;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return false;
        }
        console.error('[store] Error en updateProgression:', err);
        state.pioneros = prev;
        state.error = 'No se pudo guardar la progresión en la planilla.';
        state.showToast('Error al guardar progresión.', 'error');
        return false;
      } finally {
        state.isSaving = false;
      }
    },

    async uploadPhoto(file, nombre = '', rut = '') {
      state.isSaving = true;
      state.error = null;
      try {
        const base64 =
          typeof file === 'string' && file.startsWith('data:image/')
            ? file
            : await compressImageToBase64(file, 640, 0.78);

        const res = await uploadPhotoApi(base64, nombre, rut, state.staffPin);
        const finalUrl = res?.url ? getDriveThumbUrl(res.url, 400) || res.url : '';

        if (finalUrl && rut) {
          const rutKey = cleanRut(rut);
          state.pioneros = state.pioneros.map((p) =>
            cleanRut(p.rut) === rutKey || p.id === rut ? { ...p, photoUrl: finalUrl } : p
          );
        }

        if (finalUrl) {
          state.showToast('Foto subida a Google Drive.', 'success');
          return finalUrl;
        }

        throw new Error(res?.message || 'No se recibió URL de la foto.');
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return null;
        }
        console.error('[store] Error en uploadPhoto:', err);
        state.error = 'No se pudo subir la foto a Drive.';
        state.showToast('Error al subir foto.', 'error');
        return null;
      } finally {
        state.isSaving = false;
      }
    },

    // Métodos del Ciclo de Programa
    async fetchCiclo() {
      try {
        const data = await getCicloApi(state.staffPin);
        const cicloArmado = {
          faseActual: Number(data.faseActual) || 1,
          enfasis: data.enfasis || 'Sin énfasis',
          actividades: Array.isArray(data.actividades) ? data.actividades : [],
          proyectos: Array.isArray(data.proyectos) ? data.proyectos : [],
          servicios: Array.isArray(data.servicios) ? data.servicios : [],
        };
        cicloArmado.porcentajeTotal = calcularPorcentajeCiclo(cicloArmado);
        state.ciclo = cicloArmado;
        return cicloArmado;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return state.ciclo;
        }
        console.error('[store] Error en fetchCiclo:', err);
        return state.ciclo;
      }
    },

    async setCicloFase(faseActual) {
      const prevFase = state.ciclo.faseActual;
      state.ciclo = { ...state.ciclo, faseActual: Number(faseActual) || 1 };
      try {
        const res = await setCicloFaseApi(state.ciclo.faseActual, state.staffPin);
        if (!res?.success) {
          throw new Error(res?.message || 'El servidor no confirmó el cambio de fase.');
        }
        state.showToast(`Fase ${state.ciclo.faseActual} guardada.`, 'success', 2000);
        return true;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return false;
        }
        state.ciclo = { ...state.ciclo, faseActual: prevFase };
        state.showToast(err?.message || 'No se pudo actualizar la fase.', 'error');
        return false;
      }
    },

    async setEnfasis(enfasis) {
      const prevEnfasis = state.ciclo.enfasis;
      state.ciclo = { ...state.ciclo, enfasis: String(enfasis || '').trim() || 'Sin énfasis' };
      try {
        const res = await setEnfasisApi(state.ciclo.enfasis, state.staffPin);
        if (!res?.success) {
          throw new Error(res?.message || 'El servidor no confirmó el énfasis.');
        }
        state.showToast('Énfasis actualizado.', 'success', 2000);
        return true;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return false;
        }
        state.ciclo = { ...state.ciclo, enfasis: prevEnfasis };
        state.showToast(err?.message || 'No se pudo actualizar el énfasis.', 'error');
        return false;
      }
    },

    async addCicloItem(seccion, data) {
      const estadoLimpio = data.estado ? String(data.estado).toLowerCase().trim() : 'pendiente';
      const item = { ...data, estado: estadoLimpio, id: String(data.id || Date.now()) };
      const prevCiclo = { ...state.ciclo };

      const nuevoCiclo = {
        ...state.ciclo,
        [seccion]: [item, ...(state.ciclo[seccion] || [])],
      };
      nuevoCiclo.porcentajeTotal = calcularPorcentajeCiclo(nuevoCiclo);
      state.ciclo = nuevoCiclo;

      try {
        const res = await saveCicloItemApi(seccion, item, state.staffPin);
        if (!res?.success) {
          throw new Error(res?.message || 'El servidor no confirmó el guardado.');
        }
        state.showToast('Elemento agregado al ciclo.', 'success', 2200);
        return item;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return null;
        }
        state.ciclo = prevCiclo;
        state.showToast(err?.message || 'Error al guardar elemento del ciclo.', 'error');
        return null;
      }
    },

    async updateCicloItem(seccion, id, data) {
      const prevCiclo = { ...state.ciclo };
      let itemActualizado = null;
      const sanitized = { ...data };
      if (sanitized.estado) {
        sanitized.estado = String(sanitized.estado).toLowerCase().trim();
      }

      const nuevaLista = (state.ciclo[seccion] || []).map((i) => {
        if (String(i.id) === String(id)) {
          itemActualizado = { ...i, ...sanitized };
          return itemActualizado;
        }
        return i;
      });

      if (!itemActualizado) return null;

      const nuevoCiclo = { ...state.ciclo, [seccion]: nuevaLista };
      nuevoCiclo.porcentajeTotal = calcularPorcentajeCiclo(nuevoCiclo);
      state.ciclo = nuevoCiclo;

      try {
        const res = await saveCicloItemApi(seccion, itemActualizado, state.staffPin);
        if (!res?.success) {
          throw new Error(res?.message || 'El servidor no confirmó la actualización.');
        }
        return itemActualizado;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return null;
        }
        state.ciclo = prevCiclo;
        state.showToast(err?.message || 'No se pudo actualizar el elemento.', 'error');
        return null;
      }
    },

    async deleteCicloItem(seccion, id) {
      const prevCiclo = { ...state.ciclo };
      const nuevoCiclo = {
        ...state.ciclo,
        [seccion]: (state.ciclo[seccion] || []).filter((i) => String(i.id) !== String(id)),
      };
      nuevoCiclo.porcentajeTotal = calcularPorcentajeCiclo(nuevoCiclo);
      state.ciclo = nuevoCiclo;

      try {
        const res = await deleteCicloItemApi(seccion, id, state.staffPin);
        if (!res?.success) {
          throw new Error(res?.message || 'El servidor no confirmó la eliminación.');
        }
        state.showToast('Elemento eliminado del ciclo.', 'success', 2000);
        return true;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.logout();
          return false;
        }
        state.ciclo = prevCiclo;
        state.showToast(err?.message || 'No se pudo eliminar el elemento.', 'error');
        return false;
      }
    },

    async deleteCicloItems(entries) {
      if (!Array.isArray(entries) || entries.length === 0) {
        return { deleted: 0, failed: 0 };
      }

      const validEntries = entries.filter(
        (e) => e?.seccion && e?.id !== undefined && e?.id !== null
      );
      if (validEntries.length === 0) {
        return { deleted: 0, failed: 0 };
      }

      const prevCiclo = { ...state.ciclo };
      const toRemoveBySec = validEntries.reduce((acc, { seccion, id }) => {
        if (!acc[seccion]) acc[seccion] = new Set();
        acc[seccion].add(String(id));
        return acc;
      }, {});

      const nextCiclo = { ...state.ciclo };
      Object.keys(toRemoveBySec).forEach((sec) => {
        const idsSet = toRemoveBySec[sec];
        nextCiclo[sec] = (state.ciclo[sec] || []).filter((i) => !idsSet.has(String(i.id)));
      });
      nextCiclo.porcentajeTotal = calcularPorcentajeCiclo(nextCiclo);
      state.ciclo = nextCiclo;

      state.isSaving = true;
      const deletedKeys = new Set();
      let failedCount = 0;

      try {
        for (const { seccion, id } of validEntries) {
          try {
            const res = await deleteCicloItemApi(seccion, id, state.staffPin);
            if (!res?.success) {
              failedCount++;
            } else {
              deletedKeys.add(`${seccion}::${String(id)}`);
            }
          } catch (err) {
            if (err?.code === 'UNAUTHORIZED') {
              state.ciclo = prevCiclo;
              state.logout();
              return { deleted: 0, failed: validEntries.length };
            }
            failedCount++;
          }
        }

        if (failedCount > 0) {
          const reconciled = { ...prevCiclo };
          ['actividades', 'proyectos', 'servicios'].forEach((sec) => {
            reconciled[sec] = (prevCiclo[sec] || []).filter(
              (i) => !deletedKeys.has(`${sec}::${String(i.id)}`)
            );
          });
          reconciled.porcentajeTotal = calcularPorcentajeCiclo(reconciled);
          state.ciclo = reconciled;
          state.showToast(
            deletedKeys.size > 0
              ? `Se eliminaron ${deletedKeys.size} ítems y ${failedCount} no pudieron borrarse.`
              : 'No se pudieron eliminar los elementos seleccionados.',
            'error'
          );
        } else {
          const n = deletedKeys.size;
          state.showToast(
            n === 1 ? 'Elemento eliminado del ciclo.' : `${n} elementos eliminados del ciclo.`,
            'success',
            2200
          );
        }

        return { deleted: deletedKeys.size, failed: failedCount };
      } finally {
        state.isSaving = false;
      }
    },

    // Sincronización integral
    async syncAll(silent = false) {
      if (!state.isAuthenticated) return;
      state.isLoading = true;
      try {
        const results = await Promise.allSettled([state.fetchPioneros(), state.fetchCiclo()]);
        const anyRejected = results.some((r) => r.status === 'rejected');
        if (!silent) {
          if (anyRejected) {
            state.showToast('Sincronización parcial. Revisa tu conexión.', 'error');
          } else {
            state.showToast('Datos actualizados desde Google Sheets.', 'success', 2400);
          }
        }
      } finally {
        state.isLoading = false;
      }
    },
  });

  // Persistencia reactiva en localStorage
  watch(
    () => ({
      isAuthenticated: state.isAuthenticated,
      staffPin: state.staffPin,
      authMode: state.authMode,
      pioneros: state.pioneros,
      ciclo: state.ciclo,
      lastSyncAt: state.lastSyncAt,
    }),
    (snapshot) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch (err) {
        console.warn('[store] No se pudo guardar en localStorage:', err);
      }
    },
    { deep: true }
  );

  return state;
}

const storeInstance = createStore();

export function useAppStore() {
  return storeInstance;
}

export default useAppStore;
