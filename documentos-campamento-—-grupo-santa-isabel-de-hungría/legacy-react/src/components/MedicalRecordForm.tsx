import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import {
  DISEASE_ROWS,
  LOGO_URL,
  UNIDADES_SUGERIDAS,
  type AuthorizationData,
  type DiseaseKey,
  type MedicalRecordData,
  type PrevisionType,
  type YesNo,
} from '../types/documents';
import {
  calculateAgeFromBirthDate,
  type ValidationIssue,
} from '../utils/documentLogic';
import { CalendarDatePicker } from './CalendarDatePicker';

interface MedicalRecordFormProps {
  authorization: AuthorizationData;
  data: MedicalRecordData;
  issues: ValidationIssue[];
  onChangeData: (next: MedicalRecordData) => void;
  onBackToAuthorization: () => void;
  onSaveAndPreview: () => void;
}

const SHEET_TABS = [
  { id: 1, title: 'Hoja 1', subtitle: 'Personales y Médicos' },
  { id: 2, title: 'Hoja 2', subtitle: 'Hospitalizaciones y Enfermedades' },
  { id: 3, title: 'Hoja 3', subtitle: 'Contagios, Vacunas y Dental' },
  { id: 4, title: 'Hoja 4', subtitle: 'Declaración Final' },
] as const;

function YesNoGroup({
  label,
  value,
  onChange,
}: {
  label: string;
  value: YesNo;
  onChange: (next: YesNo) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex items-center gap-1 p-1 bg-[#F2EDE4] rounded-md">
      {(['Si', 'No'] as const).map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(active ? '' : option)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              active
                ? 'bg-[#8E1F1A] text-white shadow-xs'
                : 'text-[#44403C] hover:text-[#1C1917] hover:bg-white/70'
            }`}
          >
            {option === 'Si' ? 'Sí' : 'No'}
          </button>
        );
      })}
    </div>
  );
}

export function MedicalRecordForm({
  authorization,
  data,
  issues,
  onChangeData,
  onBackToAuthorization,
  onSaveAndPreview,
}: MedicalRecordFormProps) {
  const [activeSheet, setActiveSheet] = useState<1 | 2 | 3 | 4>(1);

  const hasIssue = (field: string) => issues.some((item) => item.field === field);

  const update = <K extends keyof MedicalRecordData>(
    key: K,
    value: MedicalRecordData[K]
  ) => {
    onChangeData({ ...data, [key]: value });
  };

  const toggleDisease = (key: DiseaseKey) => {
    onChangeData({
      ...data,
      enfermedades: {
        ...data.enfermedades,
        [key]: !data.enfermedades[key],
      },
    });
  };

  const handleBirthDateChange = (iso: string) => {
    const computedAge = calculateAgeFromBirthDate(iso);
    onChangeData({
      ...data,
      fechaNacimiento: iso,
      edad: computedAge || data.edad,
    });
  };

  const inputClass = (field?: string) =>
    `w-full rounded-md border px-3 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20 ${
      field && hasIssue(field)
        ? 'border-[#B91C1C] bg-[#FEF2F2]'
        : 'border-[#D6CEC0] bg-white focus:border-[#8E1F1A]'
    }`;

  return (
    <div className="space-y-6">
      {/* Step Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#78716C] tracking-wide">
            Paso 2 de 3 · Ficha médica oficial (4 hojas)
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            Completa los antecedentes médicos
          </h1>
          <p className="text-sm text-[#57534E] mt-1.5 max-w-2xl">
            Los datos ya ingresados en la autorización (beneficiario, apoderado, contactos de
            emergencia y fecha) se incorporan automáticamente en el documento final.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToAuthorization}
          className="inline-flex items-center gap-1.5 self-start md:self-auto px-4 py-2 text-xs font-semibold text-[#44403C] bg-white border border-[#D8CFC0] rounded-lg hover:bg-[#FAF7F2] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Volver a Autorización
        </button>
      </div>

      {/* Validation Alert */}
      {issues.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-[#C2413B]/40 bg-[#FEF2F2] p-4 text-sm text-[#7F1D1D]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#991B1B]" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Revisa los siguientes campos obligatorios de la Ficha Médica:
              </p>
              <ul className="list-disc pl-5 mt-1.5 space-y-0.5 text-xs sm:text-sm">
                {issues.map((issue) => (
                  <li key={issue.field}>{issue.label}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 4-Sheet Segmented Navigation */}
      <div
        role="tablist"
        aria-label="Hojas de la Ficha Médica"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 bg-[#EAE4D9] rounded-xl"
      >
        {SHEET_TABS.map((tab) => {
          const isActive = activeSheet === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveSheet(tab.id)}
              className={`px-3.5 py-2.5 rounded-lg text-left transition-all ${
                isActive
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917] hover:bg-white/50'
              }`}
            >
              <div className="text-xs font-semibold text-[#8E1F1A] whitespace-nowrap">
                {tab.title}
              </div>
              <div className="text-xs sm:text-sm font-medium truncate mt-0.5">
                {tab.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Paper Form Card */}
      <div className="bg-white rounded-xl border border-[#DFD8CC] shadow-[0_8px_30px_rgba(28,25,23,0.06)]">
        {/* Ficha Médica Institutional Banner */}
        <div className="bg-[#A61414] text-white rounded-t-xl px-6 sm:px-10 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm sm:text-base font-editorial italic text-white/95">
              “Por la educación, el Deber y la Sabiduría...”
            </p>
            <p className="text-base sm:text-lg font-editorial font-semibold text-white mt-0.5">
              Grupo Santa Isabel de Hungría · Hoja {activeSheet} de 4
            </p>
          </div>
          <img
            src={LOGO_URL}
            alt="Insignia Grupo Santa Isabel de Hungría"
            referrerPolicy="no-referrer"
            className="w-14 h-14 sm:w-16 sm:h-16 object-contain shrink-0"
          />
        </div>

        {/* Sheet Body */}
        <div className="px-6 sm:px-10 py-8 space-y-8">
          {/* ==================== HOJA 1 ==================== */}
          {activeSheet === 1 && (
            <>
              {/* Datos Personales */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-[#E5DEC9] pb-2">
                  <h2 className="text-base font-semibold text-[#1C1917]">
                    Datos personales complementarios
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    {authorization.nombreBeneficiario.trim() ? (
                      <>
                        Beneficiario:{' '}
                        <span className="font-semibold text-[#1C1917]">
                          {authorization.nombreBeneficiario.trim()}
                        </span>
                        {authorization.rutBeneficiario.trim()
                          ? ` · RUT ${authorization.rutBeneficiario.trim()}`
                          : ''}
                      </>
                    ) : (
                      <span>Nombre y RUT se completan en la Autorización</span>
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Unidad *</span>
                    <input
                      type="text"
                      list="unidades-scout"
                      value={data.unidad}
                      onChange={(e) => update('unidad', e.target.value)}
                      placeholder="Ej: Manada, Compañía, Tropa, Avanzada, Clan"
                      className={inputClass('unidad')}
                    />
                    <datalist id="unidades-scout">
                      {UNIDADES_SUGERIDAS.map((u) => (
                        <option key={u} value={u} />
                      ))}
                    </datalist>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Nacionalidad</span>
                    <input
                      type="text"
                      value={data.nacionalidad}
                      onChange={(e) => update('nacionalidad', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Género</span>
                    <input
                      type="text"
                      value={data.genero}
                      onChange={(e) => update('genero', e.target.value)}
                      placeholder="Ej: Femenino / Masculino / Otro"
                      className={inputClass()}
                    />
                  </label>

                  <label className="md:col-span-2 block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Nombre social (opcional)</span>
                    <input
                      type="text"
                      value={data.nombreSocial}
                      onChange={(e) => update('nombreSocial', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] block">
                      Fecha de nacimiento
                    </span>
                    <CalendarDatePicker
                      ariaLabel="Fecha de nacimiento"
                      value={data.fechaNacimiento}
                      onChange={handleBirthDateChange}
                      placeholder="Seleccionar fecha"
                      minYear={1950}
                      maxYear={2026}
                    />
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Edad</span>
                    <input
                      type="text"
                      value={data.edad}
                      onChange={(e) => update('edad', e.target.value)}
                      placeholder="Ej: 13"
                      className={`${inputClass()} tabular-nums`}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Estatura (m)</span>
                    <input
                      type="text"
                      value={data.estatura}
                      onChange={(e) => update('estatura', e.target.value)}
                      placeholder="Ej: 1.58"
                      className={`${inputClass()} tabular-nums`}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Peso (kg)</span>
                    <input
                      type="text"
                      value={data.peso}
                      onChange={(e) => update('peso', e.target.value)}
                      placeholder="Ej: 49"
                      className={`${inputClass()} tabular-nums`}
                    />
                  </label>
                </div>
              </section>

              {/* Datos Previsionales */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Datos previsionales
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] block">Previsión *</span>
                    <div
                      role="radiogroup"
                      aria-label="Previsión de salud"
                      className={`inline-flex items-center gap-1 p-1 rounded-md ${
                        hasIssue('prevision')
                          ? 'bg-[#FEF2F2] ring-1 ring-[#B91C1C]'
                          : 'bg-[#F2EDE4]'
                      }`}
                    >
                      {(['Fonasa', 'Isapre', 'Otro'] as PrevisionType[]).map((opt) => {
                        const active = data.prevision === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => update('prevision', opt)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#8E1F1A] text-white'
                                : 'text-[#44403C] hover:text-[#1C1917] hover:bg-white/70'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">
                      Nombre (Isapre / Tramo Fonasa)
                    </span>
                    <input
                      type="text"
                      value={data.previsionNombre}
                      onChange={(e) => update('previsionNombre', e.target.value)}
                      placeholder="Ej: Tramo C / Colmena"
                      className={inputClass()}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">
                      Especifique (si marcó Otro)
                    </span>
                    <input
                      type="text"
                      value={data.previsionOtroEspecifique}
                      onChange={(e) => update('previsionOtroEspecifique', e.target.value)}
                      placeholder="Ej: Dipreca / Capredena"
                      className={inputClass()}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                    <span className="text-xs font-medium text-[#292524]">
                      ¿Tiene seguro complementario de salud o escolar? (Adjuntar documentación)
                    </span>
                    <YesNoGroup
                      label="¿Tiene seguro complementario de salud o escolar?"
                      value={data.tieneSeguroComplementario}
                      onChange={(v) => update('tieneSeguroComplementario', v)}
                    />
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">
                      Institución con convenio
                    </span>
                    <input
                      type="text"
                      value={data.institucionConvenio}
                      onChange={(e) => update('institucionConvenio', e.target.value)}
                      placeholder="Ej: Clínica Indisa / Clínica Alemana"
                      className={inputClass()}
                    />
                  </label>
                </div>
              </section>

              {/* Antecedentes Médicos */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Antecedentes médicos
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Grupo sanguíneo</span>
                    <input
                      type="text"
                      value={data.grupoSanguineo}
                      onChange={(e) => update('grupoSanguineo', e.target.value)}
                      placeholder="Ej: O, A, B, AB"
                      className={inputClass()}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Factor Rh</span>
                    <input
                      type="text"
                      value={data.factorRh}
                      onChange={(e) => update('factorRh', e.target.value)}
                      placeholder="Ej: Positivo (+) / Negativo (-)"
                      className={inputClass()}
                    />
                  </label>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[#1C1917]">¿Presenta alergias?</span>
                    <YesNoGroup
                      label="Alergias"
                      value={data.alergias}
                      onChange={(v) => update('alergias', v)}
                    />
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#57534E]">
                      Especifique si marcó SÍ (medicamentos, plantas, animales, picaduras, alimentarias, látex, yodo, anestésicos, etc.)
                    </span>
                    <textarea
                      rows={2}
                      value={data.alergiasEspecifique}
                      onChange={(e) => update('alergiasEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[#1C1917]">
                      ¿Presenta intolerancia alimentaria?
                    </span>
                    <YesNoGroup
                      label="Intolerancia alimentaria"
                      value={data.intoleranciaAlimentaria}
                      onChange={(v) => update('intoleranciaAlimentaria', v)}
                    />
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#57534E]">Especifique</span>
                    <textarea
                      rows={2}
                      value={data.intoleranciaEspecifique}
                      onChange={(e) => update('intoleranciaEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                </div>
              </section>

              {/* Antecedentes de Salud Mental */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Antecedentes de salud mental
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#44403C]">
                        ¿Ha tenido algún diagnóstico de salud mental?
                      </span>
                      <YesNoGroup
                        label="Diagnóstico de salud mental"
                        value={data.diagnosticoSaludMental}
                        onChange={(v) => update('diagnosticoSaludMental', v)}
                      />
                    </div>
                    <input
                      type="text"
                      aria-label="Especifique diagnóstico de salud mental"
                      placeholder="Especifique diagnóstico"
                      value={data.diagnosticoSaludMentalEspecifique}
                      onChange={(e) => update('diagnosticoSaludMentalEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#44403C]">¿Fue dado de alta?</span>
                      <YesNoGroup
                        label="Dado de alta salud mental"
                        value={data.altaSaludMental}
                        onChange={(v) => update('altaSaludMental', v)}
                      />
                    </div>
                    <input
                      type="text"
                      aria-label="Año de alta de salud mental"
                      placeholder="Año de alta"
                      value={data.altaSaludMentalAnio}
                      onChange={(e) => update('altaSaludMentalAnio', e.target.value)}
                      className={`${inputClass()} tabular-nums`}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#44403C]">
                        Actualmente ¿está en control por salud mental?
                      </span>
                      <YesNoGroup
                        label="Actualmente en control por salud mental"
                        value={data.controlSaludMental}
                        onChange={(v) => update('controlSaludMental', v)}
                      />
                    </div>
                    <input
                      type="text"
                      aria-label="Especifique control de salud mental"
                      placeholder="Especifique control actual"
                      value={data.controlSaludMentalEspecifique}
                      onChange={(e) => update('controlSaludMentalEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">
                      N° contacto profesional de salud mental
                    </span>
                    <input
                      type="text"
                      value={data.contactoProfesionalSaludMental}
                      onChange={(e) => update('contactoProfesionalSaludMental', e.target.value)}
                      placeholder="Nombre / Teléfono"
                      className={inputClass()}
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#44403C]">
                    Tratamientos (Medicamentos, Dosis y Horarios)
                  </span>
                  <textarea
                    rows={2}
                    value={data.tratamientosSaludMental}
                    onChange={(e) => update('tratamientosSaludMental', e.target.value)}
                    className={inputClass()}
                  />
                </label>
              </section>

              {/* Antecedentes Quirúrgicos */}
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Antecedentes quirúrgicos
                </h2>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#44403C]">
                    Causa / Fecha (Ej: Displasia de cadera, fracturas, apendicectomía, entre otras.)
                  </span>
                  <textarea
                    rows={2}
                    value={data.antecedentesQuirurgicos}
                    onChange={(e) => update('antecedentesQuirurgicos', e.target.value)}
                    className={inputClass()}
                  />
                </label>
              </section>
            </>
          )}

          {/* ==================== HOJA 2 ==================== */}
          {activeSheet === 2 && (
            <>
              {/* Historial de Hospitalizaciones */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Historial de hospitalizaciones
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                    <span className="text-sm font-medium text-[#1C1917]">
                      ¿Ha estado hospitalizado?
                    </span>
                    <YesNoGroup
                      label="¿Ha estado hospitalizado?"
                      value={data.haEstadoHospitalizado}
                      onChange={(v) => update('haEstadoHospitalizado', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                    <span className="text-sm font-medium text-[#1C1917]">
                      ¿Alguna vez ha estado en ventilación mecánica?
                    </span>
                    <YesNoGroup
                      label="¿Ha estado en ventilación mecánica?"
                      value={data.ventilacionMecanica}
                      onChange={(v) => update('ventilacionMecanica', v)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] block">
                      Fecha aproximada de hospitalizaciones
                    </span>
                    <CalendarDatePicker
                      ariaLabel="Fecha aproximada de hospitalizaciones"
                      value={data.hospitalizacionFecha}
                      onChange={(iso) => update('hospitalizacionFecha', iso)}
                      placeholder="Seleccionar fecha"
                      minYear={1980}
                      maxYear={2026}
                    />
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Causa o motivo</span>
                    <input
                      type="text"
                      value={data.hospitalizacionCausa}
                      onChange={(e) => update('hospitalizacionCausa', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                </div>
              </section>

              {/* Trastornos Adaptativos */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Trastornos adaptativos o de la conducta (Ej: trastorno del espectro autista, entre otros)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Especifique</span>
                    <textarea
                      rows={2}
                      value={data.trastornosAdaptativosEspecifique}
                      onChange={(e) => update('trastornosAdaptativosEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">
                      Tratamientos (Medicamentos, Dosis y Horarios)
                    </span>
                    <textarea
                      rows={2}
                      value={data.trastornosAdaptativosTratamientos}
                      onChange={(e) => update('trastornosAdaptativosTratamientos', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                </div>
              </section>

              {/* Antecedentes de Enfermedades */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Antecedentes de enfermedades (marque las opciones que correspondan)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {DISEASE_ROWS.flat().map((disease) => {
                    const checked = data.enfermedades[disease.key];
                    return (
                      <label
                        key={disease.key}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#8E1F1A]/8 border-[#8E1F1A] text-[#1C1917]'
                            : 'bg-white border-[#DFD8CC] text-[#44403C] hover:bg-[#FAF7F2]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDisease(disease.key)}
                          className="w-4 h-4 rounded border-[#B8AEA0] text-[#8E1F1A] focus:ring-[#8E1F1A]"
                        />
                        <span className="text-xs sm:text-sm font-medium">{disease.label}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Especifique*</span>
                    <input
                      type="text"
                      value={data.enfermedadesEspecifique}
                      onChange={(e) => update('enfermedadesEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Otra (mencionar)</span>
                    <input
                      type="text"
                      value={data.enfermedadesOtra}
                      onChange={(e) => update('enfermedadesOtra', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#44403C]">
                    Tratamientos (Medicamentos, Dosis y Horarios)
                  </span>
                  <textarea
                    rows={2}
                    value={data.enfermedadesTratamientos}
                    onChange={(e) => update('enfermedadesTratamientos', e.target.value)}
                    className={inputClass()}
                  />
                </label>
              </section>

              {/* Últimas dos semanas */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  ¿Ha cursado alguna enfermedad o alteración de salud en las últimas dos semanas?
                </h2>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                  <span className="text-xs sm:text-sm text-[#44403C]">
                    Cefaleas, dolor abdominal, diarrea, fiebre u otra condición reciente
                  </span>
                  <YesNoGroup
                    label="Enfermedad en las últimas dos semanas"
                    value={data.enfermedadUltimasDosSemanas}
                    onChange={(v) => update('enfermedadUltimasDosSemanas', v)}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="md:col-span-3 block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">Especifique</span>
                    <input
                      type="text"
                      value={data.ultimasDosSemanasEspecifique}
                      onChange={(e) => update('ultimasDosSemanasEspecifique', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] block">
                      ¿Cuándo inició con los síntomas?
                    </span>
                    <CalendarDatePicker
                      ariaLabel="Fecha de inicio de síntomas"
                      value={data.ultimasDosSemanasInicioSintomas}
                      onChange={(iso) => update('ultimasDosSemanasInicioSintomas', iso)}
                      placeholder="Seleccionar fecha"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] block">
                      Fecha de inicio del tratamiento
                    </span>
                    <CalendarDatePicker
                      ariaLabel="Fecha de inicio del tratamiento"
                      value={data.ultimasDosSemanasInicioTratamiento}
                      onChange={(iso) => update('ultimasDosSemanasInicioTratamiento', iso)}
                      placeholder="Seleccionar fecha"
                    />
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C]">
                      Tratamientos (Medicamentos, Dosis y Horarios)
                    </span>
                    <input
                      type="text"
                      value={data.ultimasDosSemanasTratamientos}
                      onChange={(e) => update('ultimasDosSemanasTratamientos', e.target.value)}
                      className={inputClass()}
                    />
                  </label>
                </div>
              </section>
            </>
          )}

          {/* ==================== HOJA 3 ==================== */}
          {activeSheet === 3 && (
            <>
              {/* Infectocontagiosas y viajes */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Contacto con enfermedades infectocontagiosas y viajes
                </h2>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                    <span className="text-sm font-medium text-[#1C1917]">
                      ¿Tuvo contacto (pariente, amistades o colegio) con alguna enfermedad infectocontagiosa (Covid-19, tuberculosis, varicela, dengue, zika, chagas, etc.)?
                    </span>
                    <YesNoGroup
                      label="Contacto con enfermedad infectocontagiosa"
                      value={data.contactoInfectocontagioso}
                      onChange={(v) => update('contactoInfectocontagioso', v)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C]">¿Cuál?</span>
                      <input
                        type="text"
                        value={data.contactoInfectocontagiosoCual}
                        onChange={(e) => update('contactoInfectocontagiosoCual', e.target.value)}
                        className={inputClass()}
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C]">¿Dónde?</span>
                      <input
                        type="text"
                        value={data.contactoInfectocontagiosoDonde}
                        onChange={(e) => update('contactoInfectocontagiosoDonde', e.target.value)}
                        className={inputClass()}
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                    <span className="text-sm font-medium text-[#1C1917]">
                      ¿Ha viajado al extranjero el último año?
                    </span>
                    <YesNoGroup
                      label="Viaje al extranjero último año"
                      value={data.viajoExtranjero}
                      onChange={(v) => update('viajoExtranjero', v)}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C]">
                        País que visitó
                      </span>
                      <input
                        type="text"
                        value={data.viajoExtranjeroPaisFecha}
                        onChange={(e) => update('viajoExtranjeroPaisFecha', e.target.value)}
                        placeholder="Ej: Argentina"
                        className={inputClass()}
                      />
                    </label>
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C] block">
                        Fecha del viaje
                      </span>
                      <CalendarDatePicker
                        ariaLabel="Fecha del viaje al extranjero"
                        value={data.viajoExtranjeroFecha}
                        onChange={(iso) => update('viajoExtranjeroFecha', iso)}
                        placeholder="Seleccionar fecha"
                      />
                    </div>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C]">
                        Vacuna que se administró para el viaje
                      </span>
                      <input
                        type="text"
                        value={data.viajoExtranjeroVacuna}
                        onChange={(e) => update('viajoExtranjeroVacuna', e.target.value)}
                        className={inputClass()}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                      <span className="text-xs sm:text-sm font-medium text-[#1C1917]">
                        ¿Contacto con alguien que haya viajado al extranjero el último año?
                      </span>
                      <YesNoGroup
                        label="Contacto con viajero extranjero"
                        value={data.contactoViajeroExtranjero}
                        onChange={(v) => update('contactoViajeroExtranjero', v)}
                      />
                    </div>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C]">País del que llegó</span>
                      <input
                        type="text"
                        value={data.contactoViajeroPais}
                        onChange={(e) => update('contactoViajeroPais', e.target.value)}
                        className={inputClass()}
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                      <span className="text-xs sm:text-sm font-medium text-[#1C1917]">
                        ¿Vas a viajar antes del campamento?
                      </span>
                      <YesNoGroup
                        label="Viajará antes del campamento"
                        value={data.viajaraAntesCampamento}
                        onChange={(v) => update('viajaraAntesCampamento', v)}
                      />
                    </div>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C]">
                        Dónde y con quiénes
                      </span>
                      <input
                        type="text"
                        value={data.viajaraAntesEspecifique}
                        onChange={(e) => update('viajaraAntesEspecifique', e.target.value)}
                        placeholder="Destino y acompañantes"
                        className={inputClass()}
                      />
                    </label>
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-[#44403C] block">
                        Fecha estimada del viaje
                      </span>
                      <CalendarDatePicker
                        ariaLabel="Fecha de viaje antes del campamento"
                        value={data.viajaraAntesFecha}
                        onChange={(iso) => update('viajaraAntesFecha', iso)}
                        placeholder="Seleccionar fecha"
                        align="right"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Antecedentes Dentales */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Antecedentes dentales
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#44403C] block">
                      Fecha del último control dental
                    </span>
                    <CalendarDatePicker
                      ariaLabel="Fecha del último control dental"
                      value={data.ultimoControlDental}
                      onChange={(iso) => update('ultimoControlDental', iso)}
                      placeholder="Seleccionar fecha"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                    <span className="text-sm font-medium text-[#1C1917]">
                      ¿Cursa actualmente algún tratamiento?
                    </span>
                    <YesNoGroup
                      label="Tratamiento dental actual"
                      value={data.tratamientoDentalActual}
                      onChange={(v) => update('tratamientoDentalActual', v)}
                    />
                  </div>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#44403C]">Especifique</span>
                  <input
                    type="text"
                    value={data.tratamientoDentalEspecifique}
                    onChange={(e) => update('tratamientoDentalEspecifique', e.target.value)}
                    className={inputClass()}
                  />
                </label>
              </section>

              {/* Antecedentes de Vacunas */}
              <section className="space-y-4">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Antecedentes de vacunas
                </h2>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF7F2] px-4 py-3 border border-[#E6DFD3]">
                  <span className="text-sm font-medium text-[#1C1917]">
                    ¿Tiene al día las vacunas del Plan Nacional de Inmunización?
                  </span>
                  <YesNoGroup
                    label="Vacunas del Plan Nacional de Inmunización al día"
                    value={data.vacunasAlDia}
                    onChange={(v) => update('vacunasAlDia', v)}
                  />
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#44403C]">
                    ¿Ha recibido otra vacuna? (Ej: Fiebre amarilla, refuerzo antitetánica, antirábica, influenza, etc.)
                  </span>
                  <textarea
                    rows={2}
                    value={data.otraVacunaEspecifique}
                    onChange={(e) => update('otraVacunaEspecifique', e.target.value)}
                    className={inputClass()}
                  />
                </label>
              </section>

              {/* Necesidades Específicas */}
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-[#1C1917] border-b border-[#E5DEC9] pb-2">
                  Necesidades y tratamientos específicos
                </h2>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#44403C]">
                    Indique todas las necesidades o restricciones especiales (médicas, religiosas o alimentarias), incluyendo ayudas técnicas (ej: aerocámara para inhaladores).
                  </span>
                  <textarea
                    rows={3}
                    value={data.necesidadesEspecificas}
                    onChange={(e) => update('necesidadesEspecificas', e.target.value)}
                    className={inputClass()}
                  />
                </label>
              </section>
            </>
          )}

          {/* ==================== HOJA 4 ==================== */}
          {activeSheet === 4 && (
            <>
              {/* Standard Notices */}
              <section className="space-y-3">
                <div className="rounded-lg bg-[#EFECE6] border border-[#D8D1C4] p-4 text-xs sm:text-sm text-[#1C1917] font-medium">
                  IMPORTANTE: Debe adjuntar receta médica por tratamientos indicados en ficha. Llevar
                  medicamentos, inhaladores, aerocámara, entre otros.
                </div>
                <div className="rounded-lg bg-[#FAF7F2] border border-[#E5DEC9] p-4 text-xs sm:text-sm text-[#44403C] leading-relaxed">
                  Entregue esta ficha a la persona Responsable de la Unidad y hágale saber cualquier
                  precaución o necesidad específica. Recuerde que la ficha es importante desde el
                  momento de iniciar el viaje hasta su regreso. En caso de enfermedad o accidente grave
                  nos pondremos en contacto de inmediato con Usted. Si la situación lo requiere la
                  persona afectada será trasladada al servicio de urgencia más cercano.
                </div>
              </section>

              {/* Fidelity Declaration (Single signature on Autorización) */}
              <section className="space-y-4">
                <label
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                    hasIssue('declaracionFidelidad')
                      ? 'border-[#B91C1C] bg-[#FEF2F2]'
                      : data.declaracionFidelidad
                        ? 'border-[#8E1F1A] bg-[#8E1F1A]/5'
                        : 'border-[#D6CEC0] bg-white hover:bg-[#FAF7F2]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={data.declaracionFidelidad}
                    onChange={(e) => update('declaracionFidelidad', e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-[#B8AEA0] text-[#8E1F1A] focus:ring-[#8E1F1A]"
                  />
                  <span className="text-sm font-medium text-[#1C1917]">
                    Doy fe que la información contenida corresponde a la realidad de la persona que se
                    individualiza. *
                  </span>
                </label>

                <p className="text-xs text-[#57534E] leading-relaxed">
                  Esta ficha médica forma un solo documento junto a la{' '}
                  <button
                    type="button"
                    onClick={onBackToAuthorization}
                    className="font-semibold text-[#8E1F1A] hover:underline"
                  >
                    Autorización
                  </button>{' '}
                  y queda validada únicamente con la firma del apoderado en la primera página (sin
                  requerir una segunda firma aquí).
                </p>
              </section>
            </>
          )}
        </div>

        {/* Sheet Navigation & Save Footer */}
        <div className="bg-[#FAF7F2] rounded-b-xl border-t border-[#E5DEC9] px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {activeSheet > 1 ? (
              <button
                type="button"
                onClick={() => setActiveSheet((prev) => (prev - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#44403C] bg-white border border-[#D8CFC0] rounded-lg hover:bg-[#F7F4EE] transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Hoja anterior
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToAuthorization}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#44403C] bg-white border border-[#D8CFC0] rounded-lg hover:bg-[#F7F4EE] transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Autorización
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {activeSheet < 4 ? (
              <button
                type="button"
                onClick={() => setActiveSheet((prev) => (prev + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] rounded-lg transition-colors whitespace-nowrap"
              >
                Siguiente hoja ({activeSheet + 1} de 4)
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSaveAndPreview}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] rounded-lg transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Guardar y ver Vista Previa
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
