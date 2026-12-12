import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileText,
  PenLine,
  Printer,
} from 'lucide-react';
import type { CampDetails, DocumentBundle } from '../types/documents';
import { formatCampDate } from '../utils/dateCalendar';
import { exportCombinedPdf } from '../utils/pdfExporter';
import { hasSignatureData } from '../utils/signatureProcessor';
import { CampDetailsEditor } from './CampDetailsEditor';
import {
  AuthorizationSheet,
  MedicalSheet1,
  MedicalSheet2,
  MedicalSheet3,
  MedicalSheet4,
} from './DocumentSheets';

interface BookPreviewProps {
  bundle: DocumentBundle;
  onChangeCamp: (next: CampDetails) => void;
  onEditAuthorization: () => void;
  onEditMedical: () => void;
  onGoToSignature: () => void;
  signatureBlockedSignal?: number;
}

const PAGES = [
  { id: 0, short: '1. Autorización', title: 'Autorización de Campamento' },
  { id: 1, short: '2. Ficha · Hoja 1', title: 'Ficha Médica — Datos Personales y Médicos' },
  { id: 2, short: '3. Ficha · Hoja 2', title: 'Ficha Médica — Hospitalizaciones y Enfermedades' },
  { id: 3, short: '4. Ficha · Hoja 3', title: 'Ficha Médica — Contagios, Vacunas y Dental' },
  { id: 4, short: '5. Ficha · Hoja 4', title: 'Ficha Médica — Emergencia y Declaración' },
] as const;

const SPREADS: [number, number | null][] = [
  [0, 1],
  [2, 3],
  [4, null],
];

export function BookPreview({
  bundle,
  onChangeCamp,
  onEditAuthorization,
  onEditMedical,
  onGoToSignature,
  signatureBlockedSignal = 0,
}: BookPreviewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [viewMode, setViewMode] = useState<'single' | 'spread'>('single');
  const [editingCamp, setEditingCamp] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [signatureError, setSignatureError] = useState(false);

  const hasSignature = hasSignatureData(bundle.authorization.firmaApoderadoDataUrl);

  useEffect(() => {
    if (signatureBlockedSignal > 0 && !hasSignature) {
      setSignatureError(true);
      setExportMessage(null);
    }
  }, [signatureBlockedSignal, hasSignature]);

  useEffect(() => {
    if (hasSignature && signatureError) {
      setSignatureError(false);
    }
  }, [hasSignature, signatureError]);

  const totalSteps = viewMode === 'single' ? PAGES.length : SPREADS.length;
  const activeStep =
    viewMode === 'single'
      ? pageIndex
      : Math.min(SPREADS.length - 1, Math.floor(pageIndex / 2));

  const goToSinglePage = (target: number) => {
    const clamped = Math.max(0, Math.min(PAGES.length - 1, target));
    if (clamped === pageIndex) return;
    setDirection(clamped > pageIndex ? 1 : -1);
    setPageIndex(clamped);
  };

  const goPrev = () => {
    if (viewMode === 'single') {
      if (pageIndex > 0) goToSinglePage(pageIndex - 1);
    } else if (activeStep > 0) {
      setDirection(-1);
      setPageIndex((activeStep - 1) * 2);
    }
  };

  const goNext = () => {
    if (viewMode === 'single') {
      if (pageIndex < PAGES.length - 1) goToSinglePage(pageIndex + 1);
    } else if (activeStep < SPREADS.length - 1) {
      setDirection(1);
      setPageIndex((activeStep + 1) * 2);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleExportPdf = async () => {
    if (!hasSignature) {
      setSignatureError(true);
      setExportMessage(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSignatureError(false);
    setExporting(true);
    setExportMessage(null);
    try {
      const filename = await exportCombinedPdf(bundle);
      setExportMessage(`PDF generado correctamente: ${filename}`);
    } catch {
      setExportMessage('No se pudo generar el PDF. Intenta nuevamente o usa la opción Imprimir.');
    } finally {
      setExporting(false);
    }
  };

  const renderPage = (idx: number) => {
    switch (idx) {
      case 0:
        return <AuthorizationSheet bundle={bundle} />;
      case 1:
        return <MedicalSheet1 bundle={bundle} />;
      case 2:
        return <MedicalSheet2 bundle={bundle} />;
      case 3:
        return <MedicalSheet3 bundle={bundle} />;
      case 4:
      default:
        return <MedicalSheet4 bundle={bundle} />;
    }
  };

  const pageVariants = prefersReducedMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1 },
        exit: { opacity: 0 },
      }
    : {
        enter: (dir: number) => ({
          rotateY: dir > 0 ? 18 : -78,
          opacity: dir > 0 ? 0.85 : 1,
          scale: 0.985,
          zIndex: dir > 0 ? 10 : 25,
          transformOrigin: '0% 50%',
        }),
        center: {
          rotateY: 0,
          opacity: 1,
          scale: 1,
          zIndex: 20,
          transformOrigin: '0% 50%',
        },
        exit: (dir: number) => ({
          rotateY: dir > 0 ? -82 : 16,
          opacity: dir > 0 ? 0.12 : 0.75,
          scale: 0.985,
          zIndex: dir > 0 ? 30 : 10,
          transformOrigin: '0% 50%',
        }),
      };

  const currentSpread = SPREADS[activeStep];

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#78716C] tracking-wide">
            Paso 3 de 3 · Vista previa tipo libro y exportación
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            Revisa tus documentos y descarga el PDF
          </h1>
          <p className="text-sm text-[#57534E] mt-1.5 max-w-2xl">
            Recorre las 5 páginas con los botones o las flechas del teclado antes de exportar la
            Autorización y la Ficha Médica en un solo archivo PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#292524] bg-white border border-[#D8CFC0] rounded-lg hover:bg-[#FAF7F2] transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {exporting ? 'Generando PDF...' : 'Descargar PDF completo'}
          </button>
        </div>
      </div>

      {/* Mandatory Signature Required Banner */}
      {!hasSignature && (
        <div
          role={signatureError ? 'alert' : 'status'}
          className={`rounded-lg border px-4 py-3.5 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            signatureError
              ? 'border-[#C2413B]/50 bg-[#FEF2F2] text-[#7F1D1D]'
              : 'border-[#DFD7C8] bg-[#FAF7F2] text-[#292524]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                signatureError ? 'text-[#991B1B]' : 'text-[#8E1F1A]'
              }`}
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                {signatureError
                  ? 'Debes firmar la Autorización antes de descargar el PDF.'
                  : 'Firma del apoderado pendiente antes de descargar el PDF.'}
              </p>
              <p className="text-xs opacity-90 mt-0.5">
                Dibuja tu firma en pantalla o sube una imagen al final del Paso 1 para habilitar la
                descarga del documento completo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToSignature}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 text-xs font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
            Ir a firmar en Autorización
          </button>
        </div>
      )}

      {/* Export Feedback */}
      {exportMessage && (
        <div
          role="status"
          className="rounded-lg border border-[#14532D]/25 bg-[#F0FDF4] px-4 py-3 text-sm text-[#14532D] flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Camp Details Confirmation Strip */}
      <div className="rounded-lg border border-[#DFD7C8] bg-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-sm text-[#292524]">
          {bundle.camp.confirmado ? (
            <span className="inline-flex items-center gap-2 font-medium text-[#14532D]">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              Datos del campamento confirmados: {bundle.camp.lugarCampamento} ·{' '}
              {formatCampDate(bundle.camp.fechaInicio)} al {formatCampDate(bundle.camp.fechaTermino)}
            </span>
          ) : (
            <span>
              <strong className="font-semibold text-[#1C1917]">Datos del campamento referenciales:</strong>{' '}
              {bundle.camp.lugarCampamento} ({formatCampDate(bundle.camp.fechaInicio)} –{' '}
              {formatCampDate(bundle.camp.fechaTermino)}). Puedes editarlos o confirmarlos antes de
              exportar.
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0 text-xs">
          {!bundle.camp.confirmado && (
            <button
              type="button"
              onClick={() => onChangeCamp({ ...bundle.camp, confirmado: true })}
              className="font-semibold text-[#14532D] hover:underline whitespace-nowrap"
            >
              Confirmar ahora
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditingCamp((prev) => !prev)}
            className="inline-flex items-center gap-1.5 font-semibold text-[#8E1F1A] hover:underline whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            {editingCamp ? 'Cerrar editor' : 'Editar datos'}
          </button>
        </div>
      </div>

      {editingCamp && (
        <CampDetailsEditor
          camp={bundle.camp}
          onChange={onChangeCamp}
          onClose={() => setEditingCamp(false)}
        />
      )}

      {/* Book Controls Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#DFD7C8] rounded-xl px-4 py-3">
        {/* Page / Chapter tabs */}
        <div className="flex flex-wrap items-center gap-1.5" role="navigation" aria-label="Páginas del documento">
          {PAGES.map((p) => {
            const isCurrent =
              viewMode === 'single'
                ? pageIndex === p.id
                : currentSpread[0] === p.id || currentSpread[1] === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => goToSinglePage(p.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'bg-[#8E1F1A] text-white'
                    : 'text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6]'
                }`}
              >
                {p.short}
              </button>
            );
          })}
        </div>

        {/* View mode toggle (desktop) + Quick Edit links */}
        <div className="flex items-center gap-3 self-end md:self-auto shrink-0">
          <div className="hidden xl:inline-flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'single'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Hoja individual
            </button>
            <button
              type="button"
              onClick={() => setViewMode('spread')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'spread'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Libro abierto
            </button>
          </div>

          <button
            type="button"
            onClick={pageIndex === 0 ? onEditAuthorization : onEditMedical}
            className="text-xs font-medium text-[#57534E] hover:text-[#8E1F1A] hover:underline whitespace-nowrap"
          >
            Editar {pageIndex === 0 ? 'Autorización' : 'Ficha Médica'}
          </button>
        </div>
      </div>

      {/* Interactive Book Stage */}
      <div className="rounded-2xl bg-[#E7E0D3] border border-[#D5CCBC] px-3 sm:px-6 lg:px-8 py-6 sm:py-8 overflow-x-hidden">
        {/* Top Book Status & Prominent Prev / Next Buttons */}
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={goPrev}
            disabled={activeStep === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-white text-[#1C1917] border border-[#D4CBB9] shadow-xs hover:bg-[#FAF7F2] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Página anterior
          </button>

          <div className="text-center">
            <p
              data-testid="book-page-indicator"
              className="text-sm font-semibold text-[#1C1917] tabular-nums"
            >
              {viewMode === 'single'
                ? `Página ${pageIndex + 1} de ${PAGES.length}`
                : currentSpread[1] !== null
                  ? `Páginas ${currentSpread[0] + 1}–${currentSpread[1] + 1} de ${PAGES.length}`
                  : `Página ${currentSpread[0] + 1} de ${PAGES.length}`}
            </p>
            <p className="text-xs text-[#57534E]">
              {viewMode === 'single'
                ? PAGES[pageIndex].title
                : currentSpread[1] !== null
                  ? `${PAGES[currentSpread[0]].short}  ·  ${PAGES[currentSpread[1]].short}`
                  : PAGES[currentSpread[0]].title}
            </p>
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={activeStep >= totalSteps - 1}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#8E1F1A] text-white shadow-xs hover:bg-[#711713] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            Página siguiente
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 3D Animated Book Container */}
        <div className="book-stage relative flex justify-center items-start">
          <div
            className={`relative w-full ${
              viewMode === 'spread' ? 'max-w-[1280px]' : 'max-w-[780px]'
            }`}
          >
            {/* Subtle paper stack thickness under the book */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-y-3 -right-2 left-3 rounded-r-md bg-[#FAF8F4] border border-[#CFC6B6] shadow-md pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-y-1.5 -right-1 left-1.5 rounded-r-md bg-[#FDFCF9] border border-[#D8D0C2] pointer-events-none"
            />

            <div className="relative">
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.div
                  key={`${viewMode}-${activeStep}`}
                  custom={direction}
                  variants={pageVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: prefersReducedMotion ? 0.14 : 0.48,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="book-leaf relative w-full rounded-md shadow-[0_18px_40px_rgba(28,25,23,0.16)] overflow-hidden"
                >
                  {/* Dynamic turning page-curl shadow */}
                  {!prefersReducedMotion && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ opacity: 0.28 }}
                      animate={{ opacity: 0 }}
                      exit={{ opacity: 0.32 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-black/25 via-black/5 to-transparent"
                    />
                  )}

                  {viewMode === 'single' ? (
                    <div className="relative">
                      {/* Left spine crease shading */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-7 z-10 bg-gradient-to-r from-black/[0.08] via-black/[0.02] to-transparent"
                      />
                      {renderPage(pageIndex)}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 bg-[#F5F1E8] relative">
                      {/* Center book spine shadow */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 z-20 bg-gradient-to-r from-transparent via-black/[0.12] to-transparent"
                      />
                      <div className="overflow-hidden">{renderPage(currentSpread[0])}</div>
                      <div className="overflow-hidden">
                        {currentSpread[1] !== null ? (
                          renderPage(currentSpread[1])
                        ) : (
                          <div className="bg-[#FAF7F2] h-full min-h-[760px] flex flex-col items-center justify-center p-10 text-center border border-[#DCD5C9]">
                            <p className="font-editorial text-xl text-[#1C1917]">
                              Documento completo listo para exportar
                            </p>
                            <p className="text-sm text-[#57534E] mt-2 max-w-xs">
                              Al descargar obtendrás un único archivo PDF con la Autorización (pág. 1)
                              y las 4 hojas de la Ficha Médica (págs. 2 a 5).
                            </p>
                            <button
                              type="button"
                              onClick={handleExportPdf}
                              disabled={exporting}
                              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] rounded-lg transition-colors whitespace-nowrap"
                            >
                              <Download className="w-4 h-4" aria-hidden="true" />
                              Descargar PDF completo
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom quick page navigation */}
        <div className="max-w-5xl mx-auto mt-5 flex items-center justify-center gap-2">
          {PAGES.map((p) => {
            const active =
              viewMode === 'single'
                ? pageIndex === p.id
                : currentSpread[0] === p.id || currentSpread[1] === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-label={`Ir a ${p.title}`}
                onClick={() => goToSinglePage(p.id)}
                className={`h-2.5 rounded-full transition-all ${
                  active ? 'w-8 bg-[#8E1F1A]' : 'w-2.5 bg-[#BFB6A6] hover:bg-[#8E1F1A]/60'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
