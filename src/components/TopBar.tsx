import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  hasRepo: boolean;
  onGoHome: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
}

export function TopBar({ hasRepo, onGoHome, onPrimaryAction, primaryActionLabel }: TopBarProps) {
  return (
    <header className="shrink-0 z-30 h-16 sm:h-[68px] border-b border-neutral-200 bg-white/95 backdrop-blur-md dark:border-white/[0.08] dark:bg-black/95">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex cursor-pointer items-center gap-3 whitespace-nowrap shrink-0 rounded-md font-[family-name:var(--font-robo)] text-[20px] sm:text-[22px] font-bold tracking-[-0.03em] text-neutral-950 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 dark:text-white"
        >
          <BrandLogo className="h-8 w-8 sm:h-[34px] sm:w-[34px] shrink-0" />
          <span>
            <span className="[-webkit-text-stroke:0.55px_currentColor]">Lost</span>{' '}
            <span className="text-neutral-500 [-webkit-text-stroke:0.55px_currentColor] dark:text-neutral-400">
              oeta
            </span>
          </span>
        </button>

        {hasRepo && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            {primaryActionLabel}
          </button>
        )}
      </div>
    </header>
  );
}
