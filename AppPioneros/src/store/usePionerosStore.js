import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getPioneros, savePionero as apiSavePionero, saveProgresion, deletePioneroApi } from '../services/api';

const INITIAL_PIONEROS = [];

const usePionerosStore = create(
  persist(
    (set, get) => ({
      pioneros: INITIAL_PIONEROS,
      isLoading: false,
      isSaving: false,
      error: null,

fetchPioneros: async () => {
        set({ isLoading: true, error: null });
        try {
          // 1. Traemos los datos frescos de la API
          const response = await getPioneros();

          // 2. Verificamos que sea un arreglo
          const data = Array.isArray(response) ? response : (response?.data || []);

          // 3. El Colador Inteligente (ignora mayúsculas/minúsculas)
          const g = (obj, ...keys) => {
            const lc = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v]));
            for (const k of keys) {
              const v = lc[k.toLowerCase()];
              if (v !== undefined && v !== null && v !== '') return String(v).trim();
            }
            return '';
          };

          // 4. Mapeo DEFINITIVO (Tus reglas originales + Promesa)
          const mapped = data
            .map((p, index) => {
              const name = g(p, 'Nombre', 'nombre', 'Name', 'name');
              const rut = g(p, 'RUT', 'rut', 'Rut', 'id');

              // Si no hay nombre ni RUT, es una fila vacía del Excel
              if (!name && !rut) return null;

              const rawTel = g(p, 'Telefono', 'telefono', 'phone');
              const telefono = rawTel.replace(/^\+/, '');

              return {
                id: rut || `temp-${index}-${Date.now()}`,
                rut: rut,
                name: name,
                email: g(p, 'Correo', 'correo', 'Email', 'email'),
                telefono,
                comunidad: g(p, 'Comunidad', 'comunidad'),
                etapa: g(p, 'Etapa', 'etapa') || 'SENDERO',
                fechaNacimiento: g(p, 'FechaNacimiento', 'fechanacimiento', 'Fecha_Nacimiento'),
                comuna: g(p, 'Direccion', 'direccion', 'Dirección', 'Address'),
                
                // Tu regla original para las fotos
                photoUrl: (() => {
                  const rawUrl = g(p, 'Foto', 'foto', 'FotoUrl', 'photoUrl');
                  if (!rawUrl) return null;
                  if (rawUrl.length > 5 && !rawUrl.startsWith('http')) {
                    return `https://drive.google.com/thumbnail?id=${rawUrl}&sz=w500`;
                  }
                  return rawUrl;
                })(),
                
                // Tu regla original para el GPS
                coords: (() => {
                  const gpsText = g(p, 'COORDS', 'coords', 'coordenadas');
                  if (gpsText && gpsText.includes(',')) {
                    return gpsText.split(',').map(v => parseFloat(v));
                  }
                  const lat = g(p, 'Latitud', 'latitud');
                  const lng = g(p, 'Longitud', 'longitud');
                  if (lat && lng) return [parseFloat(lat), parseFloat(lng)];
                  return null;
                })(),
                
                // 👇 LOS DATOS NUEVOS DE LA AVANZADA 👇
                competencia: g(p, 'Competencia', 'competencia'),
                comentario: g(p, 'Comentario', 'comentario'),
                promesa: g(p, 'Promesa', 'promesa') || 'No promesado',
                lugarPromesa: g(p, 'LugarPromesa', 'lugarpromesa', 'lugar promesa', 'lugar')
              };
            })
            .filter(p => p !== null); // Eliminamos las filas vacías

          // 5. Guardamos en el Store de React
          set({ pioneros: mapped, isLoading: false });
          
        } catch (e) {
          console.error("Error en fetchPioneros:", e);
          set({ error: "No se pudieron cargar los datos de la planilla.", isLoading: false });
        }
      },

      savePionero: async (pionero, imagenBase64 = null) => {
        const prev = get().pioneros;
        const norm = { ...pionero, id: pionero.rut || pionero.id };

        // 1. Actualiza la tarjeta de inmediato en la pantalla
        const optimistic = prev.find(p => p.id === norm.id)
          ? prev.map(p => p.id === norm.id ? norm : p)
          : [norm, ...prev];

        set({ pioneros: optimistic, isSaving: true, error: null });

        try {
          // 2. Despacha el camión a Google en silencio
          const result = await apiSavePionero(pionero, imagenBase64);

          if (!result || result.success === false) {
            throw new Error("El servidor rechazó los datos.");
          }

          // ¡LÍNEAS ELIMINADAS! Ya no esperamos 3 segundos ni recargamos todo el Excel.

          set({ isSaving: false });
          return true;
        } catch (e) {
          set({ pioneros: prev, error: "Error al guardar. Se restauraron los datos locales.", isSaving: false });
          return false;
        }
      },

      deletePionero: async (id) => {
        const prev = get().pioneros;
        set(s => ({ pioneros: s.pioneros.filter(p => p.id !== id), isSaving: true, error: null }));

        try {
          // Intentamos usar el mensajero
          await deletePioneroApi(id);
          set({ isSaving: false });
          return true;
        } catch (e) {
          set({ pioneros: prev, error: "No se pudo borrar en la planilla.", isSaving: false });
          return false;
        }
      },
      // 🟢 ACTUALIZACIÓN DE PROGRESIÓN (Con Promesa y Lugar)
      updateProgression: async (id, competencia, comentario, promesa, lugarPromesa) => {
        const prev = get().pioneros;
        const pioneroToUpdate = prev.find(p => p.id === id);
        if (!pioneroToUpdate) return false;

        // 1. Actualización visual instantánea en la App
        set(s => ({
          pioneros: s.pioneros.map(p => p.id === id ? { ...p, competencia, comentario, promesa, lugarPromesa } : p),
          isSaving: true
        }));

        try {
          // 2. Empaquetamos TODOS los datos
          const dataToSend = {
            action: 'updateProgression',
            id: id,
            rut: pioneroToUpdate.rut,
            name: pioneroToUpdate.name,
            competencia: competencia,
            comentario: comentario,
            promesa: promesa,
            lugarPromesa: lugarPromesa
          };

          // Asegúrate de que esta sea tu URL real de Apps Script
          const URL_SCRIPT = "https://script.google.com/macros/s/AKfycbz7Rtgj3bb7IZtYMuF_x76aniwkjAnP4ZFHLBH91e_1gUuywJDd-RjGeM4BBkHFpIiL/exec";

          await fetch(URL_SCRIPT, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify(dataToSend)
          });

          set({ isSaving: false });
          return true;
        } catch (e) {
          console.error("Error al guardar progresión:", e);
          set({ pioneros: prev, error: "Error de conexión.", isSaving: false });
          return false;
        }
      },
      // Tu función para limpiar errores
      clearError: () => set({ error: null }),

    }), // <-- 1. Cierra el listado de funciones
    { name: 'app_pioneros_v7' } // <-- 2. Guarda en memoria el nombre de tu app
  ) // <-- 3. Cierra la persistencia
); // <-- 4. Cierra la creación del Store

export default usePionerosStore;