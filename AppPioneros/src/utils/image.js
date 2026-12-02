/**
 * Extrae el ID de archivo de Google Drive desde una URL o un ID directo.
 * @param {string} urlOrId
 * @returns {string|null}
 */
export function extractDriveFileId(urlOrId) {
  if (!urlOrId) return null;
  const raw = String(urlOrId).trim();
  if (!raw || raw.startsWith('data:image')) return null;

  // ID directo de Google Drive (sin protocolo ni slash)
  if (!raw.startsWith('http') && !raw.startsWith('/') && !raw.startsWith('./')) {
    if (/^[a-zA-Z0-9_-]{15,}$/.test(raw)) {
      return raw;
    }
    return null;
  }

  // Patrones conocidos de Drive / Google Photos CDN
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/thumbnail\?[^#]*\bid=([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/open\?[^#]*\bid=([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/uc\?[^#]*\bid=([a-zA-Z0-9_-]{10,})/,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/,
  ];

  for (const regex of patterns) {
    const match = raw.match(regex);
    if (match && match[1]) return match[1];
  }

  return null;
}

/**
 * Convierte una URL o ID de Google Drive en miniatura estable para Safari iOS y Chrome.
 * Preserva data:image y URLs directas no-Drive.
 * @param {string|null|undefined} url
 * @param {number} [size=400]
 * @returns {string}
 */
export function getDriveThumbUrl(url, size = 400) {
  if (!url) return '';
  const raw = String(url).trim();
  if (!raw) return '';
  if (raw.startsWith('data:image/')) return raw;

  const driveId = extractDriveFileId(raw);
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${driveId}&sz=w${size}`;
  }

  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('./') || raw.startsWith('/')) {
    return raw;
  }

  return '';
}

/**
 * Comprime y redimensiona un archivo de imagen (File/Blob) a DataURL JPEG (~35-70 KB),
 * listo para iPhone/Android y envío directo a Google Apps Script.
 * @param {File|Blob} file
 * @param {number} [maxSize=640]
 * @param {number} [quality=0.78]
 * @returns {Promise<string>}
 */
export function compressImageToBase64(file, maxSize = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No se seleccionó ningún archivo de imagen.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible.'));

      img.onload = () => {
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen en este navegador.'));
          return;
        }

        // Fondo blanco suave por si la imagen original es PNG con transparencia
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/jpeg', quality);

        // Si supera ~110 KB en base64, ajustamos ligeramente la calidad para Apps Script
        if (dataUrl.length > 145000 && quality > 0.6) {
          dataUrl = canvas.toDataURL('image/jpeg', Math.max(0.58, quality - 0.16));
        }

        resolve(dataUrl);
      };

      img.src = event.target?.result;
    };

    reader.readAsDataURL(file);
  });
}
