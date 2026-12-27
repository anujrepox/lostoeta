import { CheckCircle2, Loader2, X, AlertCircle } from 'lucide-react';
import type { ZipProgressState } from '../shared/types';
import { formatCount } from '../utils/format';

interface ZipProgressToastProps {
  state: ZipProgressState;
  onCancel: () => void;
  onDismiss: () => void;
}

export function ZipProgressToast({ state, onCancel, onDismiss }: ZipProgressToastProps) {
  if (state.status === 'idle') return null;

  const percent =
    state.status === 'compressing'
      ? 96
      : state.status === 'done'
        ? 100
        : state.total > 0
          ? Math.round((state.completed / state.total) * 100)
          : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-neutral-950"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          {(state.status === 'fetching' || state.status === 'compressing') && (
            <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
          )}
          {state.status === 'done' && (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          )}
          {(state.status === 'error' || state.status === 'cancelled') && (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          )}

          <div className="min-w-0">
            <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-white">
              {state.label}
            </div>
            <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {state.status === 'fetching' && (
                <span className="tabular-nums">
                  Fetching {formatCount(state.completed)} / {formatCount(state.total)} files
                  {state.failed > 0 ? ` (${state.failed} skipped)` : ''}
                </span>
              )}
              {state.status === 'compressing' && <span>Compressing ZIP archive...</span>}
              {state.status === 'done' && (
                <span className="tabular-nums">
                  Downloaded {formatCount(state.total - state.failed)} files
                  {state.failed > 0 ? ` (${state.failed} failed)` : ''}
                </span>
              )}
              {state.status === 'cancelled' && <span>Download cancelled</span>}
              {state.status === 'error' && (
                <span className="text-red-600 dark:text-red-400">{state.errorMessage || 'Download failed'}</span>
              )}
            </div>
          </div>
        </div>

        {state.status === 'fetching' || state.status === 'compressing' ? (
          <button
            type="button"
            onClick={onCancel}
            className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {(state.status === 'fetching' || state.status === 'compressing' || state.status === 'done') && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full transition-all duration-150 ${
              state.status === 'done' ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
