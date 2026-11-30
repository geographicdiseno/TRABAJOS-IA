// =============================================================
// useCamera.js — Hook de Cámara / Galería con @capacitor/camera
// Devuelve { pickPhoto, photoBase64, photoDataUrl, clearPhoto }
//
// Uso en un formulario:
//   const { pickPhoto, photoBase64, photoDataUrl, clearPhoto } = useCamera();
//   ...
//   <button onClick={pickPhoto}>Adjuntar foto</button>
//   {photoDataUrl && <img src={photoDataUrl} />}
//   ...
//   await store.savePionero(pionero, photoBase64);
// =============================================================

import { useState, useCallback } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

/**
 * Muestra un "Action Sheet" nativo (o dialog web en browser)
 * con las opciones "Tomar Foto" y "Elegir de Galería"
 * y devuelve la imagen como Base64 limpio (sin prefijo data:…).
 *
 * @returns {{
 *   pickPhoto: () => Promise<void>,
 *   photoBase64: string | null,   // Base64 puro, listo para enviar al doPost
 *   photoDataUrl: string | null,  // data:image/jpeg;base64,… listo para <img src>
 *   clearPhoto: () => void,
 *   isLoading: boolean,
 *   error: string | null,
 * }}
 */
export function useCamera(initialBase64 = null) {
  const [photoBase64, setPhotoBase64] = useState(initialBase64);
  const [photoDataUrl, setPhotoDataUrl] = useState(
    initialBase64 ? `data:image/jpeg;base64,${initialBase64}` : null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /** Pide permisos de cámara/fotos y retorna true si fueron concedidos. */
  const _requestPermissions = useCallback(async () => {
    try {
      const perms = await Camera.requestPermissions({ permissions: ['camera', 'photos'] });
      const camera = perms?.camera;
      const photos = perms?.photos;
      // En algunas plataformas el campo se llama "readMediaImages" en lugar de "photos"
      const photosGranted =
        photos === 'granted' ||
        photos === 'limited' ||
        perms?.readMediaImages === 'granted';
      const cameraGranted = camera === 'granted';
      return cameraGranted || photosGranted; // basta con uno para seguir
    } catch {
      // En web desktop, requestPermissions lanza; lo ignoramos y seguimos
      return true;
    }
  }, []);

  /**
   * Muestra el selector de fuente (Cámara / Galería) usando ActionSheet
   * nativo de Capacitor si está disponible, o un confirm() en web.
   *
   * Devuelve CameraSource.Camera | CameraSource.Photos
   */
  const _askSource = useCallback(async () => {
    // ActionSheet nativo si está disponible
    try {
      const { ActionSheet } = await import('@capacitor/action-sheet');
      const result = await ActionSheet.showActions({
        title: 'Adjuntar fotografía',
        message: 'Elige cómo quieres agregar la foto del pionero',
        options: [
          { title: '📷  Tomar Foto' },
          { title: '🖼️  Elegir de Galería' },
          { title: 'Cancelar', style: 'DESTRUCTIVE' },
        ],
      });
      if (result.index === 0) return CameraSource.Camera;
      if (result.index === 1) return CameraSource.Photos;
      return null; // Cancelar
    } catch {
      // Fallback para browser: confirm()
      const useCamera = window.confirm(
        'Toca OK para usar la Cámara o Cancelar para abrir la Galería.'
      );
      return useCamera ? CameraSource.Camera : CameraSource.Photos;
    }
  }, []);

  /**
   * Función principal: pide permisos → pregunta fuente → captura imagen
   * → setea photoBase64 y photoDataUrl en el estado.
   */
  const pickPhoto = useCallback(async () => {
    setError(null);
    setIsLoading(true);

    try {
      // 1. Permisos
      await _requestPermissions();

      // 2. Elegir fuente (Cámara vs Galería)
      const source = await _askSource();
      if (!source) {
        setIsLoading(false);
        return; // usuario canceló
      }

      // 3. Capturar/Seleccionar
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Base64, // ← devuelve base64 puro
        source,                              // CAMERA | PHOTOS
        quality: 80,                         // 0-100
        allowEditing: false,
        width: 800,                          // resize para no enviar imágenes enormes
        correctOrientation: true,
      });

      if (!photo?.base64String) {
        throw new Error('No se obtuvo imagen de la cámara.');
      }

      const base64Clean = photo.base64String; // Ya es Base64 sin prefijo
      const mimeType = photo.format === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = `data:${mimeType};base64,${base64Clean}`;

      setPhotoBase64(base64Clean);
      setPhotoDataUrl(dataUrl);
    } catch (err) {
      if (
        err?.message?.toLowerCase().includes('cancel') ||
        err?.message?.toLowerCase().includes('cancelled')
      ) {
        // El usuario cancela la cámara; no es un error real
        return;
      }
      setError(err?.message ?? 'Error al acceder a la cámara.');
      console.error('[useCamera] Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [_requestPermissions, _askSource]);

  /** Limpia la foto seleccionada del estado local. */
  const clearPhoto = useCallback(() => {
    setPhotoBase64(null);
    setPhotoDataUrl(null);
    setError(null);
  }, []);

  return { pickPhoto, photoBase64, photoDataUrl, clearPhoto, isLoading, error };
}
