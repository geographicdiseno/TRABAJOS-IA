// Calcula edad exacta desde "DD/MM/YYYY" o "YYYY-MM-DD" (nativo HTML date)
export const calcularEdad = (fechaStr) => {
  if (!fechaStr) return 0;
  let fechaNac;
  if (fechaStr.includes('-') && fechaStr.indexOf('-') === 4) {
    // Formato YYYY-MM-DD (input type="date")
    const [y, m, d] = fechaStr.split('-').map(Number);
    fechaNac = new Date(y, m - 1, d);
  } else if (fechaStr.includes('/')) {
    // Formato DD/MM/YYYY (legacy Sheets)
    const [d, m, y] = fechaStr.split('/').map(Number);
    fechaNac = new Date(y, m - 1, d);
  } else {
    return 0;
  }
  const hoy = new Date();
  let edad = hoy.getFullYear() - fechaNac.getFullYear();
  const m = hoy.getMonth() - fechaNac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fechaNac.getDate())) edad--;
  return isNaN(edad) ? 0 : Math.max(0, edad);
};

// Formatea input de fecha a DD/MM/YYYY automáticamente
export const formatFechaString = (value) => {
  const dt = value.replace(/\D/g, '');
  let f = dt;
  if (dt.length > 2 && dt.length <= 4) f = `${dt.slice(0,2)}/${dt.slice(2)}`;
  else if (dt.length > 4) f = `${dt.slice(0,2)}/${dt.slice(2,4)}/${dt.slice(4,8)}`;
  return f;
};

// Abre WhatsApp — usa window.open con _system para que Capacitor lo intercepte
// El número se limpia: se eliminan todos los caracteres no numéricos (incluido '+')
export const openWhatsApp = (telefono) => {
  if (!telefono) return;
  const num = String(telefono).replace(/\D/g, ''); // Quita '+', espacios, guiones, etc.
  window.open(`https://wa.me/${num}`, '_system');
};

// Abre Google Maps con coordenadas [lat, lng] o dirección string
// window.open con '_system' permite que Capacitor lo abra en la app nativa de mapas
export const openMaps = (coordsOrAddress) => {
  if (!coordsOrAddress) return;
  if (Array.isArray(coordsOrAddress)) {
    window.open(`https://maps.google.com/?q=${coordsOrAddress[0]},${coordsOrAddress[1]}`, '_system');
  } else {
    window.open(`https://maps.google.com/?q=${encodeURIComponent(coordsOrAddress)}`, '_system');
  }
};

