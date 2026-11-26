import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';

interface GuideSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  isAr?: boolean;
}

export const GuideSearch: React.FC<GuideSearchProps> = ({
  value,
  onChange,
  placeholder,
  isAr = true,
}) => {
  const [internalValue, setInternalValue] = useState(value);

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (internalValue !== value) {
        onChange(internalValue);
      }
    }, 150);

    return () => clearTimeout(handler);
  }, [internalValue, onChange, value]);

  const handleClear = () => {
    setInternalValue('');
    onChange('');
  };

  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 start-0 flex items-center ps-3.5 pointer-events-none text-[var(--text-muted)]">
        <Search className="w-4 h-4 text-[var(--primary)]" />
      </div>
      <input
        type="search"
        value={internalValue}
        onChange={(e) => setInternalValue(e.target.value)}
        placeholder={placeholder || (isAr ? 'ابحث في الدليل (مثال: حجم الخط، الختمة، السلسلة)...' : 'Search guide (e.g. font, khatmah, streak)...')}
        className="w-full min-h-[48px] ps-10 pe-11 py-2.5 text-xs sm:text-sm rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-transparent transition-all shadow-xs"
        dir={isAr ? 'rtl' : 'ltr'}
        aria-label={placeholder || (isAr ? 'البحث في دليل التطبيق' : 'Search app guide')}
      />
      {internalValue && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute inset-y-0 end-0 flex items-center justify-center min-h-[44px] min-w-[44px] pe-3 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          title={isAr ? 'مسح البحث' : 'Clear search'}
          aria-label={isAr ? 'مسح البحث' : 'Clear search'}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
