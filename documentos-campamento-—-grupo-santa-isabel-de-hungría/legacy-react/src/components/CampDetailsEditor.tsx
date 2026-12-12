import { Check, RotateCcw } from 'lucide-react';
import { DEFAULT_CAMP_DETAILS, type CampDetails } from '../types/documents';
import {
  buildAuthorizationTitleFromPlace,
  updateCampDetailsWithSync,
} from '../utils/documentLogic';
import { CalendarDatePicker } from './CalendarDatePicker';

interface CampDetailsEditorProps {
  camp: CampDetails;
  onChange: (next: CampDetails) => void;
  onClose?: () => void;
}

export function CampDetailsEditor({ camp, onChange, onClose }: CampDetailsEditorProps) {
  const update = <K extends keyof CampDetails>(key: K, value: CampDetails[K]) => {
    onChange(updateCampDetailsWithSync(camp, key, value));
  };

  const resetDefaults = () => {
    onChange({ ...DEFAULT_CAMP_DETAILS });
  };

  const placeTitle = buildAuthorizationTitleFromPlace(camp.lugarCampamento);
  const titleMatchesPlace = camp.tituloAutorizacion.trim() === placeTitle;

  return (
    <section
      aria-label="Configuración de datos referenciales del campamento"
      className="bg-[#FAF7F2] border border-[#DDD5C7] rounded-lg p-5 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E6DFD3] pb-4">
        <div>
          <h3 className="text-base font-semibold text-[#1C1917]">
            Datos del campamento (referenciales)
          </h3>
          <p className="text-sm text-[#57534E] mt-0.5">
            Puedes modificar estos campos ahora o dejarlos pendientes para confirmarlos antes de exportar el PDF.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] px-3 py-2 rounded-md border border-[#D8CFC0] bg-white transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restaurar referencia
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium text-white bg-[#8E1F1A] hover:bg-[#711713] px-3.5 py-2 rounded-md transition-colors whitespace-nowrap"
            >
              Listo
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="block space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="camp-titulo-autorizacion" className="text-xs font-medium text-[#44403C]">
              Título de la autorización
            </label>
            {!titleMatchesPlace && camp.lugarCampamento.trim() && (
              <button
                type="button"
                onClick={() => update('tituloAutorizacion', placeTitle)}
                className="text-[11px] font-medium text-[#8E1F1A] hover:underline whitespace-nowrap"
              >
                Usar lugar actual
              </button>
            )}
          </div>
          <input
            id="camp-titulo-autorizacion"
            type="text"
            value={camp.tituloAutorizacion}
            onChange={(e) => update('tituloAutorizacion', e.target.value)}
            className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
          />
          <p className="text-[11px] text-[#78716C]">
            Se actualiza automáticamente al cambiar el lugar de campamento.
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#44403C]">Nombre del campamento en texto</span>
          <input
            type="text"
            value={camp.nombreCampamento}
            onChange={(e) => update('nombreCampamento', e.target.value)}
            className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#44403C]">Lugar de encuentro</span>
          <input
            type="text"
            value={camp.lugarEncuentro}
            onChange={(e) => update('lugarEncuentro', e.target.value)}
            placeholder="Por confirmar"
            className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#44403C]">Lugar de campamento</span>
          <input
            type="text"
            value={camp.lugarCampamento}
            onChange={(e) => update('lugarCampamento', e.target.value)}
            placeholder="Por confirmar"
            className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#44403C] block">Fecha de inicio</span>
            <CalendarDatePicker
              ariaLabel="Fecha de inicio del campamento"
              value={camp.fechaInicio}
              onChange={(iso) => update('fechaInicio', iso)}
              displayFormat="camp"
              placeholder="Seleccionar inicio"
            />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#44403C] block">Fecha de término</span>
            <CalendarDatePicker
              ariaLabel="Fecha de término del campamento"
              value={camp.fechaTermino}
              onChange={(iso) => update('fechaTermino', iso)}
              displayFormat="camp"
              placeholder="Seleccionar término"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#44403C]">Citación</span>
            <input
              type="text"
              value={camp.horaCitacion}
              onChange={(e) => update('horaCitacion', e.target.value)}
              placeholder="19:00 hrs"
              className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] tabular-nums focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#44403C]">Regreso</span>
            <input
              type="text"
              value={camp.horaRegreso}
              onChange={(e) => update('horaRegreso', e.target.value)}
              placeholder="19:00 hrs"
              className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] tabular-nums focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#44403C]">Año</span>
            <input
              type="text"
              value={camp.anio}
              onChange={(e) => update('anio', e.target.value)}
              placeholder="2026"
              className="w-full rounded-md border border-[#D6CEC0] bg-white px-3 py-2 text-sm text-[#1C1917] tabular-nums focus:border-[#8E1F1A] focus:outline-none focus:ring-2 focus:ring-[#8E1F1A]/20"
            />
          </label>
        </div>
      </div>

      <div className="pt-2 border-t border-[#E6DFD3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={camp.confirmado}
            onChange={(e) => update('confirmado', e.target.checked)}
            className="w-4 h-4 rounded border-[#B8AEA0] text-[#8E1F1A] focus:ring-[#8E1F1A]"
          />
          <span className="text-sm font-medium text-[#1C1917]">
            Confirmar estos datos del campamento como definitivos
          </span>
        </label>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
          {camp.confirmado ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
              <span className="text-[#14532D]">Datos confirmados</span>
            </>
          ) : (
            <span>Referencial · pendiente de confirmación</span>
          )}
        </span>
      </div>
    </section>
  );
}
