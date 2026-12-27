import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Copy, Download, FileQuestion, Loader2, MoreHorizontal, WrapText } from 'lucide-react';
import type { FilePreviewResponse } from '../shared/types';
import { detectLanguage, formatBytes } from '../utils/format';
import { highlightLines } from '../utils/syntaxHighlight';
import { FileIcon } from './FileIcon';

interface FilePreviewProps {
  repoName: string;
  filePath: string;
  preview: FilePreviewResponse | null;
  isLoading: boolean;
  errorMessage: string | null;
  onNavigateFolder: (folderPath: string) => void;
  onDownloadFile: (filePath: string) => void;
}

export function FilePreview({
  repoName,
  filePath,
  preview,
  isLoading,
  errorMessage,
  onNavigateFolder,
  onDownloadFile,
}: FilePreviewProps) {
  const [copied, setCopied] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const segments = filePath.split('/');
  const fileName = segments[segments.length - 1];
  const hasTextContent = preview?.content !== null && preview?.content !== undefined;
  const langInfo = useMemo(() => detectLanguage(filePath), [filePath]);

  const highlighted = useMemo(() => {
    if (!preview?.content) return [];
    return highlightLines(preview.content, langInfo.id);
  }, [preview?.content, langInfo.id]);

  useEffect(() => {
    setMenuOpen(false);
  }, [filePath]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleCopy = async () => {
    if (!preview?.content) return;
    try {
      await navigator.clipboard.writeText(preview.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback skipped silently if blocked
    }
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-black">
      {/* Slim single-line file header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 sm:px-4 dark:border-white/[0.08] dark:bg-black">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex min-w-0 items-center gap-1 font-mono text-[13px]">
            <button
              type="button"
              onClick={() => onNavigateFolder('')}
              className="hidden shrink-0 cursor-pointer text-neutral-500 transition-colors hover:text-neutral-900 sm:inline dark:text-neutral-400 dark:hover:text-white"
            >
              {repoName}
            </button>
            {segments.map((seg, i) => {
              const segPath = segments.slice(0, i + 1).join('/');
              const isLast = i === segments.length - 1;
              return (
                <React.Fragment key={segPath}>
                  <ChevronRight
                    className="hidden h-3.5 w-3.5 shrink-0 text-neutral-400 sm:inline dark:text-neutral-600"
                    aria-hidden="true"
                  />
                  {isLast ? (
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-neutral-900 dark:text-white">
                      <FileIcon name={seg} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{seg}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateFolder(segPath)}
                      className="hidden shrink-0 cursor-pointer text-neutral-500 transition-colors hover:text-neutral-900 sm:inline dark:text-neutral-400 dark:hover:text-white"
                    >
                      {seg}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {preview && (
            <span className="hidden shrink-0 text-[11px] tabular-nums text-neutral-400 sm:inline dark:text-neutral-500">
              {formatBytes(preview.size)}
              {preview.isTruncated ? ' · 2 MB max' : ''}
            </span>
          )}
        </div>

        {/* Minimal thin actions + floating popup menu */}
        <div className="flex shrink-0 items-center gap-0.5">
          {hasTextContent && (
            <>
              <button
                type="button"
                onClick={() => setWrapLines((w) => !w)}
                aria-label="Toggle line wrap"
                className={`hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors sm:inline-flex ${
                  wrapLines
                    ? 'bg-neutral-100 text-neutral-900 dark:bg-white/[0.12] dark:text-white'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
                }`}
              >
                <WrapText className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? 'Copied' : 'Copy file'}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onDownloadFile(filePath)}
            aria-label={`Download ${fileName}`}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="More file options"
              aria-expanded={menuOpen}
              className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
                menuOpen
                  ? 'bg-neutral-100 text-neutral-900 dark:bg-white/[0.12] dark:text-white'
                  : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
              }`}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-9 z-30 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-white/[0.12] dark:bg-neutral-950 dark:shadow-black/70">
                <div className="border-b border-slate-100 px-2.5 py-2 dark:border-white/[0.08]">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-neutral-900 dark:text-neutral-200">
                    <FileIcon name={fileName} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{fileName}</span>
                  </div>
                  {segments.length > 1 && (
                    <div className="mt-1 flex flex-wrap items-center gap-0.5 font-mono text-[10px] text-neutral-500">
                      <span>{repoName}</span>
                      {segments.slice(0, -1).map((seg, i) => (
                        <React.Fragment key={segments.slice(0, i + 1).join('/')}>
                          <ChevronRight className="h-2.5 w-2.5 shrink-0 text-neutral-400 dark:text-neutral-600" aria-hidden="true" />
                          <span className="truncate">{seg}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                  {preview && (
                    <p className="mt-1 text-[11px] tabular-nums text-neutral-500 dark:text-neutral-500">
                      {formatBytes(preview.size)}
                      {preview.isTruncated ? ' · Preview truncated at 2 MB' : ''}
                    </p>
                  )}
                </div>

                <div className="mt-1 flex flex-col gap-0.5">
                  {hasTextContent && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setWrapLines((w) => !w);
                          setMenuOpen(false);
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                      >
                        <span className="inline-flex items-center gap-2">
                          <WrapText className="h-3.5 w-3.5" />
                          <span>Wrap lines</span>
                        </span>
                        {wrapLines && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          void handleCopy();
                          setMenuOpen(false);
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copied ? 'Copied' : 'Copy content'}</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onDownloadFile(filePath);
                      setMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-700 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download file</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview body */}
      <div className="slim-scroll min-h-0 flex-1 overflow-auto bg-slate-50/60 dark:bg-black">
        {isLoading && (
          <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            <span>Loading file preview...</span>
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="mx-auto max-w-md px-6 py-16 text-center">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">{errorMessage}</p>
            <button
              type="button"
              onClick={() => onDownloadFile(filePath)}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Try Direct Download</span>
            </button>
          </div>
        )}

        {!isLoading && !errorMessage && preview && (
          <>
            {preview.isImage ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center gap-4 p-8">
                <div className="max-w-full overflow-hidden rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-neutral-950">
                  <img
                    src={preview.rawUrl}
                    alt={preview.name}
                    referrerPolicy="no-referrer"
                    className="max-h-[60vh] max-w-full object-contain"
                  />
                </div>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {preview.mimeType} · {formatBytes(preview.size)}
                </span>
              </div>
            ) : preview.isBinary || preview.content === null ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 py-16 text-center">
                <FileQuestion className="h-10 w-10 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {preview.isTruncated ? 'File is too large for inline preview' : 'Binary file preview unavailable'}
                </h3>
                <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  {preview.name} ({formatBytes(preview.size)}). Download it directly to open on your device.
                </p>
                <button
                  type="button"
                  onClick={() => onDownloadFile(filePath)}
                  className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download {preview.name}</span>
                </button>
              </div>
            ) : (
              <div className="bg-white font-mono text-[12.5px] leading-6 text-slate-800 dark:bg-black dark:text-slate-200">
                <table className="w-full border-collapse">
                  <tbody>
                    {highlighted.map((tokens, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/70">
                        <td className="w-12 select-none border-r border-slate-100 px-3 text-right align-top text-[11px] tabular-nums text-slate-400 dark:border-slate-800/80 dark:text-slate-600">
                          {idx + 1}
                        </td>
                        <td
                          className={`px-4 align-top ${
                            wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                          }`}
                        >
                          {tokens.length === 0 ? ' ' : tokens}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
