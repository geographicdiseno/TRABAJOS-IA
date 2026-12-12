import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Edit3,
  MapPin,
  Tent,
} from 'lucide-react';
import {
  LOGO_URL,
  type AuthorizationData,
  type CampDetails,
  type EmergencyContact,
} from '../types/documents';
import {
  buildAuthorizationTitleFromPlace,
  formatRut,
  type ValidationIssue,
} from '../utils/documentLogic';
import { extractYearFromDate, formatCampDate } from '../utils/dateCalendar';
import { CalendarDatePicker } from './CalendarDatePicker';
import { CampDetailsEditor } from './CampDetailsEditor';
import { ChilePhoneInput } from './ChilePhoneInput';
import { SignatureField } from './SignatureField';

interface AuthorizationFormProps {
  camp: CampDetails;
  data: AuthorizationData;
  issues: ValidationIssue[];
  onChangeCamp: (next: CampDetails) => void;
  onChangeData: (next: AuthorizationData) => void;
  onSaveAndContinue: () => void;
}

export function AuthorizationForm({
  camp,
  data,
  issues,
  onChangeCamp,
  onChangeData,
  onSaveAndContinue,
}: AuthorizationFormProps) {
  const [editingCamp, setEditingCamp] = useState(false);

  const hasIssue = (field: string) => issues.some((item) => item.field === field);

  const updateField = <K extends keyof AuthorizationData>(
    key: K,
    value: AuthorizationData[K]
  ) => {
    onChangeData({ ...data, [key]: value });
  };

  const updateContact = (
    index: 0 | 1,
    key: keyof EmergencyContact,
    value: string
  ) => {
    const nextContacts: [EmergencyContact, EmergencyContact] = [
      { ...data.contactosUrgencia[0] },
      { ...data.contactosUrgencia[1] },
    ];
    nextContacts[index][key] = value;
    onChangeData({ ...data, contactosUrgencia: nextContacts });
  };

  return (
    <div className="space-y-6">
      {/* Intro & context bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#78716C] tracking-wide">
            Paso 1 de 3 · Autorización de campamento
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            Completa la autorización del apoderado
          </h1>
          <p className="text-sm text-[#57534E] mt-1.5 max-w-2xl">
            Llena los espacios en blanco sobre la plantilla estándar. Al guardar, tus datos se
            transferirán automáticamente a la Ficha Médica.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingCamp((prev) => !prev)}
          aria-expanded={editingCamp}
          className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2 text-xs font-semibold text-[#8E1F1A] bg-white border border-[#D8CFC0] rounded-lg hover:bg-[#FAF7F2] transition-colors whitespace-nowrap shrink-0"
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          {editingCamp ? 'Ocultar datos del campamento' : 'Editar o confirmar lugar y fechas'}
        </button>
      </div>

      {/* Expandable camp details editor */}
      {editingCamp && (
        <CampDetailsEditor
          camp={camp}
          onChange={onChangeCamp}
          onClose={() => setEditingCamp(false)}
        />
      )}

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
                Completa los campos obligatorios antes de continuar:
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

      {/* Paper-style Authorization Template */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveAndContinue();
        }}
        noValidate
        className="bg-white rounded-xl border border-[#DFD8CC] shadow-[0_8px_30px_rgba(28,25,23,0.06)]"
      >
        {/* Crimson Institutional Header */}
        <div className="bg-[#8E1F1A] text-white rounded-t-xl px-6 sm:px-10 py-5 flex items-center gap-4 sm:gap-6">
          <img
            src={LOGO_URL}
            alt="Insignia Grupo Guía Scout Santa Isabel de Hungría"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0 rounded-full bg-[#F4D9C2]/10"
          />
          <div className="min-w-0">
            <h2 className="text-xl sm:text-3xl font-semibold tracking-tight text-white">
              {camp.tituloAutorizacion.trim() || buildAuthorizationTitleFromPlace(camp.lugarCampamento)}
            </h2>
            <p className="text-xs sm:text-sm text-[#F5D7CE] mt-0.5">
              Grupo Guías y Scouts Santa Isabel de Hungría · Distrito Pila del Ganso · Zona Santiago Oeste
            </p>
          </div>
        </div>

        {/* Document Body */}
        <div className="px-6 sm:px-10 py-8 space-y-7 text-[15px] leading-relaxed text-[#1C1917]">
          {/* Date line */}
          <div className="leading-[2.5] flex flex-wrap items-baseline gap-y-1">
            <span>En</span>
            <input
              type="text"
              aria-label="Ciudad"
              value={data.ciudad}
              onChange={(e) => updateField('ciudad', e.target.value)}
              className="inline-block w-28 mx-1.5 border-b border-[#A8A29E] bg-[#FAF8F4] px-2 py-0.5 text-sm font-medium text-[#1C1917] focus:border-[#8E1F1A] focus:bg-white focus:outline-none"
            />
            <span>, a</span>
            <CalendarDatePicker
              ariaLabel="Fecha de la autorización"
              value={data.fechaTexto}
              onChange={(iso) => updateField('fechaTexto', iso)}
              displayFormat="dayMonth"
              variant="inline"
              placeholder="Seleccionar fecha"
              className="w-44 sm:w-48 mx-1.5"
            />
            <span>
              del{' '}
              <span className="font-semibold tabular-nums">
                {extractYearFromDate(data.fechaTexto, camp.anio || '2026')}.
              </span>
            </span>
          </div>

          {/* Standard Authorization Paragraph with inline blanks */}
          <p className="leading-[2.65]">
            Yo{' '}
            <input
              type="text"
              aria-label="Nombre completo del apoderado"
              placeholder="Nombre completo del apoderado *"
              value={data.nombreApoderado}
              onChange={(e) => updateField('nombreApoderado', e.target.value)}
              className={`inline-block w-full sm:w-72 md:w-80 mx-0.5 border-b px-2.5 py-0.5 text-sm font-medium text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none ${
                hasIssue('nombreApoderado')
                  ? 'border-[#B91C1C] bg-[#FEF2F2]'
                  : 'border-[#8C847A] bg-[#FAF8F4] focus:border-[#8E1F1A] focus:bg-white'
              }`}
            />
            , Rut:{' '}
            <input
              type="text"
              aria-label="RUT del apoderado"
              placeholder="12.345.678-9 *"
              value={data.rutApoderado}
              onChange={(e) => updateField('rutApoderado', e.target.value)}
              onBlur={(e) => updateField('rutApoderado', formatRut(e.target.value))}
              className={`inline-block w-36 mx-0.5 border-b px-2.5 py-0.5 text-sm font-medium tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none ${
                hasIssue('rutApoderado')
                  ? 'border-[#B91C1C] bg-[#FEF2F2]'
                  : 'border-[#8C847A] bg-[#FAF8F4] focus:border-[#8E1F1A] focus:bg-white'
              }`}
            />
            , Apoderado del Beneficiario{' '}
            <input
              type="text"
              aria-label="Nombre completo del beneficiario"
              placeholder="Nombre completo del beneficiario *"
              value={data.nombreBeneficiario}
              onChange={(e) => updateField('nombreBeneficiario', e.target.value)}
              className={`inline-block w-full sm:w-72 md:w-80 mx-0.5 border-b px-2.5 py-0.5 text-sm font-medium text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none ${
                hasIssue('nombreBeneficiario')
                  ? 'border-[#B91C1C] bg-[#FEF2F2]'
                  : 'border-[#8C847A] bg-[#FAF8F4] focus:border-[#8E1F1A] focus:bg-white'
              }`}
            />
            , Rut:{' '}
            <input
              type="text"
              aria-label="RUT del beneficiario"
              placeholder="23.456.789-0 *"
              value={data.rutBeneficiario}
              onChange={(e) => updateField('rutBeneficiario', e.target.value)}
              onBlur={(e) => updateField('rutBeneficiario', formatRut(e.target.value))}
              className={`inline-block w-36 mx-0.5 border-b px-2.5 py-0.5 text-sm font-medium tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none ${
                hasIssue('rutBeneficiario')
                  ? 'border-[#B91C1C] bg-[#FEF2F2]'
                  : 'border-[#8C847A] bg-[#FAF8F4] focus:border-[#8E1F1A] focus:bg-white'
              }`}
            />
            , del Grupo Guías y Scout Santa Isabel de Hungría, Distrito Pila del Ganso, Zona
            Santiago Oeste; <strong>autorizo</strong> para que participe del{' '}
            <strong>{camp.nombreCampamento || 'Campamento de Invierno Grupal 2026'}</strong>.
          </p>

          {/* Camp Logistics Grid (Referential & Confirmable) */}
          <div className="rounded-lg border border-[#E5DEC9] bg-[#FAF7F2] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E0D3] pb-3">
              <div className="text-xs font-medium text-[#57534E]">
                {camp.confirmado ? (
                  <span className="inline-flex items-center gap-1.5 text-[#14532D] font-semibold">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Datos del campamento confirmados
                  </span>
                ) : (
                  <span>
                    Datos referenciales del campamento · disponibles para confirmar después
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeCamp({ ...camp, confirmado: !camp.confirmado })}
                  className="font-semibold text-[#8E1F1A] hover:underline whitespace-nowrap"
                >
                  {camp.confirmado ? 'Volver a marcar como referencial' : 'Marcar como confirmados'}
                </button>
                <span aria-hidden="true" className="text-[#D6CEC0]">·</span>
                <button
                  type="button"
                  onClick={() => setEditingCamp(true)}
                  className="font-medium text-[#44403C] hover:text-[#1C1917] hover:underline whitespace-nowrap"
                >
                  Modificar datos
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#1C1917] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Lugar de encuentro:</p>
                  <p className="text-[#44403C]">{camp.lugarEncuentro || 'Por confirmar'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#1C1917] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="tabular-nums">
                  <p className="font-semibold text-[#1C1917]">
                    Inicio:{' '}
                    <span className="font-normal text-[#44403C]">
                      {formatCampDate(camp.fechaInicio) || 'Por confirmar'}
                    </span>
                  </p>
                  <p className="font-semibold text-[#1C1917]">
                    Término:{' '}
                    <span className="font-normal text-[#44403C]">
                      {formatCampDate(camp.fechaTermino) || 'Por confirmar'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Tent className="w-5 h-5 text-[#1C1917] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#1C1917]">Lugar de Campamento:</p>
                  <p className="text-[#44403C]">{camp.lugarCampamento || 'Por confirmar'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#1C1917] mt-0.5 shrink-0" aria-hidden="true" />
                <div className="tabular-nums">
                  <p className="font-semibold text-[#1C1917]">
                    Citación: <span className="font-normal text-[#44403C]">{camp.horaCitacion || 'Por confirmar'}</span>
                  </p>
                  <p className="font-semibold text-[#1C1917]">
                    Regreso: <span className="font-normal text-[#44403C]">{camp.horaRegreso || 'Por confirmar'}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Standard Legal Clauses */}
          <div className="space-y-4 text-[#292524]">
            <p>
              <strong>Autorizo</strong> además a quien es el responsable de la actividad para que en
              caso de urgencia y bajo recomendación de un profesional médico, disponga el tratamiento
              o intervenciones quirúrgicas que fueran necesarias realizar,{' '}
              <strong>
                tomando como referencia los antecedentes, alergias y tratamientos declarados en la
                Ficha Médica adjunta, cuya veracidad certifico y valido íntegramente mediante mi
                firma en la presente autorización.
              </strong>
            </p>
            <p>
              Por otra parte, también se da <strong>autorización</strong> a mi hijo/a a participar en
              Ceremonias (tales como; Tradiciones de Grupo; Unidad, entrega de Etapas; Promesas;
              Fogones, entre otras) que forman parte del Grupo Guías y Scouts Santa Isabel de Hungría,
              los cuales no atentan de ninguna manera con la integridad y bienestar del menor en
              cuestión. Determinación tomada en base a la información entregada por el Grupo Guías y
              Scouts Santa Isabel de Hungría, además de confirmar mi puesta en conocimiento de que el
              Grupo cuenta con Tradiciones, las cuales consiento y apoyo.
            </p>
          </div>

          {/* Emergency Contacts Table */}
          <div className="space-y-2.5 pt-2">
            <p className="font-medium text-[#1C1917]">En caso de urgencia comunicarse con:</p>
            <div className="overflow-x-auto rounded-md border border-[#332E2A]">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#8E1F1A] text-white text-xs tracking-wide">
                    <th className="py-2.5 px-3 text-left font-semibold border-r border-white/25">
                      Nombre completo
                    </th>
                    <th className="py-2.5 px-3 text-left font-semibold border-r border-white/25 w-44">
                      Parentesco
                    </th>
                    <th className="py-2.5 px-3 text-left font-semibold w-48">
                      N° Telefónico
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {([0, 1] as const).map((idx) => (
                    <tr key={idx} className="border-t border-[#332E2A]">
                      <td className="border-r border-[#332E2A] p-0">
                        <input
                          type="text"
                          aria-label={`Contacto de urgencia ${idx + 1}: Nombre completo`}
                          placeholder={idx === 0 ? 'Nombre contacto principal *' : 'Segundo contacto (opcional)'}
                          value={data.contactosUrgencia[idx].nombre}
                          onChange={(e) => updateContact(idx, 'nombre', e.target.value)}
                          className={`w-full px-3 py-2.5 text-sm focus:outline-none focus:bg-[#FAF7F2] ${
                            idx === 0 && hasIssue('contactoUrgencia1') && !data.contactosUrgencia[0].nombre.trim()
                              ? 'bg-[#FEF2F2]'
                              : 'bg-white'
                          }`}
                        />
                      </td>
                      <td className="border-r border-[#332E2A] p-0">
                        <input
                          type="text"
                          aria-label={`Contacto de urgencia ${idx + 1}: Parentesco`}
                          placeholder="Ej: Madre / Padre"
                          value={data.contactosUrgencia[idx].parentesco}
                          onChange={(e) => updateContact(idx, 'parentesco', e.target.value)}
                          className="w-full px-3 py-2.5 text-sm bg-white focus:outline-none focus:bg-[#FAF7F2]"
                        />
                      </td>
                      <td className="p-0">
                        <ChilePhoneInput
                          variant="table"
                          ariaLabel={`Contacto de urgencia ${idx + 1}: Teléfono`}
                          placeholder={idx === 0 ? '9 0000 0000 *' : '9 0000 0000'}
                          value={data.contactosUrgencia[idx].telefono}
                          onChange={(next) => updateContact(idx, 'telefono', next)}
                          hasError={
                            idx === 0 &&
                            hasIssue('contactoUrgencia1') &&
                            !data.contactosUrgencia[0].telefono.trim()
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Single Signature (Draw or Upload) */}
          <SignatureField
            value={data.firmaApoderadoDataUrl}
            onChange={(next) => updateField('firmaApoderadoDataUrl', next)}
            apoderadoNombre={data.nombreApoderado}
            apoderadoRut={data.rutApoderado}
            hasError={hasIssue('firmaApoderado')}
          />
        </div>

        {/* Form Action Bar */}
        <div className="bg-[#FAF7F2] rounded-b-xl border-t border-[#E5DEC9] px-6 sm:px-10 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-[#57534E]">
            Tus datos se guardan automáticamente en este navegador y se copian a la Ficha Médica.
          </p>
          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#8E1F1A] hover:bg-[#711713] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Guardar y seguir con Ficha Médica
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
