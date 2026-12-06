import React from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, setLocale, getCurrentLocale } from '../../i18n';
import type { SupportedLocale } from '../../i18n';

export const LanguageSwitcher: React.FC = () => {
  useTranslation(); // subscribe to language changes
  const current = getCurrentLocale();

  const handleChange = (locale: SupportedLocale) => {
    setLocale(locale);
  };

  return (
    <div
      className="inline-flex items-center rounded-lg bg-ink-card/90 border border-ink-border p-0.5 gap-0.5"
      role="group"
      aria-label="Language"
    >
      {SUPPORTED_LANGUAGES.map((lang) => {
        const isActive = current === lang.code;
        return (
          <button
            key={lang.code}
            onClick={() => handleChange(lang.code)}
            title={lang.label}
            className={`px-1.5 sm:px-2 py-1 rounded-md text-[11px] font-semibold tracking-wide transition-all duration-150 ${
              isActive
                ? 'bg-brass text-ink shadow-sm'
                : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/70'
            }`}
          >
            {lang.short}
          </button>
        );
      })}
    </div>
  );
};
