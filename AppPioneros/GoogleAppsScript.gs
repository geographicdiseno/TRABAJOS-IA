// GoogleAppsScript.gs - Backend Optimizado para Avanzada Alegre Juventud
// ==============================================================================
// Instrucciones de despliegue:
// 1. Abre tu hoja de Google Sheets.
// 2. Ve a "Extensiones" -> "Apps Script".
// 3. Borra el código existente y pega todo este archivo.
// 4. Cambia 'SHEET_ID' por el ID real de tu documento.
// 5. Clic en "Implementar" -> "Nueva implementación".
// 6. Selecciona tipo "Aplicación web", acceso "Cualquier persona", y haz clic en Implementar.
// 7. Copia la NUEVA URL proporcionada y pégala const SCRIPT_URL en App.jsx.

// ID del documento:
const SHEET_ID = '13FEaNN4LkgqL0mI1GiZZjfV_qWfClxzyPzAAJWMc1kw'; // Este es el ID sacado de la URL
const SHEET_NAME = 'BaseDatos'; // Ajusta el nombre de la pestaña si es diferente

// ==============================================================================

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const pioneros = data.pioneros || [];
    const ss = SpreadsheetApp.openById(SHEET_ID);
    
    // Si la hoja no existe, la crea
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }
    
    // Obtener datos existentes para el UPSERT
    const existingData = sheet.getDataRange().getValues();
    const headers = existingData[0] || [
      'FechaRegistro', 'ID', 'RUT', 'Nombre', 'Comunidad', 'Edad', 'FechaNacimiento', 'Etapa', 'Telefono', 'Comuna', 'Email', 'CoordenadasGPS'
    ];
    
    // Escribir headers si está vacío pidiendo 1 fila extra por lo menos
    if(existingData.length === 0 || existingData[0].length === 0 || !existingData[0][0]) {
      sheet.appendRow(headers);
    }
    
    // Crear un diccionario que mapee RUT -> Número de Fila (base 1 para .getRange)
    // El RUT asumimos que está en la columna C (índice 2)
    const rutMap = {};
    if(existingData.length > 1) {
      for(let i = 1; i < existingData.length; i++) {
        const filaReal = i + 1; // En sheets las filas empiezan en 1, 0 es fila 1, 1 es fila 2
        const unRut = existingData[i][2]; 
        if(unRut) {
          rutMap[String(unRut).trim()] = filaReal;
        }
      }
    }
    
    // Procesar cada pionero enviado desde la app
    for(let p of pioneros) {
       const row = [
          new Date().toLocaleString('es-CL', {timeZone: 'America/Santiago'}), // FechaRegistro (Update/Insert)
          p.id || '',
          p.rut || '',
          p.name || '',
          p.comunidad || '',
          p.edad || '',
          p.fechaNacimiento || '',
          p.etapa || '',
          p.telefono || '',
          p.comuna || '',
          p.email || '',
          p.coords ? JSON.stringify(p.coords) : ''
       ];
       
       const claveBuscar = String(p.rut).trim();
       
       // Upsert Logic: Actualizar o Insertar
       if(claveBuscar && rutMap[claveBuscar]) {
          // El RUT existe -> UPDATE: actualizamos su fila completa
          const rowIndex = rutMap[claveBuscar];
          // Escribimos un rango de [NúmeroFila, ColumnaInicio 1, CantidadFilas 1, CantidadColumnas]
          sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
       } else {
          // El RUT NO existe -> INSERT: agregamos nueva fila abajo
          sheet.appendRow(row);
          // Opcional: agregarlo al mapa en caliente por si mandaron doble el mismo rut en la api
          rutMap[claveBuscar] = sheet.getLastRow();
       }
    }
    
    // Retornamos JSON de Éxito a la app
    let output = JSON.stringify({
      status: 'success',
      received: pioneros.length,
      message: 'Base de datos sincronizada limpiamente sin duplicados.'
    });
    
    return ContentService.createTextOutput(output).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    // Retornamos JSON de Error para depuración
    return ContentService.createTextOutput(JSON.stringify({
      status: 'error',
      message: error.toString(),
      stack: error.stack
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Permite solicitudes preflight CORS desde tu App Capacitor
function doOptions(e) {
  let output = ContentService.createTextOutput("");
  output.setMimeType(ContentService.MimeType.JSON);
  // Requisitos básicos para evitar bloqueos del navegador si se corre como PWA
  output.setHeader("Access-Control-Allow-Origin", "*");
  output.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return output;
}