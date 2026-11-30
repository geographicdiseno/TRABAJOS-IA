// =============================================================
// PhotoPicker.jsx — Componente de selector de foto con preview
//
// Props:
//   value        {string|null} Base64 inicial (edición de pionero existente)
//   onChange     {(base64: string|null) => void} callback cuando cambia la foto
//   disabled     {boolean}
// =============================================================

import React from 'react';
import { Camera, X, Loader2, AlertCircle, User } from 'lucide-react';
import { useCamera } from '../hooks/useCamera';

export function PhotoPicker({ value = null, onChange, disabled = false }) {
  const { pickPhoto, photoBase64, photoDataUrl, clearPhoto, isLoading, error } =
    useCamera(value);

  // Notificar al padre cada vez que cambia la foto
  React.useEffect(() => {
    if (onChange) onChange(photoBase64);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoBase64]);

  const handleClear = (e) => {
    e.stopPropagation();
    clearPhoto();
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {/* ── Zona de preview / botón ── */}
      <button
        type="button"
        onClick={disabled ? undefined : pickPhoto}
        disabled={disabled || isLoading}
        aria-label="Seleccionar fotografía del pionero"
        className={`
          relative w-32 h-32 rounded-2xl overflow-hidden border-2 border-dashed
          transition-all active:scale-95 focus:outline-none focus-visible:ring-2
          focus-visible:ring-[#4B0082]
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-[#4B0082]'}
          ${photoDataUrl ? 'border-[#4B0082] bg-[#4B0082]/5' : 'border-gray-300 bg-gray-50'}
        `}
      >
        {/* Preview */}
        {photoDataUrl ? (
          <img
            src={photoDataUrl}
            alt="Foto del pionero"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-gray-400">
            {isLoading ? (
              <Loader2 className="w-8 h-8 animate-spin text-[#4B0082]" />
            ) : (
              <>
                <User className="w-10 h-10" />
                <Camera className="w-5 h-5" />
              </>
            )}
          </div>
        )}

        {/* Overlay de carga sobre la imagen */}
        {isLoading && photoDataUrl && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#4B0082]" />
          </div>
        )}

        {/* Botón de limpiar (×) */}
        {photoDataUrl && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Quitar foto"
            className="
              absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white
              flex items-center justify-center shadow-md
              hover:bg-red-600 active:scale-90 transition-all
            "
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </button>

      {/* Texto de ayuda */}
      <p className="text-[11px] text-gray-400 text-center leading-tight">
        {photoDataUrl ? 'Toca para cambiar la foto' : 'Toca para adjuntar\nfoto del pionero'}
      </p>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-1 text-red-500 text-[11px]">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
