import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, PenLine, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  exportTrimmedCanvasPng,
  hasSignatureData,
  loadImageElementFromFile,
  processSignatureImageElement,
} from '../utils/signatureProcessor';

interface Point {
  x: number;
  y: number;
}

type SignatureMode = 'draw' | 'upload';

interface SignatureFieldProps {
  value: string;
  onChange: (nextDataUrl: string) => void;
  apoderadoNombre?: string;
  apoderadoRut?: string;
  hasError?: boolean;
}

export function SignatureField({
  value,
  onChange,
  apoderadoNombre = '',
  apoderadoRut = '',
  hasError = false,
}: SignatureFieldProps) {
  const [mode, setMode] = useState<SignatureMode>('draw');
  const [strokeCount, setStrokeCount] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);

  // Upload mode states
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'none' | 'transparent' | 'removed-bg'>('none');
  const [sensitivity, setSensitivity] = useState(55);
  const [processingUpload, setProcessingUpload] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const activeStrokeRef = useRef<Point[] | null>(null);
  const uploadedImgRef = useRef<HTMLImageElement | null>(null);

  const hasValue = hasSignatureData(value);

  const drawStrokeOnCtx = (ctx: CanvasRenderingContext2D, points: Point[]) => {
    if (points.length === 0) return;
    ctx.strokeStyle = '#18181B';
    ctx.fillStyle = '#18181B';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, 1.3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  };

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    for (const stroke of strokesRef.current) {
      drawStrokeOnCtx(ctx, stroke);
    }
  }, []);

  // Keep canvas crisp when switching to draw mode or resizing viewport
  useEffect(() => {
    if (mode !== 'draw') return;
    redrawCanvas();

    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      redrawCanvas();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [mode, redrawCanvas]);

  // If external state clears the signature (e.g., "Limpiar borrador"), reset internal strokes
  useEffect(() => {
    if (!hasValue) {
      strokesRef.current = [];
      setStrokeCount(0);
      uploadedImgRef.current = null;
      setUploadStatus('none');
      setUploadError(null);
      redrawCanvas();
    }
  }, [hasValue, redrawCanvas]);

  const getPointerPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const commitCanvasToValue = () => {
    const canvas = canvasRef.current;
    if (!canvas || strokesRef.current.length === 0) {
      onChange('');
      return;
    }
    const exported = exportTrimmedCanvasPng(canvas, 14);
    onChange(exported ? exported.dataUrl : '');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    // Starting a new hand-drawn signature replaces any previously uploaded/restored image
    uploadedImgRef.current = null;
    setUploadStatus('none');
    setUploadError(null);

    const pt = getPointerPoint(e);
    const stroke: Point[] = [pt];
    activeStrokeRef.current = stroke;
    strokesRef.current = [...strokesRef.current, stroke];
    setStrokeCount(strokesRef.current.length);
    setIsDrawing(true);
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getPointerPoint(e);
    const prev = activeStrokeRef.current[activeStrokeRef.current.length - 1];
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (dist < 1.2) return;
    activeStrokeRef.current.push(pt);
    redrawCanvas();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    activeStrokeRef.current = null;
    setIsDrawing(false);
    redrawCanvas();
    commitCanvasToValue();
  };

  const handleUndoStroke = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
    commitCanvasToValue();
  };

  const handleClearSignature = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    uploadedImgRef.current = null;
    setStrokeCount(0);
    setUploadStatus('none');
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    redrawCanvas();
    onChange('');
  };

  const applyUploadProcessing = useCallback(
    (img: HTMLImageElement, nextSensitivity: number) => {
      const processed = processSignatureImageElement(img, nextSensitivity);
      if (!processed) {
        setUploadError(
          'No se detectó ningún trazo visible en la imagen. Prueba ajustando la limpieza o subiendo otra foto.'
        );
        onChange('');
        return;
      }
      setUploadError(null);
      setUploadStatus(processed.hadOpaqueBackground ? 'removed-bg' : 'transparent');
      strokesRef.current = [];
      setStrokeCount(0);
      onChange(processed.dataUrl);
    },
    [onChange]
  );

  const handleFileSelected = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Selecciona un archivo de imagen válido (PNG, JPG o WebP).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setUploadError('La imagen supera los 12 MB. Intenta con una captura o foto más liviana.');
      return;
    }

    setProcessingUpload(true);
    setUploadError(null);
    try {
      const img = await loadImageElementFromFile(file);
      uploadedImgRef.current = img;
      const defaultSens = 55;
      setSensitivity(defaultSens);
      applyUploadProcessing(img, defaultSens);
    } catch {
      setUploadError('No pudimos leer esa imagen. Intenta con un archivo PNG o JPG.');
    } finally {
      setProcessingUpload(false);
    }
  };

  const handleSensitivityChange = (nextVal: number) => {
    setSensitivity(nextVal);
    if (uploadedImgRef.current) {
      applyUploadProcessing(uploadedImgRef.current, nextVal);
    }
  };

  const showSavedOverlayInDraw = mode === 'draw' && hasValue && strokeCount === 0 && !isDrawing;

  return (
    <div id="firma-apoderado-section" className="pt-6 space-y-3">
      {/* Header & Mode Segmented Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <p className="text-sm font-semibold text-[#1C1917]">
            Firma del apoderado <span className="text-[#8E1F1A]">*</span>
          </p>
          <p className="text-xs text-[#57534E]">
            Obligatoria para exportar el PDF. Dibuja en pantalla o sube tu firma guardada.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Modo de firma del apoderado"
          className="inline-flex self-start sm:self-auto items-center gap-1 p-1 bg-[#F2EDE4] rounded-lg shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'draw'}
            onClick={() => setMode('draw')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'draw'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
            Dibujar firma
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'upload'}
            onClick={() => setMode('upload')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              mode === 'upload'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Subir imagen
          </button>
        </div>
      </div>

      {/* Signature Surface */}
      <div
        className={`rounded-xl border p-4 sm:p-5 transition-colors ${
          hasError && !hasValue
            ? 'border-[#B91C1C] bg-[#FEF2F2]/60'
            : 'border-[#D6CEC0] bg-[#FAF8F4]'
        }`}
      >
        {mode === 'draw' ? (
          <div className="space-y-3">
            <div
              ref={containerRef}
              className="relative w-full h-[180px] sm:h-[164px] rounded-lg border border-dashed border-[#C9C0B1] bg-[#FDFCFA] overflow-hidden"
            >
              {/* Baseline visual guide */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-8 right-8 bottom-8 border-b border-[#D6CEC0]"
              />

              {!hasValue && !isDrawing && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4"
                >
                  <p className="text-xs sm:text-sm text-[#A8A29E] font-medium">
                    Firme aquí con el dedo o el mouse
                  </p>
                </div>
              )}

              {showSavedOverlayInDraw && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-5">
                  <img
                    src={value}
                    alt="Firma registrada del apoderado"
                    referrerPolicy="no-referrer"
                    className="max-h-[115px] max-w-[85%] object-contain"
                  />
                </div>
              )}

              <canvas
                ref={canvasRef}
                data-testid="signature-canvas"
                aria-label="Área para dibujar la firma del apoderado"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                className="relative z-10 w-full h-full touch-none select-none cursor-crosshair block"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#57534E]">
                {hasValue ? (
                  <span className="inline-flex items-center gap-1.5 text-[#14532D] font-medium">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Firma registrada
                  </span>
                ) : (
                  'Trazo libre · compatible con dedo, lápiz óptico o mouse'
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndoStroke}
                  disabled={strokeCount === 0}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#44403C] bg-white border border-[#D6CEC0] rounded-lg hover:bg-[#F5F1E9] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Deshacer trazo
                </button>
                <button
                  type="button"
                  onClick={handleClearSignature}
                  disabled={!hasValue && strokeCount === 0}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#8E1F1A] bg-white border border-[#D6CEC0] rounded-lg hover:bg-[#FEF2F2] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Limpiar firma
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Subir imagen de firma del apoderado"
              onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
              className="sr-only"
            />

            {!hasValue ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const droppedFile = e.dataTransfer.files?.[0] ?? null;
                  handleFileSelected(droppedFile);
                }}
                className={`w-full min-h-[164px] rounded-lg border border-dashed px-5 py-6 flex flex-col items-center justify-center text-center gap-2.5 transition-colors ${
                  dragActive
                    ? 'border-[#8E1F1A] bg-[#8E1F1A]/5'
                    : 'border-[#C9C0B1] bg-[#FDFCFA]'
                }`}
              >
                <Upload className="w-6 h-6 text-[#8E1F1A]" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#1C1917]">
                    Sube tu firma en PNG sin fondo, JPG o foto en papel
                  </p>
                  <p className="text-xs text-[#57534E] max-w-md">
                    Si la imagen tiene fondo blanco o de hoja, la aplicación lo elimina
                    automáticamente para dejar solo el trazo.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={processingUpload}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {processingUpload ? 'Procesando firma...' : 'Seleccionar imagen'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Paper preview of processed transparent signature */}
                <div className="relative w-full min-h-[150px] rounded-lg border border-[#D8D0C2] bg-[#FDFCFA] px-6 py-5 flex flex-col items-center justify-center">
                  <img
                    src={value}
                    alt="Vista previa de firma procesada"
                    referrerPolicy="no-referrer"
                    className="max-h-[104px] max-w-[85%] object-contain relative z-10"
                  />
                  <div
                    aria-hidden="true"
                    className="w-60 border-b border-[#8C847A] mt-2"
                  />
                </div>

                {/* Background removal fine-tune slider (only when opaque background was removed) */}
                {uploadStatus === 'removed-bg' && uploadedImgRef.current && (
                  <div className="rounded-lg border border-[#E5DEC9] bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#1C1917]">
                        Limpieza automática de fondo
                      </p>
                      <p className="text-[11px] text-[#57534E]">
                        Ajusta si la foto original tenía sombras o el trazo quedó muy tenue.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-[11px] text-[#78716C]">Suave</span>
                      <input
                        type="range"
                        aria-label="Intensidad de limpieza de fondo"
                        min={15}
                        max={85}
                        value={sensitivity}
                        onChange={(e) => handleSensitivityChange(Number(e.target.value))}
                        className="w-32 sm:w-36 accent-[#8E1F1A] cursor-pointer"
                      />
                      <span className="text-[11px] text-[#78716C]">Intenso</span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#14532D] font-medium">
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {uploadStatus === 'removed-bg'
                      ? 'Fondo eliminado automáticamente · solo se conservó el trazo'
                      : uploadStatus === 'transparent'
                        ? 'PNG transparente detectado · márgenes ajustados'
                        : 'Firma cargada y lista para el documento'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#44403C] bg-white border border-[#D6CEC0] rounded-lg hover:bg-[#F5F1E9] transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Cambiar imagen
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSignature}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#8E1F1A] bg-white border border-[#D6CEC0] rounded-lg hover:bg-[#FEF2F2] transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Quitar firma
                    </button>
                  </div>
                </div>
              </div>
            )}

            {uploadError && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {uploadError}
              </p>
            )}
          </div>
        )}

        {/* Institutional Signature Caption */}
        <div className="pt-4 mt-4 border-t border-[#E6DFD3] flex flex-col items-center text-center">
          <p className="text-xs font-semibold tracking-wider text-[#292524]">
            FIRMA APODERADO
          </p>
          <p className="text-[11px] text-[#78716C] mt-0.5">
            Válida para la Autorización y la Ficha Médica adjunta
          </p>
          {apoderadoNombre.trim() && (
            <p className="text-xs text-[#57534E] mt-0.5 tabular-nums">
              {apoderadoNombre} {apoderadoRut ? `· ${apoderadoRut}` : ''}
            </p>
          )}
        </div>
      </div>

      {hasError && !hasValue && (
        <p role="alert" className="text-xs font-medium text-[#B91C1C]">
          Debes dibujar o subir la firma del apoderado para continuar y exportar el PDF.
        </p>
      )}
    </div>
  );
}
