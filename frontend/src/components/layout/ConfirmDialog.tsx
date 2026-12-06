import React from 'react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../stores/ui.store';

export const ConfirmDialog: React.FC = () => {
  const { t } = useTranslation();
  const confirmMessage = useUiStore((s) => s.confirmMessage);
  const confirmCallback = useUiStore((s) => s.confirmCallback);
  const clearConfirm = useUiStore((s) => s.clearConfirm);

  if (!confirmMessage) return null;

  const handleConfirm = () => {
    clearConfirm();
    confirmCallback?.();
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-[250] p-4"
      onClick={clearConfirm}
    >
      <div
        className="animate-modal-in bg-ink-elevated border border-brass/40 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-ivory text-sm leading-relaxed mb-5">{confirmMessage}</p>
        <div className="flex gap-2.5 justify-center">
          <button
            onClick={clearConfirm}
            className="flex-1 py-2.5 px-4 bg-ink-card border border-ink-border hover:border-brass/40 text-ivory-muted hover:text-ivory rounded-xl text-xs font-semibold transition-colors"
          >
            {t('confirm.cancel')}
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 py-2.5 px-4 bg-brass hover:bg-brass-light text-ink font-bold rounded-xl text-xs transition-colors"
          >
            {t('confirm.ok')}
          </button>
        </div>
      </div>
    </div>
  );
};
