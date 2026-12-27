/**
 * Google Apps Script — Backend de guardado verificado en Google Drive
 * -------------------------------------------------------------------
 * Cómo actualizarlo en https://script.google.com:
 * 1. Pega este código en Code.gs (reemplaza FOLDER_ID por el ID de tu carpeta de Drive
 *    si quieres guardarlo en una carpeta específica; déjalo vacío "" para Mi Unidad).
 * 2. Haz clic en Implementar > Administrar implementaciones > Editar > Nueva versión.
 * 3. Asegúrate de mantener:
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona
 */

const FOLDER_ID = ""; // Opcional: pega aquí el ID de la carpeta destino de Drive

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: "No se recibieron datos en la solicitud." });
    }

    const payload = JSON.parse(e.postData.contents);
    if (!payload.pdf) {
      return jsonResponse({ ok: false, error: "Falta el contenido PDF en Base64." });
    }

    const rawName = String(payload.name || "Hoja_de_Ruta")
      .replace(/[\\/:*?"<>|]+/g, "")
      .trim();
    const fileName = (rawName || "Hoja_de_Ruta") + ".pdf";

    const bytes = Utilities.base64Decode(payload.pdf);
    const blob = Utilities.newBlob(bytes, "application/pdf", fileName);

    const file = FOLDER_ID
      ? DriveApp.getFolderById(FOLDER_ID).createFile(blob)
      : DriveApp.createFile(blob);

    return jsonResponse({
      ok: true,
      id: file.getId(),
      name: file.getName(),
      url: file.getUrl()
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : "Error interno al guardar en Drive."
    });
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
