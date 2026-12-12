import { useEffect, useState } from 'react';
import { BookOpen, Check, Download, RotateCcw, Sparkles } from 'lucide-react';
import {
  createEmptyBundle,
  createSampleBundle,
  LOGO_URL,
  type AuthorizationData,
  type CampDetails,
  type DocumentBundle,
  type MedicalRecordData,
} from './types/documents';
import {
  getBundleProgress,
  syncAuthorizationToMedical,
  validateAuthorization,
  validateMedicalRecord,
  type ValidationIssue,
} from './utils/documentLogic';
import { exportCombinedPdf } from './utils/pdfExporter';
import { hasSignatureData } from './utils/signatureProcessor';
import { clearDraftBundle, loadDraftBundle, saveDraftBundle } from './utils/storage';
import { AuthorizationForm } from './components/AuthorizationForm';
import { MedicalRecordForm } from './components/MedicalRecordForm';
import { BookPreview } from './components/BookPreview';
import {
  AuthorizationSheet,
  MedicalSheet1,
  MedicalSheet2,
  MedicalSheet3,
  MedicalSheet4,
} from './components/DocumentSheets';

type Step = 'authorization' | 'medical' | 'preview';

function getInitialStepAndBundle(): { step: Step; bundle: DocumentBundle } {
  const params = new URLSearchParams(window.location.search);
  const demo = params.get('demo') === '1';
  const autostart = params.get('autostart');

  const bundle = demo ? createSampleBundle() : loadDraftBundle();
  if (autostart === 'preview' || autostart === '1') {
    return { step: 'preview', bundle };
  }
  if (autostart === 'medical') {
    return { step: 'medical', bundle };
  }
  return { step: 'authorization', bundle };
}

export default function App() {
  const initial = getInitialStepAndBundle();
  const [step, setStep] = useState<Step>(initial.step);
  const [bundle, setBundle] = useState<DocumentBundle>(initial.bundle);
  const [authIssues, setAuthIssues] = useState<ValidationIssue[]>([]);
  const [medicalIssues, setMedicalIssues] = useState<ValidationIssue[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);
  const [headerExporting, setHeaderExporting] = useState(false);
  const [signatureBlockedSignal, setSignatureBlockedSignal] = useState(0);

  useEffect(() => {
    saveDraftBundle(bundle);
  }, [bundle]);

  const progress = getBundleProgress(bundle);

  const handleCampChange = (nextCamp: CampDetails) => {
    setBundle((prev) => ({
      ...prev,
      camp: nextCamp,
      medical: syncAuthorizationToMedical(prev.authorization, prev.medical, nextCamp.anio),
    }));
  };

  const handleAuthorizationChange = (nextAuth: AuthorizationData) => {
    setBundle((prev) => ({
      ...prev,
      authorization: nextAuth,
      medical: syncAuthorizationToMedical(nextAuth, prev.medical, prev.camp.anio),
    }));
    if (authIssues.length > 0) {
      setAuthIssues([]);
    }
  };

  const handleMedicalChange = (nextMedical: MedicalRecordData) => {
    setBundle((prev) => ({ ...prev, medical: nextMedical }));
    if (medicalIssues.length > 0) {
      setMedicalIssues([]);
    }
  };

  const handleSaveAuthorization = () => {
    const result = validateAuthorization(bundle.authorization);
    if (!result.valid) {
      setAuthIssues(result.issues);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthIssues([]);
    setBundle((prev) => ({
      ...prev,
      medical: syncAuthorizationToMedical(prev.authorization, prev.medical, prev.camp.anio),
      authorizationSaved: true,
    }));
    setStep('medical');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveMedicalAndPreview = () => {
    const result = validateMedicalRecord(bundle.medical);
    if (!result.valid) {
      setMedicalIssues(result.issues);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setMedicalIssues([]);
    setBundle((prev) => ({ ...prev, medicalSaved: true }));
    setStep('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadSample = () => {
    const sample = createSampleBundle();
    setBundle(sample);
    setAuthIssues([]);
    setMedicalIssues([]);
    setConfirmClear(false);
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    const empty = createEmptyBundle();
    clearDraftBundle();
    setBundle(empty);
    setAuthIssues([]);
    setMedicalIssues([]);
    setConfirmClear(false);
    setStep('authorization');
  };

  const handleGoToSignature = () => {
    setStep('authorization');
    setAuthIssues((prev) =>
      prev.some((i) => i.field === 'firmaApoderado')
        ? prev
        : [
            ...prev,
            {
              field: 'firmaApoderado',
              label: 'Firma del apoderado (dibujar en pantalla o subir imagen)',
            },
          ]
    );
    window.setTimeout(() => {
      const target = document.getElementById('firma-apoderado-section');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const handleHeaderPrimaryAction = async () => {
    if (step === 'authorization') {
      handleSaveAuthorization();
    } else if (step === 'medical') {
      handleSaveMedicalAndPreview();
    } else {
      if (!hasSignatureData(bundle.authorization.firmaApoderadoDataUrl)) {
        setSignatureBlockedSignal((n) => n + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setHeaderExporting(true);
      try {
        await exportCombinedPdf(bundle);
      } finally {
        setHeaderExporting(false);
      }
    }
  };

  const navigateStep = (nextStep: Step) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EE] text-[#1C1917]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 bg-[#F7F4EE]/95 backdrop-blur-xs border-b border-[#E3DCD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand mark (single line) */}
          <button
            type="button"
            onClick={() => navigateStep('authorization')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F1A] rounded-md"
          >
            <img
              src={LOGO_URL}
              alt="Logo Santa Isabel de Hungría"
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain shrink-0"
            />
            <span className="font-editorial text-base sm:text-lg font-semibold text-[#1C1917] tracking-tight whitespace-nowrap">
              Santa Isabel de Hungría
            </span>
          </button>

          {/* Zone 2: Clean single-line step links */}
          <nav
            aria-label="Pasos del documento"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => navigateStep('authorization')}
              aria-current={step === 'authorization' ? 'step' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                step === 'authorization'
                  ? 'border-[#8E1F1A] text-[#8E1F1A] font-semibold'
                  : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              1. Autorización
            </button>
            <button
              type="button"
              onClick={() => navigateStep('medical')}
              aria-current={step === 'medical' ? 'step' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                step === 'medical'
                  ? 'border-[#8E1F1A] text-[#8E1F1A] font-semibold'
                  : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              2. Ficha Médica
            </button>
            <button
              type="button"
              onClick={() => navigateStep('preview')}
              aria-current={step === 'preview' ? 'step' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                step === 'preview'
                  ? 'border-[#8E1F1A] text-[#8E1F1A] font-semibold'
                  : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              3. Vista Previa
            </button>
          </nav>

          {/* Zone 3: Single contextual primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleHeaderPrimaryAction}
              disabled={headerExporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {step === 'preview' ? (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {headerExporting ? 'Exportando...' : 'Descargar PDF'}
                </>
              ) : step === 'medical' ? (
                <>
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Vista Previa
                </>
              ) : (
                'Guardar y seguir'
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Step Switcher (non-sticky so mobile sticky cap stays tiny) */}
      <div className="no-print md:hidden bg-[#F1ECE2] border-b border-[#E3DCD0] px-4 py-2">
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'authorization', label: '1. Autorización' },
              { id: 'medical', label: '2. Ficha Médica' },
              { id: 'preview', label: '3. Vista Previa' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateStep(item.id)}
              className={`py-2 px-2 rounded-md text-xs font-medium text-center transition-colors truncate ${
                step === item.id
                  ? 'bg-white text-[#8E1F1A] font-semibold shadow-xs'
                  : 'text-[#57534E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="no-print flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Operational Utility Strip (clean unboxed metadata + real helper controls) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E5DEC9] text-xs text-[#57534E]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>Grupo Guías y Scouts Santa Isabel de Hungría</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {progress.authReady ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  <span className="text-[#14532D] font-medium">Autorización completa</span>
                </>
              ) : (
                <span>Autorización pendiente</span>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {progress.medicalReady ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  <span className="text-[#14532D] font-medium">Ficha médica completa</span>
                </>
              ) : (
                <span>Ficha médica pendiente</span>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {progress.campConfirmed
                ? 'Lugar confirmado'
                : 'Lugar referencial (por confirmar)'}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1 font-medium text-[#8E1F1A] hover:underline whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Cargar ejemplo
            </button>
            <span aria-hidden="true" className="text-[#D5CCBC]">·</span>
            {confirmClear ? (
              <span className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="font-semibold text-[#B91C1C] hover:underline whitespace-nowrap"
                >
                  Confirmar limpieza
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-[#57534E] hover:underline whitespace-nowrap"
                >
                  Cancelar
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#1C1917] hover:underline whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Limpiar borrador
              </button>
            )}
          </div>
        </div>

        {/* Active Step View */}
        {step === 'authorization' && (
          <AuthorizationForm
            camp={bundle.camp}
            data={bundle.authorization}
            issues={authIssues}
            onChangeCamp={handleCampChange}
            onChangeData={handleAuthorizationChange}
            onSaveAndContinue={handleSaveAuthorization}
          />
        )}

        {step === 'medical' && (
          <MedicalRecordForm
            authorization={bundle.authorization}
            data={bundle.medical}
            issues={medicalIssues}
            onChangeData={handleMedicalChange}
            onBackToAuthorization={() => navigateStep('authorization')}
            onSaveAndPreview={handleSaveMedicalAndPreview}
          />
        )}

        {step === 'preview' && (
          <BookPreview
            bundle={bundle}
            onChangeCamp={handleCampChange}
            onEditAuthorization={() => navigateStep('authorization')}
            onEditMedical={() => navigateStep('medical')}
            onGoToSignature={handleGoToSignature}
            signatureBlockedSignal={signatureBlockedSignal}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="no-print border-t border-[#E3DCD0] bg-[#F2EDE4] py-5 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#57534E]">
          <span>
            Grupo Guías y Scouts Santa Isabel de Hungría · Distrito Pila del Ganso · Zona Santiago Oeste
          </span>
          <span>Los datos ingresados se guardan únicamente en este navegador.</span>
        </div>
      </footer>

      {/* Print-only Full 5-Page Stack (when user clicks Imprimir) */}
      <div className="hidden print:block bg-white">
        <AuthorizationSheet bundle={bundle} />
        <MedicalSheet1 bundle={bundle} />
        <MedicalSheet2 bundle={bundle} />
        <MedicalSheet3 bundle={bundle} />
        <MedicalSheet4 bundle={bundle} />
      </div>
    </div>
  );
}
