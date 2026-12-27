import { reactive, computed, watch } from 'vue';
import {
  verifyPinApi,
  verifyBeneficiarioPinApi,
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
  appendBitacoraApi,
  updateCicloBeneficiarioApi,
  changeOwnPinApi,
  getAccesosStaffApi,
  saveAccesoStaffApi,
} from '../services/api';
import { getDriveThumbUrl, compressImageToBase64 } from '../utils/image';
import { normalizarComunidad, cleanRut } from '../utils/helpers';

export const STORAGE_KEY = 'app_pioneros_web_v1';
export const BITACORA_SEEN_KEY = 'app_pioneros_bitacora_seen_v1';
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
  const publicId = getFieldCI(p, 'publicId', 'publicid');
  if (!name && !rut && !publicId) return null;

  const rawTel = getFieldCI(p, 'Telefono', 'telefono', 'Teléfono', 'phone');
  const telefono = rawTel.replace(/^\+/, '');
  const rawFoto = getFieldCI(p, 'Foto', 'foto', 'FotoUrl', 'photoUrl');
  const rawComunidad = getFieldCI(p, 'Comunidad', 'comunidad');
  const isSelf = p?.isSelf === true || String(p?.isSelf || '').toLowerCase() === 'true';

  return {
    id: rut || publicId || `pionero-${index}-${Date.now()}`,
    publicId,
    isSelf,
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
    bitacora: getFieldCI(p, 'Bitacora', 'bitacora'),
    bitacoraFecha: getFieldCI(p, 'BitacoraFecha', 'bitacoraFecha', 'bitacora_fecha'),
  };
}

function loadBitacoraSeenMap() {
  try {
    const raw = localStorage.getItem(BITACORA_SEEN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveBitacoraSeenMap(map) {
  try {
    localStorage.setItem(BITACORA_SEEN_KEY, JSON.stringify(map || {}));
  } catch (err) {
    console.warn('[store] No se pudo guardar bitacoraSeenMap:', err);
  }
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
const savedRole = saved?.authRole === 'beneficiario' ? 'beneficiario' : 'staff';
let toastTimer = null;

function createStore() {
  const state = reactive({
    // Auth
    isAuthenticated: Boolean(
      saved?.isAuthenticated &&
        saved?.staffPin &&
        (savedRole !== 'beneficiario' || saved?.beneficiarioId)
    ),
    authRole: savedRole,
    staffPin: saved?.staffPin || '',
    beneficiarioId: saved?.beneficiarioId || '',
    beneficiarioName: saved?.beneficiarioName || '',
    beneficiarioComunidad: saved?.beneficiarioComunidad || '',
    authMode: saved?.authMode === 'local' ? 'local' : 'backend',
    authError: null,
    isVerifyingPin: false,
    legacyPinNotice: null,
    pendingOpenMyBitacora: false,
    accesos: [],
    isLoadingAccesos: false,
    bitacoraSeenMap: loadBitacoraSeenMap(),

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
    isStaff: computed(() => state.isAuthenticated && state.authRole === 'staff'),
    isBeneficiario: computed(() => state.isAuthenticated && state.authRole === 'beneficiario'),
    myPionero: computed(() => {
      if (!state.isBeneficiario) return null;
      return (
        state.pioneros.find(
          (p) => p.isSelf || (state.beneficiarioId && p.publicId === state.beneficiarioId)
        ) || null
      );
    }),
    unreadBitacoraCount: computed(() => {
      if (!state.isStaff) return 0;
      return state.pioneros.filter((p) => state.hasUnreadBitacora(p)).length;
    }),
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

    getBitacoraKey(pionero) {
      if (!pionero) return '';
      return cleanRut(pionero.rut) || String(pionero.publicId || pionero.id || '');
    },

    hasUnreadBitacora(pionero) {
      if (!state.isStaff || !pionero) return false;
      const texto = String(pionero.bitacora || '').trim();
      const fecha = String(pionero.bitacoraFecha || '').trim();
      if (!texto || !fecha) return false;
      const key = state.getBitacoraKey(pionero);
      if (!key) return false;
      return state.bitacoraSeenMap[key] !== fecha;
    },

    markBitacoraSeen(pionero) {
      if (!state.isStaff || !pionero) return;
      const fecha = String(pionero.bitacoraFecha || '').trim();
      const key = state.getBitacoraKey(pionero);
      if (!key || !fecha) return;
      if (state.bitacoraSeenMap[key] === fecha) return;
      state.bitacoraSeenMap = {
        ...state.bitacoraSeenMap,
        [key]: fecha,
      };
      saveBitacoraSeenMap(state.bitacoraSeenMap);
    },

    openMyBitacoraShortcut() {
      if (!state.isBeneficiario) return;
      state.pendingOpenMyBitacora = true;
      state.setActiveTab('progresion');
    },

    consumePendingMyBitacora() {
      const pending = state.pendingOpenMyBitacora;
      state.pendingOpenMyBitacora = false;
      return pending;
    },

    // Métodos de Auth
    getAuthSession() {
      return {
        role: state.authRole,
        pin: state.staffPin,
        publicId: state.beneficiarioId,
      };
    },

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
          state.pioneros = [];
          state.ciclo = INITIAL_CICLO();
          state.accesos = [];
          state.isAuthenticated = true;
          state.authRole = 'staff';
          state.staffPin = cleanPin;
          state.beneficiarioId = '';
          state.beneficiarioName = '';
          state.beneficiarioComunidad = '';
          state.pendingOpenMyBitacora = false;
          state.activeTab = 'dashboard';
          state.authMode = 'backend';
          state.legacyPinNotice = null;
          state.authError = null;
          state.syncAll();
          return { ok: true, mode: 'backend', role: 'staff' };
        }

        if (res.status === 'success' && !res.valid) {
          state.authError = 'PIN incorrecto. Verifica con el equipo de la Avanzada.';
          return { ok: false };
        }

        if (res.status === 'legacy') {
          if (cleanPin === DEFAULT_LEGACY_PIN) {
            state.pioneros = [];
            state.ciclo = INITIAL_CICLO();
            state.accesos = [];
            state.isAuthenticated = true;
            state.authRole = 'staff';
            state.staffPin = cleanPin;
            state.beneficiarioId = '';
            state.beneficiarioName = '';
            state.beneficiarioComunidad = '';
            state.pendingOpenMyBitacora = false;
            state.activeTab = 'dashboard';
            state.authMode = 'local';
            state.legacyPinNotice =
              'Acceso con PIN local activo. Despliega el nuevo backend/code.gs en Google Apps Script para validar el PIN en la nube.';
            state.authError = null;
            state.syncAll();
            return { ok: true, mode: 'local', role: 'staff' };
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

    async loginAsBeneficiario(publicId, pin) {
      const cleanPublicId = String(publicId || '').trim();
      const cleanPin = String(pin || '').trim();
      state.authError = null;

      if (!cleanPublicId) {
        state.authError = 'Selecciona tu nombre de la lista para continuar.';
        return { ok: false };
      }

      if (!cleanPin) {
        state.authError = 'Ingresa tu PIN individual para continuar.';
        return { ok: false };
      }

      state.isVerifyingPin = true;
      try {
        const res = await verifyBeneficiarioPinApi(cleanPublicId, cleanPin);

        if (res.status === 'success' && res.valid) {
          state.pioneros = [];
          state.ciclo = INITIAL_CICLO();
          state.accesos = [];
          state.lastSyncAt = null;
          state.isAuthenticated = true;
          state.authRole = 'beneficiario';
          state.staffPin = cleanPin;
          state.beneficiarioId = res.profile?.publicId || cleanPublicId;
          state.beneficiarioName = res.profile?.nombre || '';
          state.beneficiarioComunidad = res.profile?.comunidad || '';
          state.pendingOpenMyBitacora = false;
          state.activeTab = 'dashboard';
          state.authMode = 'backend';
          state.legacyPinNotice = null;
          state.authError = null;
          state.syncAll(true);
          return { ok: true, role: 'beneficiario', profile: res.profile };
        }

        state.authError =
          res.message || 'PIN individual incorrecto. Consulta con el equipo de dirigentes.';
        return { ok: false };
      } finally {
        state.isVerifyingPin = false;
      }
    },

    logout(keepAuthError = false) {
      state.isAuthenticated = false;
      state.authRole = 'staff';
      state.staffPin = '';
      state.beneficiarioId = '';
      state.beneficiarioName = '';
      state.beneficiarioComunidad = '';
      state.pioneros = [];
      state.ciclo = INITIAL_CICLO();
      state.accesos = [];
      state.lastSyncAt = null;
      state.pendingOpenMyBitacora = false;
      state.error = null;
      if (!keepAuthError) {
        state.authError = null;
      }
      state.legacyPinNotice = null;
      state.activeTab = 'dashboard';
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Sin acción si localStorage no está disponible
      }
      state.showToast('Sesión cerrada correctamente.', 'info', 2200);
    },

    // Métodos de Pioneros
    async fetchPioneros() {
      state.isLoading = true;
      state.error = null;
      try {
        const rawList = await getPionerosApi(state.getAuthSession());
        const mapped = rawList.map(mapRawPionero).filter(Boolean);
        state.pioneros = mapped;
        if (state.isBeneficiario) {
          const selfRec = mapped.find(
            (p) => p.isSelf || (state.beneficiarioId && p.publicId === state.beneficiarioId)
          );
          if (selfRec) {
            if (selfRec.name) state.beneficiarioName = selfRec.name;
            state.beneficiarioComunidad = selfRec.comunidad || '';
          }
        }
        state.lastSyncAt = new Date().toISOString();
        return mapped;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu PIN ya no es válido. Ingresa nuevamente.';
          state.logout(true);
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
        const data = await getCicloApi(state.getAuthSession());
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
          state.logout(true);
          return state.ciclo;
        }
        console.error('[store] Error en fetchCiclo:', err);
        return state.ciclo;
      }
    },

    // Acciones exclusivas de Beneficiario
    async appendMyBitacora(texto) {
      if (!state.isBeneficiario) return { ok: false, message: 'Acción exclusiva para beneficiarios.' };
      const cleanTexto = String(texto || '').trim();
      if (!cleanTexto) {
        return { ok: false, message: 'Escribe un apunte antes de guardar.' };
      }

      state.isSaving = true;
      state.error = null;
      try {
        const res = await appendBitacoraApi(cleanTexto, state.getAuthSession());
        if (!res?.success) {
          throw new Error(res?.message || 'No se pudo guardar el apunte.');
        }

        state.pioneros = state.pioneros.map((p) =>
          p.isSelf || (state.beneficiarioId && p.publicId === state.beneficiarioId)
            ? {
                ...p,
                bitacora: res.bitacora || p.bitacora,
                bitacoraFecha: res.bitacoraFecha || new Date().toISOString(),
              }
            : p
        );
        state.showToast('Apunte guardado en tu Bitácora Personal.', 'success', 2400);
        return { ok: true, bitacora: res.bitacora, bitacoraFecha: res.bitacoraFecha };
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu sesión expiró. Ingresa nuevamente.';
          state.logout(true);
          return { ok: false, message: err.message };
        }
        state.showToast(err?.message || 'Error al guardar en tu bitácora.', 'error');
        return { ok: false, message: err?.message || 'Error al guardar en tu bitácora.' };
      } finally {
        state.isSaving = false;
      }
    },

    async updateCicloAsBeneficiario(seccion, id, { desarrollo, nuevaEvaluacion } = {}) {
      if (!state.isBeneficiario) return null;
      const targetId = String(id || '').trim();
      if (!targetId) return null;

      state.isSaving = true;
      state.error = null;
      try {
        const res = await updateCicloBeneficiarioApi(
          { id: targetId, seccion, desarrollo, nuevaEvaluacion },
          state.getAuthSession()
        );
        if (!res?.success) {
          throw new Error(res?.message || 'No se pudo guardar tu aporte en el ciclo.');
        }

        const resolvedSeccion = res.seccion || seccion;
        let updatedItem = null;
        if (resolvedSeccion && Array.isArray(state.ciclo[resolvedSeccion])) {
          const nextList = state.ciclo[resolvedSeccion].map((item) => {
            if (String(item.id) === targetId) {
              updatedItem = {
                ...item,
                desarrollo: res.desarrollo !== undefined ? res.desarrollo : item.desarrollo,
                desarrolloAutor:
                  res.desarrolloAutor !== undefined ? res.desarrolloAutor : item.desarrolloAutor,
                evaluacion: res.evaluacion !== undefined ? res.evaluacion : item.evaluacion,
              };
              return updatedItem;
            }
            return item;
          });
          state.ciclo = { ...state.ciclo, [resolvedSeccion]: nextList };
        }

        state.showToast('Aporte guardado en el ciclo.', 'success', 2200);
        return updatedItem || res;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu sesión expiró. Ingresa nuevamente.';
          state.logout(true);
          return null;
        }
        state.showToast(err?.message || 'No se pudo guardar tu aporte.', 'error');
        return null;
      } finally {
        state.isSaving = false;
      }
    },

    async changeOwnPin(currentPin, newPin) {
      if (!state.isBeneficiario) {
        return { ok: false, message: 'Acción exclusiva para beneficiarios.' };
      }
      const cleanCurrent = String(currentPin || '').trim();
      const cleanNew = String(newPin || '').trim();

      if (!/^\d{4,8}$/.test(cleanNew)) {
        return { ok: false, message: 'El nuevo PIN debe tener entre 4 y 8 dígitos numéricos.' };
      }

      state.isSaving = true;
      try {
        const res = await changeOwnPinApi(
          { currentPin: cleanCurrent, newPin: cleanNew },
          state.getAuthSession()
        );
        if (!res?.success) {
          return { ok: false, message: res?.message || 'No se pudo actualizar tu PIN.' };
        }
        state.staffPin = cleanNew;
        state.showToast('Tu PIN individual fue actualizado.', 'success', 2400);
        return { ok: true };
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu PIN actual no es válido. Ingresa nuevamente.';
          state.logout(true);
          return { ok: false, message: err.message };
        }
        return { ok: false, message: err?.message || 'No se pudo actualizar tu PIN.' };
      } finally {
        state.isSaving = false;
      }
    },

    // Gestión de PINes individuales (exclusivo Staff)
    async fetchAccesosStaff() {
      if (!state.isStaff) return [];
      state.isLoadingAccesos = true;
      try {
        const data = await getAccesosStaffApi(state.getAuthSession());
        state.accesos = Array.isArray(data) ? data : [];
        return state.accesos;
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu PIN de staff ya no es válido.';
          state.logout(true);
          return [];
        }
        state.showToast(err?.message || 'No se pudieron cargar los PINes de acceso.', 'error');
        return state.accesos;
      } finally {
        state.isLoadingAccesos = false;
      }
    },

    async saveAccesoStaff({ rut, nombre, pin, activo }) {
      if (!state.isStaff) return { ok: false, message: 'Acción exclusiva para el staff.' };
      state.isSaving = true;
      try {
        const res = await saveAccesoStaffApi(
          { rut, nombre, pin, activo },
          state.getAuthSession()
        );
        if (!res?.success) {
          return { ok: false, message: res?.message || 'No se pudo guardar el acceso.' };
        }

        if (res.acceso) {
          const targetRut = cleanRut(res.acceso.rut);
          const idx = state.accesos.findIndex(
            (a) =>
              (targetRut && cleanRut(a.rut) === targetRut) ||
              (a.publicId && a.publicId === res.acceso.publicId) ||
              String(a.nombre || '').toLowerCase() === String(res.acceso.nombre || '').toLowerCase()
          );
          if (idx >= 0) {
            state.accesos = state.accesos.map((a, i) =>
              i === idx ? { ...a, ...res.acceso } : a
            );
          } else {
            state.accesos = [...state.accesos, res.acceso];
          }
        }

        state.showToast('PIN de acceso guardado en Google Sheets.', 'success', 2200);
        return { ok: true, acceso: res.acceso };
      } catch (err) {
        if (err?.code === 'UNAUTHORIZED') {
          state.authError = 'Tu PIN de staff ya no es válido.';
          state.logout(true);
          return { ok: false, message: err.message };
        }
        state.showToast(err?.message || 'No se pudo guardar el PIN.', 'error');
        return { ok: false, message: err?.message || 'No se pudo guardar el PIN.' };
      } finally {
        state.isSaving = false;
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
      authRole: state.authRole,
      staffPin: state.staffPin,
      beneficiarioId: state.beneficiarioId,
      beneficiarioName: state.beneficiarioName,
      beneficiarioComunidad: state.beneficiarioComunidad,
      authMode: state.authMode,
      pioneros: state.pioneros,
      ciclo: state.ciclo,
      lastSyncAt: state.lastSyncAt,
    }),
    (snapshot) => {
      try {
        if (!snapshot.isAuthenticated) {
          localStorage.removeItem(STORAGE_KEY);
          return;
        }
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
