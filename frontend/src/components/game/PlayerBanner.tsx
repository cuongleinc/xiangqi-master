import React from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVEL_CONFIG, Color, PIECE_CHARS } from '@repo/shared';
import type { Difficulty } from '@repo/shared';
import { getPieceInfo } from '@repo/xiangqi-core';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';

interface PlayerBannerProps {
  side: Color;
  isHuman: boolean;
  isActiveTurn: boolean;
  isThinking: boolean;
  difficulty: Difficulty;
  capturedPieces: number[];
  materialLead: number;
  widthPx?: number;
}

export const PlayerBanner: React.FC<PlayerBannerProps> = ({
  side,
  isHuman,
  isActiveTurn,
  isThinking,
  difficulty,
  capturedPieces,
  materialLead,
  widthPx,
}) => {
  const { t } = useTranslation();
  const pikafishStatus = usePikafishStatus();
  const isRed = side === Color.RED;
  const levelCfg = AI_LEVEL_CONFIG[difficulty];
  const isPremium = !isHuman && levelCfg.engineTier === 'pikafish-premium';

  const sealChar = isRed ? '帥' : '將';

  const showProgress =
    isPremium &&
    (pikafishStatus.phase === 'downloading' || pikafishStatus.phase === 'initializing');

  const aiLabel = isPremium
    ? `Pikafish · Lv.${levelCfg.level} ${t(`levels.${difficulty}.name`)}`
    : `${t('player.ai')} · Lv.${levelCfg.level} ${t(`levels.${difficulty}.name`)}`;

  return (
    <div
      data-pikafish-phase={pikafishStatus.phase}
      data-pikafish-error={pikafishStatus.errorReason ?? ''}
      className={`mx-auto w-full rounded-xl px-3 py-2 flex flex-col gap-1.5 border transition-colors ${
        isActiveTurn
          ? isPremium
            ? 'bg-ink-card border-brass-light/60 shadow-sm'
            : 'bg-ink-card border-brass/50 shadow-sm'
          : isPremium
            ? 'bg-ink-elevated/90 border-brass/30'
            : 'bg-ink-elevated/80 border-ink-border/80'
      }`}
      style={widthPx ? { maxWidth: `${widthPx}px` } : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        {/* Left: Side seal + Name + Captured pieces */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-brush text-lg font-bold flex-shrink-0 border shadow-sm ${
              isRed
                ? 'bg-[#F8ECD4] text-[#B91C1C] border-[#9C5C2E]'
                : 'bg-[#EADBBC] text-[#1A1E24] border-[#6A5233]'
            }`}
          >
            {sealChar}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-semibold text-ivory truncate">
                {isHuman
                  ? `${t('player.you')} · ${isRed ? t('player.redSide') : t('player.blackSide')}`
                  : aiLabel}
              </span>
              {isPremium && (
                <span className="px-1.5 py-0.5 rounded bg-brass/20 border border-brass/50 text-[9px] font-bold tracking-wider text-brass-light flex-shrink-0">
                  {t('premium.badge')}
                </span>
              )}
              {isPremium && pikafishStatus.phase === 'fallback' && (
                <span
                  title={
                    pikafishStatus.errorReason
                      ? `${t('premium.fallbackTooltip')} (${pikafishStatus.errorReason})`
                      : t('premium.fallbackTooltip')
                  }
                  className="px-1.5 py-0.5 rounded bg-amber/15 border border-amber/40 text-[9px] font-semibold text-amber flex-shrink-0"
                >
                  {t('premium.fallbackLabel')}
                </span>
              )}
              {!isHuman && (
                <span className="text-[11px] font-mono text-brass-dim hidden sm:inline">
                  {levelCfg.elo}
                </span>
              )}
            </div>

            {/* Captured pieces & material lead */}
            <div className="flex items-center gap-1 min-h-[18px] flex-wrap">
              {capturedPieces.slice(0, 12).map((code, idx) => {
                const info = getPieceInfo(code);
                if (!info) return null;
                const char = PIECE_CHARS[info.color]?.[info.type] || '';
                return (
                  <span
                    key={`${code}-${idx}`}
                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-brush leading-none border ${
                      info.color === Color.RED
                        ? 'bg-[#F6E9CF] text-[#B91C1C] border-[#B91C1C]/40'
                        : 'bg-[#E5D4AF] text-[#1A1E24] border-[#1A1E24]/40'
                    }`}
                  >
                    {char}
                  </span>
                );
              })}
              {materialLead > 0 && (
                <span className="text-[11px] font-mono font-semibold text-jade ml-0.5">
                  +{materialLead}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Turn / Thinking status pill */}
        <div className="flex-shrink-0">
          {isThinking ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brass/15 border border-brass/40 text-brass-light text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-brass animate-ping" />
              {isPremium && pikafishStatus.phase === 'ready'
                ? t('player.pikafishThinking')
                : t('player.aiThinking')}
            </span>
          ) : isActiveTurn ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-jade/15 border border-jade/40 text-jade text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-jade" />
              {isHuman ? t('player.yourTurn') : t('player.waiting')}
            </span>
          ) : (
            <span className="text-[11px] text-ivory-subtle font-medium px-2">
              {isPremium && pikafishStatus.phase === 'ready'
                ? t('premium.readyLabel', { threads: pikafishStatus.threads })
                : t('player.waiting')}
            </span>
          )}
        </div>
      </div>

      {/* Pikafish NNUE R2 Download / Init Progress Bar */}
      {showProgress && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between text-[11px] text-brass-light">
            <span>
              {pikafishStatus.phase === 'initializing'
                ? t('premium.initializing')
                : t('premium.downloading', { percent: pikafishStatus.percent })}
            </span>
            {pikafishStatus.totalBytes > 0 && (
              <span className="font-mono text-ivory-muted">
                {(pikafishStatus.loadedBytes / (1024 * 1024)).toFixed(1)} /{' '}
                {(pikafishStatus.totalBytes / (1024 * 1024)).toFixed(1)} MB
              </span>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-ink-hover overflow-hidden border border-brass/25">
            <div
              className="h-full bg-gradient-to-r from-brass-dim via-brass to-brass-light transition-all duration-200"
              style={{
                width: `${pikafishStatus.phase === 'initializing' ? 100 : Math.max(4, pikafishStatus.percent)}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
