import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ATMOSPHERE_PRESETS,
  BOARD_THEME_LIST,
  PIECE_THEME_LIST,
} from '../../data/themes';
import { useSettingsStore } from '../../stores/settings.store';

export const ThemePicker: React.FC = () => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const atmosphere = useSettingsStore((s) => s.atmosphere);
  const boardTheme = useSettingsStore((s) => s.boardTheme);
  const pieceTheme = useSettingsStore((s) => s.pieceTheme);
  const applyAtmospherePreset = useSettingsStore((s) => s.applyAtmospherePreset);
  const setBoardTheme = useSettingsStore((s) => s.setBoardTheme);
  const setPieceTheme = useSettingsStore((s) => s.setPieceTheme);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t('themes.buttonTitle')}
        title={t('themes.buttonTitle')}
        className={`p-1.5 sm:p-2 rounded-lg border transition-all ${
          open
            ? 'bg-brass/25 text-brass-light border-brass-light shadow-sm'
            : atmosphere !== 'sandalwood'
              ? 'bg-brass/15 text-brass-light border-brass/50'
              : 'bg-ink-card/80 text-ivory-muted border-ink-border hover:text-ivory hover:border-brass/35'
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('themes.buttonTitle')}
          className="fixed right-2.5 top-14 sm:absolute sm:right-0 sm:top-full sm:mt-2 w-[calc(100vw-20px)] max-w-[376px] sm:w-[376px] z-50 rounded-2xl bg-[#16130F] border border-brass/50 shadow-[0_24px_60px_rgba(0,0,0,0.88)] p-3.5 space-y-3.5 text-left animate-modal-in"
        >
          {/* Section 1: 5 Complete Atmosphere Presets */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-brass-light">
              <span>{t('themes.atmosphereSection')}</span>
              <span className="text-[10px] font-normal text-ivory-subtle">
                {t('themes.oneClickHint')}
              </span>
            </div>

            <div className="space-y-1.5">
              {ATMOSPHERE_PRESETS.map((preset) => {
                const active =
                  atmosphere === preset.id &&
                  boardTheme === preset.boardTheme &&
                  pieceTheme === preset.pieceTheme;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyAtmospherePreset(preset.id)}
                    className={`w-full px-2.5 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 ${
                      active
                        ? 'bg-brass/15 border-brass-light ring-1 ring-brass/35'
                        : 'bg-ink-card/85 border-ink-border hover:border-brass/45 hover:bg-ink-hover/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Dual Swatch Pill */}
                      <span
                        className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center flex-shrink-0 shadow-inner"
                        style={{ backgroundColor: preset.previewBg }}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: preset.accentHex }}
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-ivory truncate">
                          {preset.name[loc]}
                        </div>
                        <div className="text-[10.5px] text-ivory-muted truncate">
                          {preset.shortDesc[loc]}
                        </div>
                      </div>
                    </div>

                    {active && (
                      <span className="text-xs font-bold text-brass-light flex-shrink-0">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Board Materials (Mix & Match) */}
          <div className="pt-2 border-t border-ink-border/80 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ivory-muted">
              {t('themes.boardSection')}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {BOARD_THEME_LIST.map((b) => {
                const active = boardTheme === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBoardTheme(b.id)}
                    title={b.name[loc]}
                    className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      active
                        ? 'bg-brass/20 border-brass-light text-brass-light'
                        : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory hover:border-brass/40'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-md border"
                      style={{
                        background: `linear-gradient(135deg, ${b.surfaceStops[0]}, ${b.surfaceStops[2]})`,
                        borderColor: b.outerBorderColor,
                      }}
                    />
                    <span className="text-[10px] font-medium leading-tight w-full text-center">
                      {b.name[loc]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Piece Styles (Mix & Match) */}
          <div className="pt-2 border-t border-ink-border/80 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ivory-muted">
              {t('themes.pieceSection')}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {PIECE_THEME_LIST.map((p) => {
                const active = pieceTheme === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPieceTheme(p.id)}
                    title={p.name[loc]}
                    className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                      active
                        ? 'bg-brass/20 border-brass-light text-brass-light'
                        : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory hover:border-brass/40'
                    }`}
                  >
                    <div className="flex items-center -space-x-1">
                      <span
                        className="w-5 h-5 rounded-full font-brush text-[10px] font-bold flex items-center justify-center border"
                        style={{
                          background: `radial-gradient(circle at 35% 30%, ${p.red.gradTop}, ${p.red.gradEdge})`,
                          borderColor: p.red.rimStroke,
                          color: p.red.charFill,
                        }}
                      >
                        帥
                      </span>
                      <span
                        className="w-5 h-5 rounded-full font-brush text-[10px] font-bold flex items-center justify-center border"
                        style={{
                          background: `radial-gradient(circle at 35% 30%, ${p.black.gradTop}, ${p.black.gradEdge})`,
                          borderColor: p.black.rimStroke,
                          color: p.black.charFill,
                        }}
                      >
                        將
                      </span>
                    </div>
                    <span className="text-[10px] font-medium leading-tight w-full text-center">
                      {p.name[loc]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
