import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  buildCalendarMonthGrid,
  formatCampDate,
  formatDayMonthEs,
  formatShortDate,
  getTodayIso,
  MONTH_NAMES_ES,
  parseIsoDate,
  WEEKDAY_SHORT_ES,
} from '../utils/dateCalendar';

export type DateDisplayFormat = 'short' | 'camp' | 'dayMonth';

interface CalendarDatePickerProps {
  value: string;
  onChange: (isoDate: string) => void;
  ariaLabel: string;
  placeholder?: string;
  displayFormat?: DateDisplayFormat;
  variant?: 'box' | 'inline';
  minYear?: number;
  maxYear?: number;
  hasError?: boolean;
  className?: string;
  align?: 'left' | 'right';
}

export function CalendarDatePicker({
  value,
  onChange,
  ariaLabel,
  placeholder = 'Seleccionar fecha',
  displayFormat = 'short',
  variant = 'box',
  minYear = 1940,
  maxYear = 2035,
  hasError = false,
  className = '',
  align = 'left',
}: CalendarDatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const parsedValue = parseIsoDate(value);
  const todayIso = getTodayIso();
  const parsedToday = parseIsoDate(todayIso)!;

  const [viewYear, setViewYear] = useState<number>(
    parsedValue?.year ?? parsedToday.year
  );
  const [viewMonth, setViewMonth] = useState<number>(
    parsedValue?.month ?? parsedToday.month
  );

  // Sync calendar view whenever a new valid ISO value is selected or opened
  useEffect(() => {
    if (open && parsedValue) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.month);
    }
  }, [open, parsedValue?.year, parsedValue?.month]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const cells = useMemo(
    () => buildCalendarMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      arr.push(y);
    }
    return arr;
  }, [minYear, maxYear]);

  const formattedLabel = useMemo(() => {
    if (!value) return '';
    if (displayFormat === 'camp') return formatCampDate(value);
    if (displayFormat === 'dayMonth') return formatDayMonthEs(value);
    return formatShortDate(value);
  }, [value, displayFormat]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => Math.max(minYear, y - 1));
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => Math.min(maxYear, y + 1));
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDate = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const triggerClass =
    variant === 'inline'
      ? `inline-flex items-center justify-between gap-2 border-b px-2.5 py-0.5 text-sm font-medium tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F1A]/30 ${
          hasError
            ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#1C1917]'
            : 'border-[#8C847A] bg-[#FAF8F4] hover:bg-[#F3EEE5] text-[#1C1917] focus:border-[#8E1F1A]'
        } ${className}`
      : `w-full inline-flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm tabular-nums text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8E1F1A]/20 ${
          hasError
            ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#1C1917]'
            : open
              ? 'border-[#8E1F1A] bg-white ring-2 ring-[#8E1F1A]/20 text-[#1C1917]'
              : 'border-[#D6CEC0] bg-white hover:border-[#B5AA98] text-[#1C1917]'
        } ${className}`;

  return (
    <div
      ref={containerRef}
      className={variant === 'inline' ? 'relative inline-block align-baseline' : 'relative w-full'}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={triggerClass}
      >
        <span className={`truncate ${formattedLabel ? 'text-[#1C1917]' : 'text-[#A8A29E] font-normal'}`}>
          {formattedLabel || placeholder}
        </span>
        <Calendar className="w-4 h-4 text-[#78716C] shrink-0" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Calendario: ${ariaLabel}`}
          className={`absolute z-50 mt-1.5 w-[292px] rounded-xl border border-[#D8D0C2] bg-white p-3.5 shadow-[0_14px_34px_rgba(28,25,23,0.16)] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Month / Year Controls */}
          <div className="flex items-center justify-between gap-1.5 mb-3">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Mes anterior"
              className="p-1.5 rounded-md text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1.5 flex-1 justify-center">
              <select
                aria-label="Seleccionar mes"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="rounded-md border border-[#E2DACB] bg-[#FAF8F4] px-2 py-1 text-xs font-semibold text-[#1C1917] focus:border-[#8E1F1A] focus:outline-none"
              >
                {MONTH_NAMES_ES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Seleccionar año"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="rounded-md border border-[#E2DACB] bg-[#FAF8F4] px-2 py-1 text-xs font-semibold text-[#1C1917] tabular-nums focus:border-[#8E1F1A] focus:outline-none"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Mes siguiente"
              className="p-1.5 rounded-md text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6] transition-colors"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
            {WEEKDAY_SHORT_ES.map((wd) => (
              <div
                key={wd}
                className="text-[11px] font-semibold text-[#78716C] py-1 select-none"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell) => {
              const isSelected = value === cell.iso;
              const isToday = todayIso === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => selectDate(cell.iso)}
                  aria-label={formatCampDate(cell.iso)}
                  aria-pressed={isSelected}
                  className={`h-8 rounded-md text-xs font-medium tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-[#8E1F1A] text-white font-semibold'
                      : cell.inMonth
                        ? isToday
                          ? 'bg-[#F4E7E4] text-[#8E1F1A] font-semibold hover:bg-[#8E1F1A] hover:text-white'
                          : 'text-[#1C1917] hover:bg-[#F2EDE4]'
                        : 'text-[#BDB5A8] hover:bg-[#F7F4EE] hover:text-[#57534E]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Actions */}
          <div className="mt-3 pt-2.5 border-t border-[#ECE6DA] flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => selectDate(todayIso)}
              className="font-semibold text-[#8E1F1A] hover:underline px-1.5 py-1"
            >
              Hoy
            </button>
            {value ? (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[#57534E] hover:text-[#1C1917] px-1.5 py-1"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                Limpiar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[#57534E] hover:text-[#1C1917] px-1.5 py-1"
              >
                Cerrar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
