import { useRef } from 'react';
import {
  buildStoredChilePhone,
  extractChilePhoneDigits,
  formatChilePhoneLocal,
} from '../utils/documentLogic';

interface ChilePhoneInputProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (nextStoredValue: string) => void;
  placeholder?: string;
  variant?: 'box' | 'table';
  hasError?: boolean;
}

const ALLOWED_CONTROL_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Escape',
  'Enter',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

export function ChilePhoneInput({
  id,
  ariaLabel,
  value,
  onChange,
  placeholder = '9 0000 0000',
  variant = 'box',
  hasError = false,
}: ChilePhoneInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const digits = extractChilePhoneDigits(value);
  const displayLocal = formatChilePhoneLocal(digits);

  const handleChange = (raw: string) => {
    const nextDigits = extractChilePhoneDigits(raw);
    onChange(buildStoredChilePhone(nextDigits));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (ALLOWED_CONTROL_KEYS.has(e.key)) return;
    if (/^\d$/.test(e.key)) return;
    e.preventDefault();
  };

  const wrapperClasses =
    variant === 'table'
      ? `flex items-center w-full transition-colors focus-within:bg-[#FAF7F2] ${
          hasError ? 'bg-[#FEF2F2]' : 'bg-white'
        }`
      : `flex items-center w-full rounded-md border bg-white transition-colors focus-within:border-[#8E1F1A] focus-within:ring-2 focus-within:ring-[#8E1F1A]/20 ${
          hasError ? 'border-[#B91C1C] bg-[#FEF2F2]' : 'border-[#D6CEC0]'
        }`;

  const prefixClasses =
    variant === 'table'
      ? 'pl-3 pr-2 py-2.5 text-sm font-semibold tabular-nums text-[#57534E] select-none shrink-0 border-r border-[#E7E0D3]'
      : 'pl-3 pr-2.5 py-2 text-sm font-semibold tabular-nums text-[#57534E] bg-[#FAF7F2] rounded-l-md select-none shrink-0 border-r border-[#E2DAD0]';

  const inputClasses =
    variant === 'table'
      ? 'w-full min-w-0 bg-transparent px-2.5 py-2.5 text-sm tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none'
      : 'w-full min-w-0 bg-transparent px-3 py-2 text-sm tabular-nums text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none';

  return (
    <div
      className={wrapperClasses}
      onClick={() => inputRef.current?.focus()}
    >
      <span aria-hidden="true" className={prefixClasses}>
        +56
      </span>
      <input
        ref={inputRef}
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={displayLocal}
        onKeyDown={handleKeyDown}
        onChange={(e) => handleChange(e.target.value)}
        className={inputClasses}
      />
    </div>
  );
}
