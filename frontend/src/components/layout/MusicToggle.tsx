import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '../../stores/settings.store';
import { retryPlayer } from './BackgroundMusic';

const MusicNoteIcon = ({ active }: { active: boolean }) => (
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
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
    {!active && <line x1="2" y1="2" x2="22" y2="22" strokeWidth="2" />}
  </svg>
);

export const MusicToggle: React.FC = () => {
  const { t } = useTranslation();
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const toggleMusic = useSettingsStore((s) => s.toggleMusic);

  const handleClick = () => {
    const next = !musicEnabled;
    toggleMusic();
    if (next) retryPlayer();
  };

  return (
    <button
      onClick={handleClick}
      title={musicEnabled ? t('header.musicOn') : t('header.musicOff')}
      aria-label={musicEnabled ? t('header.musicOn') : t('header.musicOff')}
      className={`p-1.5 sm:p-2 rounded-lg border transition-all duration-150 ${
        musicEnabled
          ? 'bg-brass/15 text-brass-light border-brass/50'
          : 'bg-ink-card/80 text-ivory-muted border-ink-border hover:text-ivory hover:border-brass/30'
      }`}
    >
      <MusicNoteIcon active={musicEnabled} />
    </button>
  );
};
