import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const CICLO_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz7Rtgj3bb7IZtYMuF_x76aniwkjAnP4ZFHLBH91e_1gUuywJDd-RjGeM4BBkHFpIiL/exec';

const INITIAL_CICLO = {
  faseActual: 1,
  enfasis: 'Énfasis',
  porcentajeTotal: 0, // 👈 EL STORE AHORA GUARDA EL NÚMERO FINAL
  actividades: [],
  proyectos: [],
  servicios: [],
};

export const STATUS_WEIGHT = { pendiente: 0, en_curso: 50, completado: 100 };

// 🚨 EL CEREBRO MATEMÁTICO AHORA VIVE AQUÍ (Lejos de React)
const calcularPorcentaje = (ciclo) => {
  const tareas = [...(ciclo.actividades || []), ...(ciclo.proyectos || []), ...(ciclo.servicios || [])];
  if (tareas.length === 0) return 0;

  let suma = 0;
  tareas.forEach((t) => {
    const est = String(t.estado || '').toLowerCase().trim();
    if (est === 'completado') suma += 100;
    else if (est === 'en_curso') suma += 50;
  });
  return Math.round(suma / tareas.length);
};

// Enviamos a la nube sin bloquear la pantalla
async function syncToSheets(payload) {
  try {
    fetch(CICLO_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
  } catch (e) {
    console.warn('[useCicloStore] Error:', e.message);
  }
}

const useCicloStore = create(
  persist(
    (set, get) => ({
      ciclo: INITIAL_CICLO,

      setCicloFase: async (faseActual) => {
        set((s) => ({ ciclo: { ...s.ciclo, faseActual } }));
        syncToSheets({ action: 'setCicloFase', faseActual });
      },

      setEnfasis: async (enfasis) => {
        set((s) => ({ ciclo: { ...s.ciclo, enfasis } }));
        syncToSheets({ action: 'setEnfasis', enfasis });
      },

      addItem: async (seccion, data) => {
        const estadoLimpio = data.estado ? String(data.estado).toLowerCase().trim() : 'pendiente';
        const item = { ...data, estado: estadoLimpio, id: Date.now() };

        set((s) => {
          const nuevoCiclo = { ...s.ciclo, [seccion]: [item, ...(s.ciclo[seccion] || [])] };
          nuevoCiclo.porcentajeTotal = calcularPorcentaje(nuevoCiclo); // Recalcula
          return { ciclo: nuevoCiclo };
        });
        syncToSheets({ action: 'saveCicloItem', seccion, item });
        return item;
      },

      updateItem: async (seccion, id, data) => {
        let itemActualizado = null;
        const dataSanitizada = { ...data };
        if (dataSanitizada.estado) {
          dataSanitizada.estado = String(dataSanitizada.estado).toLowerCase().trim();
        }

        set((s) => {
          const nuevaLista = (s.ciclo[seccion] || []).map((i) => {
            if (String(i.id) === String(id)) {
              itemActualizado = { ...i, ...dataSanitizada };
              return itemActualizado;
            }
            return i;
          });

          const nuevoCiclo = { ...s.ciclo, [seccion]: nuevaLista };
          nuevoCiclo.porcentajeTotal = calcularPorcentaje(nuevoCiclo); // 👈 RECALCULA AL MILISEGUNDO
          return { ciclo: nuevoCiclo };
        });

        if (itemActualizado) {
          syncToSheets({ action: 'saveCicloItem', seccion, item: itemActualizado });
        }
      },

      deleteItem: async (seccion, id) => {
        set((s) => {
          const nuevoCiclo = {
            ...s.ciclo,
            [seccion]: (s.ciclo[seccion] || []).filter((i) => String(i.id) !== String(id))
          };
          nuevoCiclo.porcentajeTotal = calcularPorcentaje(nuevoCiclo); // Recalcula
          return { ciclo: nuevoCiclo };
        });
        syncToSheets({ action: 'deleteCicloItem', seccion, id });
      },

      fetchCiclo: async () => {
        try {
          const response = await fetch(CICLO_SCRIPT_URL + "?type=ciclo");
          const data = await response.json();

          const actividades = data.items.filter(i => i.seccion === 'actividades' || i.seccion === 'actividad');
          const proyectos = data.items.filter(i => i.seccion === 'proyectos' || i.seccion === 'proyecto');
          const servicios = data.items.filter(i => i.seccion === 'servicios' || i.seccion === 'servicio');

          const cicloArmado = {
            faseActual: Number(data.config.faseActual) || 1,
            enfasis: data.config.enfasis || 'Sin énfasis',
            actividades,
            proyectos,
            servicios
          };

          cicloArmado.porcentajeTotal = calcularPorcentaje(cicloArmado);

          set({ ciclo: cicloArmado });
        } catch (error) {
          console.error("Error descargando el ciclo:", error);
        }
      },
    }),
    { name: 'app_ciclo_v8' } // 🚨 CLAVE: Cambiamos a v8 para destruir la vieja memoria corrupta del navegador
  )
);

export default useCicloStore;