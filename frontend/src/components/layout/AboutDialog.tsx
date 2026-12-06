import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../stores/ui.store';

export const AboutDialog: React.FC = () => {
  const { t } = useTranslation();
  const closeDialog = useUiStore((s) => s.closeDialog);

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-[200] p-4"
      onClick={closeDialog}
    >
      <div
        className="animate-modal-in bg-ink-elevated border border-brass/40 rounded-2xl p-6 sm:p-7 max-w-md w-full text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center gap-3 mb-5">
          <span className="w-10 h-10 rounded-xl bg-cinnabar border border-brass/50 flex items-center justify-center font-brush text-ivory text-2xl shadow-sm">
            帥
          </span>
          <h2 className="font-display text-2xl font-bold text-ivory">Xiangqi Master</h2>
        </div>

        <div className="mb-4 p-4 bg-ink-card rounded-xl border border-ink-border text-left">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brass mb-1.5">
            {t('about.engine.title')}
          </h3>
          <p className="text-ivory-muted text-xs leading-relaxed">
            {t('about.engine.description')}
          </p>
        </div>

        <div className="mb-4 p-4 bg-ink-card rounded-xl border border-ink-border text-left">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-brass mb-1.5">
            {t('about.tech.title')}
          </h3>
          <p className="text-ivory-muted text-xs leading-relaxed">
            React 18 · TypeScript · Tailwind CSS · Zustand · Web Worker AI + Pikafish WASM · Cloudflare Workers + R2
          </p>
        </div>

        <div className="mb-5 text-xs text-ivory-muted space-y-1">
          <div>
            <span className="text-ivory-subtle">{t('about.author.title')}: </span>
            <a
              href="https://github.com/cuongleinc"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brass hover:text-brass-light underline"
            >
              Cuong Le
            </a>
          </div>
          <div>
            <span className="text-ivory-subtle">{t('about.license.title')}: </span>
            <a
              href="https://github.com/cuongleinc/xiangqi-master"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brass hover:text-brass-light underline"
            >
              MIT · github.com/cuongleinc/xiangqi-master
            </a>
          </div>
        </div>

        <p className="text-ivory-subtle text-[11px] mb-5">{t('about.tagline')}</p>

        <button
          onClick={closeDialog}
          className="px-6 py-2 bg-brass/15 border border-brass/40 hover:bg-brass/25 text-brass-light rounded-xl text-xs font-semibold transition-colors"
        >
          {t('about.close')}
        </button>
      </div>
    </div>
  );
};
