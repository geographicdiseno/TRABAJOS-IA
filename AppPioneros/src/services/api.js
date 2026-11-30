// 1. PEGA AQUÍ LA MISMA URL QUE TIENES EN APP.JSX
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz7Rtgj3bb7IZtYMuF_x76aniwkjAnP4ZFHLBH91e_1gUuywJDd-RjGeM4BBkHFpIiL/exec";


export const getPioneros = async () => {
  try {
    const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=getPioneros&t=${new Date().getTime()}`);
    const data = await response.json();

    // 🕵️ EL DETECTIVE: Vamos a ver qué nos manda Google en secreto
    console.log("🕵️ DATOS FRESCOS DESDE GOOGLE:", data);

    return data;
  } catch (error) {
    console.error("Error obteniendo pioneros:", error);
    return [];
  }
};

export const savePionero = async (pionero) => {
  try {
    const datosParaGoogle = {
      action: 'saveData',
      nombre: pionero.name || '',
      rut: pionero.rut || '',
      fechaNacimiento: pionero.fechaNacimiento || '',
      etapa: pionero.etapa || 'SENDERO',
      comunidad: pionero.comunidad || '',
      direccion: pionero.comuna || '',
      correo: pionero.email || '',
      telefono: pionero.telefono || '',
      foto: pionero.photoUrl || '',
      coords: pionero.coords || null
    };

    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify(datosParaGoogle)
    });

    const result = await response.json();
    return { success: result.status === 'success' };
  } catch (error) {
    console.error("Error guardando datos:", error);
    return { success: false };
  }
};

export const saveCiclo = async (datosCiclo) => {
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'saveCiclo', ...datosCiclo })
    });
    const result = await response.json();
    return { success: result.status === 'success' };
  } catch (error) {
    console.error("Error guardando ciclo:", error);
    return { success: false };
  }
};

export const saveProgresion = async (datosProgresion) => {
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'saveProgresion',
        nombre: datosProgresion.nombre || datosProgresion.name || "Sin nombre",
        competencia: datosProgresion.competencia || "N/A",
        comentario: datosProgresion.comentario || ""
      })
    });
    const result = await response.json();
    return { success: result.status === 'success' };
  } catch (error) {
    console.error("Error guardando progresión:", error);
    return { success: false };
  }
};

// Agrega esta función al final de tu archivo api.js
export const deletePioneroApi = async (rut) => {
  const rutLimpio = typeof rut === 'object' ? rut.rut : rut;

  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({ action: 'deleteData', rut: rutLimpio })
    });

    return await response.json();
  } catch (error) {
    console.error("Error al borrar:", error);
    return { status: 'error' };
  }
};