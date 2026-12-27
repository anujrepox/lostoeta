import React, { useEffect, useState } from 'react';
import { ArrowRight, Clipboard, Link2, Loader2, X, Zap } from 'lucide-react';
import { GithubMark } from './GithubMark';

const SUPPORTED_HOSTS = ['GitHub', 'GitLab', 'Codeberg', 'Bitbucket'];

const PLACEHOLDER_PHRASES = [
  'Paste a repository link',
  'Drop any GitHub URL',
  'Try a GitLab project link',
  'Enter a Codeberg repo link',
  'Paste a Bitbucket URL',
];

interface LandingViewProps {
  urlInputRef: React.RefObject<HTMLInputElement | null>;
  inputValue: string;
  onInputChange: (val: string) => void;
  onSubmitUrl: (rawUrl: string) => void;
  isLoading: boolean;
  errorMessage: string | null;
}

export function LandingView({
  urlInputRef,
  inputValue,
  onInputChange,
  onSubmitUrl,
  isLoading,
  errorMessage,
}: LandingViewProps) {
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [typedLength, setTypedLength] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'hold' | 'fading'>('typing');

  useEffect(() => {
    if (inputValue) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const currentPhrase = PLACEHOLDER_PHRASES[placeholderIndex];

    if (prefersReduced) {
      setTypedLength(currentPhrase.length);
      const timer = window.setTimeout(() => {
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_PHRASES.length);
      }, 3200);
      return () => window.clearTimeout(timer);
    }

    let timer: number;
    if (phase === 'typing') {
      if (typedLength < currentPhrase.length) {
        const delay = 44 + ((typedLength * 13) % 24);
        timer = window.setTimeout(() => setTypedLength((len) => len + 1), delay);
      } else {
        timer = window.setTimeout(() => setPhase('hold'), 40);
      }
    } else if (phase === 'hold') {
      timer = window.setTimeout(() => setPhase('fading'), 1700);
    } else {
      timer = window.setTimeout(() => {
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_PHRASES.length);
        setTypedLength(0);
        setPhase('typing');
      }, 400);
    }

    return () => window.clearTimeout(timer);
  }, [inputValue, phase, placeholderIndex, typedLength]);

  const displayedPlaceholder = PLACEHOLDER_PHRASES[placeholderIndex].slice(0, typedLength);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitUrl(inputValue);
  };

  const handlePasteClipboard = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        urlInputRef.current?.focus();
        setPasteNotice('Press Ctrl+V to paste');
        window.setTimeout(() => setPasteNotice(null), 1800);
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        onInputChange(text.trim());
        onSubmitUrl(text.trim());
      } else {
        urlInputRef.current?.focus();
        setPasteNotice('Clipboard is empty');
        window.setTimeout(() => setPasteNotice(null), 1600);
      }
    } catch {
      urlInputRef.current?.focus();
      setPasteNotice('Press Ctrl+V to paste');
      window.setTimeout(() => setPasteNotice(null), 1800);
    }
  };

  return (
    <main className="relative flex min-h-0 flex-1 w-full items-center justify-center overflow-hidden bg-white px-4 text-neutral-900 sm:px-6 dark:bg-black dark:text-white">
      {/* Subtle sweeping geometric corner arcs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-56 -left-56 h-[540px] w-[540px] rounded-full border border-neutral-200/70 sm:h-[680px] sm:w-[680px] dark:border-white/[0.06]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-52 -bottom-64 h-[520px] w-[520px] rounded-full border border-neutral-200/70 sm:h-[660px] sm:w-[660px] dark:border-white/[0.06]"
      />

      <section className="relative z-10 mx-auto flex w-full max-w-[700px] flex-col items-center text-center">
        {/* Centered GitHub mark */}
        <div className="rz-enter text-neutral-950 dark:text-white">
          <GithubMark className="h-14 w-14 sm:h-[72px] sm:w-[72px]" />
        </div>

        {/* Split-tone Lost oeta wordmark */}
        <h1 className="rz-enter rz-enter-delay-1 mt-4 text-[46px] font-bold leading-none tracking-[-0.035em] text-neutral-950 sm:mt-5 sm:text-[72px] dark:text-white">
          <span>Lost </span>
          <span className="text-neutral-400 dark:text-neutral-400">oeta</span>
        </h1>

        {/* Tagline in Roboto Mono */}
        <p className="rz-enter rz-enter-delay-1 mt-3 font-[family-name:var(--font-robo)] text-[16px] font-normal tracking-[-0.01em] text-neutral-600 sm:mt-3.5 sm:text-[21px] dark:text-neutral-400">
          Code without the clone.
        </p>

        {/* Hairline divider with centered lightning icon */}
        <div
          aria-hidden="true"
          className="rz-enter rz-enter-delay-2 my-3.5 flex w-full max-w-[280px] items-center gap-3 sm:my-4 sm:max-w-[380px]"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-neutral-300 dark:to-white/25" />
          <Zap className="h-3.5 w-3.5 shrink-0 fill-neutral-900 text-neutral-900 dark:fill-white dark:text-white" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-neutral-300 dark:to-white/25" />
        </div>

        {/* Subtitle */}
        <p className="rz-enter rz-enter-delay-2 text-[13px] text-neutral-500 sm:text-[15.5px] dark:text-neutral-400">
          Preview files, pick folders, or download as ZIP.
        </p>

        {/* Pill command bar with vertical separator and crisp white Open button */}
        <form onSubmit={handleSubmit} className="rz-enter rz-enter-delay-3 mt-7 w-full max-w-[650px] sm:mt-9">
          <div className="flex h-[54px] w-full items-center gap-2 rounded-[18px] border border-neutral-300 bg-neutral-50 pl-3.5 pr-1.5 transition-colors duration-200 focus-within:border-neutral-900 sm:h-[60px] sm:gap-2.5 sm:pl-5 sm:pr-2 dark:border-white/20 dark:bg-black/90 dark:focus-within:border-white/45">
            <Link2 className="h-4 w-4 shrink-0 text-neutral-700 sm:h-[18px] sm:w-[18px] dark:text-white" />

            <div className="relative flex h-full min-w-0 flex-1 items-center">
              {!inputValue && (
                <span
                  aria-hidden="true"
                  className={`rz-typing-phrase pointer-events-none inline-flex select-none items-center truncate text-[13.5px] text-neutral-400 sm:text-[15.5px] dark:text-neutral-400 ${
                    phase === 'fading' ? 'translate-y-[-3px] opacity-0' : 'translate-y-0 opacity-100'
                  }`}
                >
                  <span>{displayedPlaceholder}</span>
                  <span className="rz-caret ml-[2px] inline-block h-[16px] w-[1.5px] shrink-0 rounded-full bg-neutral-400 sm:h-[18px] dark:bg-neutral-400" />
                </span>
              )}
              <input
                ref={urlInputRef}
                type="text"
                value={inputValue}
                onChange={(e) => onInputChange(e.target.value)}
                aria-label="Repository URL"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="absolute inset-0 h-full w-full bg-transparent font-mono text-[13px] text-neutral-900 focus:outline-none sm:text-[14.5px] dark:text-white"
              />
            </div>

            {inputValue ? (
              <button
                type="button"
                onClick={() => {
                  onInputChange('');
                  urlInputRef.current?.focus();
                }}
                aria-label="Clear URL"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-200 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePasteClipboard}
                aria-label="Paste URL"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-neutral-200 hover:text-neutral-900 dark:text-neutral-200 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Clipboard className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            )}

            <span aria-hidden="true" className="h-6 w-px shrink-0 bg-neutral-300 dark:bg-white/20" />

            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              aria-label="Open repository"
              className="group inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-neutral-900 px-3.5 text-[13px] font-semibold text-white transition-all duration-200 hover:bg-neutral-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:cursor-not-allowed sm:h-[44px] sm:px-5 sm:text-[15px] dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Open</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={2.2}
                  />
                </>
              )}
            </button>
          </div>

          {pasteNotice && (
            <p className="rz-placeholder-swap mt-3 text-xs text-neutral-500 dark:text-neutral-400">
              {pasteNotice}
            </p>
          )}

          {errorMessage && (
            <p role="alert" className="rz-placeholder-swap mt-3 text-xs font-medium text-red-600 dark:text-red-400">
              {errorMessage}
            </p>
          )}
        </form>

        {/* Bottom host strip with crisp vertical hairline separators */}
        <div className="rz-enter rz-enter-delay-3 mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] font-normal text-neutral-500 sm:mt-10 sm:gap-x-5 sm:text-[13px] dark:text-neutral-300">
          {SUPPORTED_HOSTS.map((host, i) => (
            <React.Fragment key={host}>
              {i > 0 && <span aria-hidden="true" className="h-3.5 w-px bg-neutral-300 dark:bg-white/25" />}
              <span>{host}</span>
            </React.Fragment>
          ))}
        </div>
      </section>
    </main>
  );
}
