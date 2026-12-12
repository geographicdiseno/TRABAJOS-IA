import { Calendar, Clock, MapPin, Tent } from 'lucide-react';
import {
  DISEASE_ROWS,
  LOGO_URL,
  type DocumentBundle,
  type YesNo,
} from '../types/documents';
import {
  combineTextAndDate,
  extractYearFromDate,
  formatCampDate,
  formatDayMonthEs,
  formatShortDate,
} from '../utils/dateCalendar';
import { buildAuthorizationTitleFromPlace } from '../utils/documentLogic';
import { hasSignatureData } from '../utils/signatureProcessor';

function Mark({ active }: { active: boolean }) {
  return (
    <span className="font-bold text-[#1C1917] select-none">
      {active ? 'X' : ''}
    </span>
  );
}

function YesNoCells({ value }: { value: YesNo }) {
  return (
    <>
      <td className="bg-[#DFDFDF] text-center font-medium w-8 px-1 py-1">Si</td>
      <td className="text-center w-8 px-1 py-1">
        <Mark active={value === 'Si'} />
      </td>
      <td className="bg-[#DFDFDF] text-center font-medium w-8 px-1 py-1">No</td>
      <td className="text-center w-8 px-1 py-1">
        <Mark active={value === 'No'} />
      </td>
    </>
  );
}

function MedicalBanner() {
  return (
    <div className="bg-[#A81111] text-white px-6 py-3 flex items-center justify-between gap-4">
      <div className="flex-1 text-center pl-10">
        <p className="font-editorial italic text-[14px] leading-snug tracking-wide">
          Por la educación, el Deber y la Sabiduría ....
        </p>
        <p className="font-editorial italic font-semibold text-[15px] mt-1">
          Grupo Santa Isabel de Hungría
        </p>
      </div>
      <img
        src={LOGO_URL}
        alt="Logo Grupo Santa Isabel de Hungría"
        referrerPolicy="no-referrer"
        className="w-14 h-14 object-contain shrink-0"
      />
    </div>
  );
}

function MedicalFooterAccent({ pageNumber }: { pageNumber: number }) {
  return (
    <div className="mt-auto pt-3 flex items-end justify-between text-[9px] text-[#78716C]">
      <div
        aria-hidden="true"
        className="w-36 h-3 rounded-tr-full bg-gradient-to-r from-[#7F1D1D] via-[#A81111] to-[#D6CFC5]"
      />
      <span className="tabular-nums pr-1">Ficha Médica · Hoja {pageNumber} de 4</span>
    </div>
  );
}

/**
 * Page 1: Autorización de Campamento
 */
export function AuthorizationSheet({ bundle }: { bundle: DocumentBundle }) {
  const { camp, authorization: a } = bundle;
  const blankLine = (value: string, minChars = 24) => {
    if (value.trim()) {
      return (
        <span className="font-semibold text-[#1C1917] border-b border-dotted border-[#57534E] px-1">
          {value.trim()}
        </span>
      );
    }
    return (
      <span className="text-[#78716C] tracking-tight select-none">
        {'.'.repeat(minChars)}
      </span>
    );
  };

  return (
    <article
      aria-label="Página 1: Autorización de Campamento"
      className="bg-white text-[#1C1917] w-full min-h-[760px] flex flex-col border border-[#DCD5C9] overflow-hidden print-page"
    >
      {/* Crimson Header */}
      <header className="bg-[#96231B] text-white px-7 py-5 flex items-center gap-5">
        <img
          src={LOGO_URL}
          alt="Logo Grupo Guía Scout Santa Isabel de Hungría"
          referrerPolicy="no-referrer"
          className="w-16 h-16 object-contain shrink-0"
        />
        <h2 className="font-sans font-bold text-2xl sm:text-[26px] tracking-tight text-white leading-tight">
          {camp.tituloAutorizacion.trim() || buildAuthorizationTitleFromPlace(camp.lugarCampamento)}
        </h2>
      </header>

      {/* Body */}
      <div className="px-8 py-7 flex-1 flex flex-col justify-between gap-5 text-[12.5px] leading-[1.65] text-[#1C1917]">
        <div className="space-y-4">
          {/* Date */}
          <p>
            En {a.ciudad || 'Santiago'}, a {blankLine(formatDayMonthEs(a.fechaTexto), 28)} del{' '}
            <span className="tabular-nums">
              {extractYearFromDate(a.fechaTexto, camp.anio || '2026')}
            </span>
            .
          </p>

          {/* Main authorization text */}
          <p className="text-justify">
            Yo {blankLine(a.nombreApoderado, 42)}, Rut: {blankLine(a.rutApoderado, 20)}, Apoderado
            del Beneficiario {blankLine(a.nombreBeneficiario, 40)}, Rut:{' '}
            {blankLine(a.rutBeneficiario, 20)}, del Grupo Guías y Scout Santa Isabel de Hungría,
            Distrito Pila del Ganso, Zona Santiago Oeste; <strong>autorizo</strong> para que
            participe del{' '}
            <strong>{camp.nombreCampamento || 'Campamento de Invierno Grupal 2026'}</strong>.
          </p>

          {/* Camp details 2x2 block */}
          <div className="py-2 px-3 rounded-md bg-[#FAF8F4] border border-[#E6DFD3]">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 text-[11.5px] leading-snug">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-[#1C1917] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Lugar de encuentro:</p>
                  <p>{camp.lugarEncuentro || 'Por confirmar'}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="w-5 h-5 text-[#1C1917] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="tabular-nums">
                  <p>
                    <span className="font-semibold">Inicio:</span>{' '}
                    {formatCampDate(camp.fechaInicio) || 'Por confirmar'}
                  </p>
                  <p>
                    <span className="font-semibold">Término:</span>{' '}
                    {formatCampDate(camp.fechaTermino) || 'Por confirmar'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Tent className="w-5 h-5 text-[#1C1917] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Lugar de Campamento:</p>
                  <p>{camp.lugarCampamento || 'Por confirmar'}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-5 h-5 text-[#1C1917] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="tabular-nums">
                  <p>
                    <span className="font-semibold">Citación:</span>{' '}
                    {camp.horaCitacion || 'Por confirmar'}
                  </p>
                  <p>
                    <span className="font-semibold">Regreso:</span>{' '}
                    {camp.horaRegreso || 'Por confirmar'}
                  </p>
                </div>
              </div>
            </div>

            {!camp.confirmado && (
              <p className="text-[10px] text-[#78716C] mt-2.5 pt-2 border-t border-[#E6DFD3]">
                * Datos del lugar y horarios de campamento con carácter referencial, sujetos a
                confirmación definitiva.
              </p>
            )}
          </div>

          {/* Standard paragraphs */}
          <p className="text-justify">
            <strong>Autorizo</strong> además a quien es el responsable de la actividad para que en
            caso de urgencia y bajo recomendación de un profesional médico, disponga el tratamiento
            o intervenciones quirúrgicas que fueran necesarias realizar,{' '}
            <strong>
              tomando como referencia los antecedentes, alergias y tratamientos declarados en la
              Ficha Médica adjunta, cuya veracidad certifico y valido íntegramente mediante mi firma
              en la presente autorización.
            </strong>
          </p>

          <p className="text-justify">
            Por otra parte, también se da <strong>autorización</strong> a mi hijo/a a participar en
            Ceremonias (tales como; Tradiciones de Grupo; Unidad, entrega de Etapas; Promesas;
            Fogones, entre otras) que forman parte del Grupo Guías y Scouts Santa Isabel de Hungría,
            los cuales no atentan de ninguna manera con la integridad y bienestar del menor en
            cuestión. Determinación tomada en base a la información entregada por el Grupo Guías y
            Scouts Santa Isabel de Hungría, además de confirmar mi puesta en conocimiento de que el
            Grupo cuenta con Tradiciones, las cuales consiento y apoyo.
          </p>

          {/* Emergency Contacts Table */}
          <div className="pt-1 space-y-2">
            <p>En caso de urgencia comunicarse con:</p>
            <table className="doc-table text-[11.5px]">
              <thead>
                <tr className="bg-[#96231B] text-white">
                  <th className="py-2 px-3 text-center font-semibold">NOMBRE COMPLETO</th>
                  <th className="py-2 px-3 text-center font-semibold w-36">PARENTESCO</th>
                  <th className="py-2 px-3 text-center font-semibold w-40">N° TELEFÓNICO</th>
                </tr>
              </thead>
              <tbody>
                {a.contactosUrgencia.map((c, idx) => (
                  <tr key={idx} className="h-9">
                    <td className="px-3 py-1.5">{c.nombre}</td>
                    <td className="px-3 py-1.5 text-center">{c.parentesco}</td>
                    <td className="px-3 py-1.5 text-center tabular-nums">{c.telefono}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signature */}
        <div className="pt-4 pb-2 flex flex-col items-center text-center">
          <div className="h-14 w-60 flex items-end justify-center mb-1">
            {hasSignatureData(a.firmaApoderadoDataUrl) ? (
              <img
                src={a.firmaApoderadoDataUrl}
                alt="Firma del apoderado"
                referrerPolicy="no-referrer"
                className="max-h-14 max-w-[220px] object-contain"
              />
            ) : null}
          </div>
          <div className="w-56 border-b border-[#1C1917] mb-1.5" />
          <p className="font-semibold text-[11.5px] tracking-wide">FIRMA APODERADO</p>
          <p className="text-[9.5px] text-[#78716C] mt-0.5">
            Válida para la Autorización y la Ficha Médica adjunta
          </p>
          {a.nombreApoderado.trim() && (
            <p className="text-[10.5px] text-[#57534E] mt-0.5 tabular-nums">
              {a.nombreApoderado} {a.rutApoderado ? `· RUT ${a.rutApoderado}` : ''}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Page 2: Ficha Médica — Hoja 1
 */
export function MedicalSheet1({ bundle }: { bundle: DocumentBundle }) {
  const m = bundle.medical;
  return (
    <article
      aria-label="Página 2: Ficha Médica Hoja 1"
      className="bg-white text-[#1C1917] w-full min-h-[760px] flex flex-col border border-[#DCD5C9] overflow-hidden print-page"
    >
      <MedicalBanner />
      <div className="px-6 py-4 flex-1 flex flex-col text-[10px] leading-tight">
        <table className="doc-table">
          <tbody>
            {/* DATOS PERSONALES */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                DATOS PERSONALES
              </th>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium w-28">Nombre Completo</td>
              <td colSpan={3} className="px-1.5 py-1 font-medium">
                {m.nombreCompleto}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium w-24">Nacionalidad</td>
              <td className="px-1.5 py-1 w-28">{m.nacionalidad}</td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Nombre Social</td>
              <td colSpan={3} className="px-1.5 py-1">
                {m.nombreSocial}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Género</td>
              <td className="px-1.5 py-1">{m.genero}</td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Fecha de Nacimiento</td>
              <td className="px-1.5 py-1 tabular-nums">{formatShortDate(m.fechaNacimiento)}</td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium w-12">RUT</td>
              <td className="px-1.5 py-1 tabular-nums">{m.rut}</td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Edad</td>
              <td className="px-1.5 py-1 tabular-nums">{m.edad}</td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Estatura (m)</td>
              <td colSpan={2} className="px-1.5 py-1 tabular-nums">
                {m.estatura}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Peso (kg)</td>
              <td colSpan={2} className="px-1.5 py-1 tabular-nums">
                {m.peso}
              </td>
            </tr>

            {/* DATOS DE GRUPO */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                DATOS DE GRUPO
              </th>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Nombre de Grupo</td>
              <td colSpan={3} className="px-1.5 py-1 font-medium">
                {m.nombreGrupo}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Unidad</td>
              <td className="px-1.5 py-1">{m.unidad}</td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Zona</td>
              <td colSpan={3} className="px-1.5 py-1">
                {m.zona}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Distrito</td>
              <td className="px-1.5 py-1">{m.distrito}</td>
            </tr>

            {/* DATOS PREVISIONALES */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                DATOS PREVISIONALES
              </th>
            </tr>
            <tr>
              <td rowSpan={2} className="bg-[#F3F3F3] px-1.5 py-1 font-medium">
                Previsión (Marque la opción con una X)
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Fonasa</td>
              <td className="text-center px-1 py-1">
                <Mark active={m.prevision === 'Fonasa'} />
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Otro</td>
              <td className="text-center px-1 py-1">
                <Mark active={m.prevision === 'Otro'} />
              </td>
              <td className="px-1.5 py-1">
                <span className="text-[#57534E]">Especifique: </span>
                {m.previsionOtroEspecifique}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Isapre</td>
              <td className="text-center px-1 py-1">
                <Mark active={m.prevision === 'Isapre'} />
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Nombre</td>
              <td colSpan={2} className="px-1.5 py-1">
                {m.previsionNombre}
              </td>
            </tr>
            <tr>
              <td colSpan={2} rowSpan={2} className="px-1.5 py-1">
                ¿Tiene algún seguro complementario de salud o escolar? (ADJUNTAR DOCUMENTACIÓN)
              </td>
              <YesNoCells value={m.tieneSeguroComplementario} />
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-1.5 py-1 font-medium">
                Institución con convenio
              </td>
              <td colSpan={2} className="px-1.5 py-1">
                {m.institucionConvenio}
              </td>
            </tr>

            {/* ANTECEDENTES MÉDICOS */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                ANTECEDENTES MÉDICOS
              </th>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Grupo sanguíneo</td>
              <td colSpan={2} className="px-1.5 py-1">
                {m.grupoSanguineo}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-medium">Factor Rh</td>
              <td colSpan={2} className="px-1.5 py-1">
                {m.factorRh}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="px-1.5 py-1 font-medium">
                Alergias (Marque la opción con una X):
              </td>
              <YesNoCells value={m.alergias} />
            </tr>
            <tr>
              <td colSpan={6} className="bg-[#E5E5E5] px-1.5 py-1 text-center font-semibold">
                Especifique si marcó SÍ (medicamentos, plantas, animales, picaduras, alimentarias, látex, yodo, anestésicos, etc.)
              </td>
            </tr>
            <tr>
              <td colSpan={6} className="px-2 py-2 min-h-[42px] h-11 align-top">
                {m.alergiasEspecifique}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="px-1.5 py-1 font-medium">
                Intolerancia alimentaria (Marque con una X):
              </td>
              <YesNoCells value={m.intoleranciaAlimentaria} />
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1.5 font-semibold">Especifique:</td>
              <td colSpan={5} className="px-2 py-1.5 h-9 align-top">
                {m.intoleranciaEspecifique}
              </td>
            </tr>

            {/* ANTECEDENTES DE SALUD MENTAL */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                ANTECEDENTES DE SALUD MENTAL
              </th>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1">
                ¿Ha tenido algún diagnóstico de salud mental?
              </td>
              <td className="bg-[#EFEFEF] text-center w-12 px-1">
                Si: <Mark active={m.diagnosticoSaludMental === 'Si'} />
              </td>
              <td className="bg-[#EFEFEF] text-center w-12 px-1">
                No: <Mark active={m.diagnosticoSaludMental === 'No'} />
              </td>
              <td colSpan={3} className="px-1.5 py-1">
                <span className="text-[#57534E]">Especifique: </span>
                {m.diagnosticoSaludMentalEspecifique}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1">¿Fue dado de alta?</td>
              <td className="bg-[#EFEFEF] text-center px-1">
                Si: <Mark active={m.altaSaludMental === 'Si'} />
              </td>
              <td className="bg-[#EFEFEF] text-center px-1">
                No: <Mark active={m.altaSaludMental === 'No'} />
              </td>
              <td colSpan={3} className="px-1.5 py-1 tabular-nums">
                <span className="text-[#57534E]">Año: </span>
                {m.altaSaludMentalAnio}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1">
                Actualmente ¿está en control por salud mental?
              </td>
              <td className="bg-[#EFEFEF] text-center px-1">
                Si: <Mark active={m.controlSaludMental === 'Si'} />
              </td>
              <td className="bg-[#EFEFEF] text-center px-1">
                No: <Mark active={m.controlSaludMental === 'No'} />
              </td>
              <td colSpan={3} className="px-1.5 py-1">
                <span className="text-[#57534E]">Especifique: </span>
                {m.controlSaludMentalEspecifique}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1.5">
                Tratamientos (Medicamentos, Dosis y Horarios)
              </td>
              <td colSpan={5} className="px-2 py-1.5 h-10 align-top">
                {m.tratamientosSaludMental}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1 font-semibold">
                N° contacto profesional de salud mental
              </td>
              <td colSpan={5} className="px-2 py-1">
                {m.contactoProfesionalSaludMental}
              </td>
            </tr>

            {/* ANTECEDENTES QUIRÚRGICOS */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                ANTECEDENTES QUIRÚRGICOS
              </th>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-1.5 py-2">
                Causa / Fecha (Ej: Displasia de cadera, fracturas, apendicectomía, entre otras.)
              </td>
              <td colSpan={4} className="px-2 py-2 h-12 align-top">
                {m.antecedentesQuirurgicos}
              </td>
            </tr>
          </tbody>
        </table>
        <MedicalFooterAccent pageNumber={1} />
      </div>
    </article>
  );
}

/**
 * Page 3: Ficha Médica — Hoja 2
 */
export function MedicalSheet2({ bundle }: { bundle: DocumentBundle }) {
  const m = bundle.medical;
  return (
    <article
      aria-label="Página 3: Ficha Médica Hoja 2"
      className="bg-white text-[#1C1917] w-full min-h-[760px] flex flex-col border border-[#DCD5C9] overflow-hidden print-page"
    >
      <MedicalBanner />
      <div className="px-4 sm:px-6 py-4 flex-1 flex flex-col text-[10px] leading-tight overflow-x-auto">
        <table className="doc-table table-fixed">
          <colgroup>
            <col className="w-[24%]" />
            <col className="w-[24%]" />
            <col className="w-[13%]" />
            <col className="w-[13%]" />
            <col className="w-[13%]" />
            <col className="w-[13%]" />
          </colgroup>
          <tbody>
            {/* HISTORIAL DE HOSPITALIZACIONES */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                HISTORIAL DE HOSPITALIZACIONES
              </th>
            </tr>
            <tr>
              <td colSpan={2} className="px-1.5 py-1.5">
                ¿Ha estado hospitalizado? (Marque con una X)
              </td>
              <YesNoCells value={m.haEstadoHospitalizado} />
            </tr>
            <tr>
              <td colSpan={2} className="px-1.5 py-1.5">
                ¿Alguna vez ha estado en ventilación mecánica?
              </td>
              <YesNoCells value={m.ventilacionMecanica} />
            </tr>
            <tr>
              <td className="px-1.5 py-2 font-medium">
                Fecha aproximada de hospitalizaciones
              </td>
              <td className="px-1.5 py-2 tabular-nums">
                {formatShortDate(m.hospitalizacionFecha)}
              </td>
              <td className="px-1.5 py-2 font-medium text-center">Causa o motivo</td>
              <td colSpan={3} className="px-1.5 py-2">
                {m.hospitalizacionCausa}
              </td>
            </tr>

            {/* TRASTORNOS ADAPTATIVOS */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                TRASTORNOS ADAPTATIVOS O DE LA CONDUCTA (Ej: trastorno del espectro autista, entre otros)
              </th>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-1.5 py-1.5">
                Especifique
              </td>
              <td colSpan={4} className="px-2 py-1.5 h-8 align-top">
                {m.trastornosAdaptativosEspecifique}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-1.5 py-2">
                Tratamientos (Medicamentos, Dosis y Horarios)
              </td>
              <td colSpan={4} className="px-2 py-2 h-11 align-top">
                {m.trastornosAdaptativosTratamientos}
              </td>
            </tr>

            {/* ANTECEDENTES DE ENFERMEDADES */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                ANTECEDENTES DE ENFERMEDADES (Marque con una X las opciones)
              </th>
            </tr>
            {DISEASE_ROWS.map((row, idx) => (
              <tr key={idx}>
                {row.map((disease) => (
                  <td key={disease.key} colSpan={2} className="p-0">
                    <div className="flex items-stretch">
                      <span className="flex-1 bg-[#DFDFDF] px-1.5 py-1 border-r border-[#332E2A] truncate">
                        {disease.label}
                      </span>
                      <span className="w-7 flex items-center justify-center bg-white shrink-0">
                        <Mark active={m.enfermedades[disease.key]} />
                      </span>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1">Especifique*:</td>
              <td colSpan={5} className="px-2 py-1">
                {m.enfermedadesEspecifique}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1">Otra (mencionar):</td>
              <td colSpan={5} className="px-2 py-1">
                {m.enfermedadesOtra}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-2">
                Tratamientos (Medicamentos, Dosis y Horarios)
              </td>
              <td colSpan={5} className="px-2 py-2 h-16 align-top">
                {m.enfermedadesTratamientos}
              </td>
            </tr>

            {/* ÚLTIMAS DOS SEMANAS */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1.5 px-2">
                ¿HA CURSADO ALGUNA ENFERMEDAD O CONDICIÓN DE ALTERACIÓN DE LA SALUD EN LAS ÚLTIMAS DOS SEMANAS? (cefaleas, dolor abdominal, diarrea, etc.) Marque la opción con una X
              </th>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] text-center font-medium px-1 py-2">
                Si: <Mark active={m.enfermedadUltimasDosSemanas === 'Si'} />
              </td>
              <td className="bg-[#DFDFDF] text-center font-medium px-1 py-2">
                No: <Mark active={m.enfermedadUltimasDosSemanas === 'No'} />
              </td>
              <td colSpan={4} className="px-2 py-1.5 align-top h-11">
                <span className="text-[#57534E]">Especifique: </span>
                {m.ultimasDosSemanasEspecifique}
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-1.5 py-1.5 text-center">
                ¿Cuándo inició con los síntomas?
              </td>
              <td colSpan={2} className="px-2 py-1.5 tabular-nums">
                {formatShortDate(m.ultimasDosSemanasInicioSintomas)}
              </td>
              <td className="bg-[#DFDFDF] px-1.5 py-1.5 text-center">
                Fecha de inicio del tratamiento
              </td>
              <td colSpan={2} className="px-2 py-1.5 tabular-nums">
                {formatShortDate(m.ultimasDosSemanasInicioTratamiento)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-1.5 py-2">
                Tratamientos (Medicamentos, Dosis y Horarios)
              </td>
              <td colSpan={4} className="px-2 py-2 h-11 align-top">
                {m.ultimasDosSemanasTratamientos}
              </td>
            </tr>
          </tbody>
        </table>
        <MedicalFooterAccent pageNumber={2} />
      </div>
    </article>
  );
}

/**
 * Page 4: Ficha Médica — Hoja 3
 */
export function MedicalSheet3({ bundle }: { bundle: DocumentBundle }) {
  const m = bundle.medical;
  return (
    <article
      aria-label="Página 4: Ficha Médica Hoja 3"
      className="bg-white text-[#1C1917] w-full min-h-[760px] flex flex-col border border-[#DCD5C9] overflow-hidden print-page"
    >
      <MedicalBanner />
      <div className="px-4 sm:px-6 py-4 flex-1 flex flex-col text-[10px] leading-tight overflow-x-auto">
        <table className="doc-table table-fixed">
          <colgroup>
            <col className="w-[20%]" />
            <col className="w-[30%]" />
            <col className="w-[12.5%]" />
            <col className="w-[12.5%]" />
            <col className="w-[12.5%]" />
            <col className="w-[12.5%]" />
          </colgroup>
          <tbody>
            {/* INFECTOCONTAGIOSA Y VIAJES */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-2 px-3">
                TUVO ALGÚN CONTACTO (pariente, amistades o personas del colegio) CON ALGUNA ENFERMEDAD INFECTOCONTAGIOSA (Covid-19, tuberculosis, varicela, dengue, zika, chagas, etc.)
              </th>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-2 py-1.5 font-medium">Si</td>
              <td className="text-center px-2 py-1.5">
                <Mark active={m.contactoInfectocontagioso === 'Si'} />
              </td>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5 font-medium text-center">No</td>
              <td colSpan={2} className="text-center px-2 py-1.5">
                <Mark active={m.contactoInfectocontagioso === 'No'} />
              </td>
            </tr>
            <tr>
              <td className="bg-[#DFDFDF] px-2 py-1.5 font-medium">¿Cuál?</td>
              <td className="px-2 py-1.5">
                {m.contactoInfectocontagiosoCual}
              </td>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5 font-medium text-center">¿Dónde?</td>
              <td colSpan={2} className="px-2 py-1.5">
                {m.contactoInfectocontagiosoDonde}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5">
                ¿Ha viajado al extranjero el último año?
              </td>
              <YesNoCells value={m.viajoExtranjero} />
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5">
                País que visitó y fecha:
              </td>
              <td colSpan={4} className="px-2 py-1.5">
                {combineTextAndDate(m.viajoExtranjeroPaisFecha, m.viajoExtranjeroFecha)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5">
                Vacuna que se administró para el viaje:
              </td>
              <td colSpan={4} className="px-2 py-1.5">
                {m.viajoExtranjeroVacuna}
              </td>
            </tr>
            <tr>
              <td colSpan={2} rowSpan={2} className="bg-[#DFDFDF] px-2 py-1.5">
                ¿Ha estado en contacto con alguien que haya viajado al extranjero el último año?
              </td>
              <YesNoCells value={m.contactoViajeroExtranjero} />
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5">
                País del que llegó:
              </td>
              <td colSpan={2} className="px-2 py-1.5">
                {m.contactoViajeroPais}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-1.5">
                ¿Vas a viajar antes del campamento?
              </td>
              <YesNoCells value={m.viajaraAntesCampamento} />
            </tr>
            <tr>
              <td colSpan={2} className="bg-[#DFDFDF] px-2 py-2.5">
                Especifica: (dónde, fecha y con quiénes)
              </td>
              <td colSpan={4} className="px-2 py-2.5 h-12 align-top">
                {combineTextAndDate(m.viajaraAntesEspecifique, m.viajaraAntesFecha)}
              </td>
            </tr>

            {/* ANTECEDENTES DENTALES */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                ANTECEDENTES DENTALES
              </th>
            </tr>
            <tr>
              <td colSpan={2} className="px-2 py-1.5 text-center font-medium">
                Fecha del último control dental
              </td>
              <td colSpan={4} className="px-2 py-1.5 tabular-nums">
                {formatShortDate(m.ultimoControlDental)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="px-2 py-1.5 text-center font-medium">
                ¿Cursa actualmente algún tratamiento?
              </td>
              <YesNoCells value={m.tratamientoDentalActual} />
            </tr>
            <tr>
              <td className="px-2 py-2 text-center font-medium">Especifique</td>
              <td colSpan={5} className="px-2 py-2 h-11 align-top">
                {m.tratamientoDentalEspecifique}
              </td>
            </tr>

            {/* ANTECEDENTES DE VACUNAS */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-1">
                ANTECEDENTES DE VACUNAS
              </th>
            </tr>
            <tr>
              <td colSpan={2} className="px-2 py-2 text-center">
                ¿Tiene al día las vacunas del Plan Nacional de Inmunización? (Marque la opción con una X)
              </td>
              <YesNoCells value={m.vacunasAlDia} />
            </tr>
            <tr>
              <td colSpan={6} className="px-2 py-1 text-center bg-[#F3F3F3]">
                ¿Ha recibido otra vacuna? Ej: Fiebre amarilla, refuerzo antitetánica, antirábica, etc.
              </td>
            </tr>
            <tr>
              <td className="px-2 py-2 text-center font-medium">Especifique</td>
              <td colSpan={5} className="px-2 py-2 h-12 align-top">
                {m.otraVacunaEspecifique}
              </td>
            </tr>

            {/* NECESIDADES ESPECÍFICAS */}
            <tr>
              <th colSpan={6} className="bg-[#D4D4D4] text-center font-bold py-2 px-3">
                NECESIDADES Y TRATAMIENTOS ESPECÍFICOS: Indique todas las necesidades o restricciones especiales, sean estas por razones médicas, religiosas o alimentarias. Incluyendo ayudas técnicas. Ej: aerocámara para inhaladores.
              </th>
            </tr>
            <tr>
              <td colSpan={6} className="px-2.5 py-2.5 h-20 align-top">
                {m.necesidadesEspecificas}
              </td>
            </tr>
          </tbody>
        </table>
        <MedicalFooterAccent pageNumber={3} />
      </div>
    </article>
  );
}

/**
 * Page 5: Ficha Médica — Hoja 4
 */
export function MedicalSheet4({ bundle }: { bundle: DocumentBundle }) {
  const m = bundle.medical;
  return (
    <article
      aria-label="Página 5: Ficha Médica Hoja 4"
      className="bg-white text-[#1C1917] w-full min-h-[760px] flex flex-col border border-[#DCD5C9] overflow-hidden print-page"
    >
      <MedicalBanner />
      <div className="px-6 py-5 flex-1 flex flex-col justify-between text-[10.5px] leading-relaxed">
        <div className="space-y-6">
          {/* Emergency Contacts */}
          <table className="doc-table">
            <tbody>
              <tr>
                <th colSpan={4} className="bg-[#D4D4D4] text-center font-bold py-1.5">
                  CONTACTOS EN CASO DE EMERGENCIA
                </th>
              </tr>
              <tr>
                <td className="px-2 py-1.5 w-36 text-center font-medium">Nombre/Parentesco</td>
                <td className="px-2 py-1.5">{m.emergencia1NombreParentesco}</td>
                <td className="px-2 py-1.5 w-20 text-center font-medium">Teléfono</td>
                <td className="px-2 py-1.5 w-36 tabular-nums">{m.emergencia1Telefono}</td>
              </tr>
              <tr>
                <td className="px-2 py-1.5 text-center font-medium">Nombre/Parentesco</td>
                <td className="px-2 py-1.5">{m.emergencia2NombreParentesco}</td>
                <td className="px-2 py-1.5 text-center font-medium">Teléfono</td>
                <td className="px-2 py-1.5 tabular-nums">{m.emergencia2Telefono}</td>
              </tr>
            </tbody>
          </table>

          {/* IMPORTANTE */}
          <div className="bg-[#D4D4D4] border border-[#332E2A] px-5 py-4 text-center font-bold text-[10.5px]">
            IMPORTANTE: Debe adjuntar receta médica por tratamientos indicados en ficha. Llevar
            medicamentos, inhaladores, aerocámara, entre otros.
          </div>

          {/* Instruction Box */}
          <div className="border border-[#332E2A] px-5 py-5 text-center font-semibold text-[10.5px] leading-relaxed">
            Entregue esta ficha a la persona Responsable de la Unidad y hágale saber cualquier
            precaución o necesidad específica. Recuerde que la ficha es importante desde el momento
            de iniciar el viaje hasta su regreso. En caso de enfermedad o accidente grave nos
            pondremos en contacto de inmediato con Usted. Si la situación lo requiere la persona
            afectada será trasladada al servicio de urgencia más cercano.
          </div>

          {/* Fidelity Declaration */}
          <div className="flex items-center gap-3 pt-2">
            <div className="w-16 h-6 border border-[#332E2A] flex items-center justify-center font-bold text-sm">
              {m.declaracionFidelidad ? 'X' : ''}
            </div>
            <p className="font-bold text-[10.5px]">
              Doy fe que la información contenida corresponde a la realidad de la persona que se
              individualiza.
            </p>
          </div>
        </div>

        {/* Single-signature validation reference (no duplicate signature lines) */}
        <div className="space-y-5 pt-10">
          <div className="border border-[#332E2A] bg-[#FAF8F4] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-left">
              <p className="font-bold text-[10px] tracking-wide uppercase text-[#1C1917]">
                Validación mediante firma única
              </p>
              <p className="text-[10px] text-[#44403C] leading-snug">
                Esta Ficha Médica es parte integrante de la Autorización de Campamento y se
                encuentra validada por la firma del apoderado registrada en la Página 1.
              </p>
              {m.apoderadoFirmaNombreRut.trim() && (
                <p className="text-[10px] text-[#1C1917] font-medium pt-0.5 tabular-nums">
                  Apoderado/a: {m.apoderadoFirmaNombreRut}
                </p>
              )}
            </div>
            <div className="w-44 shrink-0 text-center">
              <div className="border border-[#332E2A] bg-white py-1 px-3 flex items-center justify-center gap-2.5 tabular-nums font-medium text-[10px]">
                <span className="w-7">{m.fechaFirmaDia || ' '}</span>
                <span>/</span>
                <span className="w-7">{m.fechaFirmaMes || ' '}</span>
                <span>/</span>
                <span className="w-10">{m.fechaFirmaAnio || ' '}</span>
              </div>
              <p className="font-bold text-[9.5px] mt-1">FECHA</p>
            </div>
          </div>
        </div>

        <MedicalFooterAccent pageNumber={4} />
      </div>
    </article>
  );
}
