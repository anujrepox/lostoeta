import JSZip from 'jszip';
import type { RepoProvider, ZipProgressState } from '../shared/types';
import { buildFileApiUrl } from './repoUrl';

export const MAX_BUNDLE_FILES = 400;

interface BundleOptions {
  provider: RepoProvider;
  owner: string;
  repo: string;
  ref: string;
  filePaths: string[];
  stripPrefix?: string;
  zipFilename: string;
  signal: AbortSignal;
  onProgress: (state: ZipProgressState) => void;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function triggerDirectDownload(url: string, fallbackName?: string): void {
  const a = document.createElement('a');
  a.href = url;
  if (fallbackName) a.download = fallbackName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function bundleFilesAsZip(options: BundleOptions): Promise<void> {
  const { provider, owner, repo, ref, filePaths, stripPrefix, zipFilename, signal, onProgress } = options;

  if (filePaths.length === 0) {
    onProgress({
      status: 'error',
      label: zipFilename,
      completed: 0,
      total: 0,
      failed: 0,
      errorMessage: 'No files selected to package.',
    });
    return;
  }

  if (filePaths.length > MAX_BUNDLE_FILES) {
    onProgress({
      status: 'error',
      label: zipFilename,
      completed: 0,
      total: filePaths.length,
      failed: 0,
      errorMessage: `Selection has ${filePaths.length} files (limit ${MAX_BUNDLE_FILES} for custom bundles). Use "Download Full ZIP" for instant streaming.`,
    });
    return;
  }

  const zip = new JSZip();
  const total = filePaths.length;
  let completed = 0;
  let failed = 0;

  onProgress({
    status: 'fetching',
    label: zipFilename,
    completed: 0,
    total,
    failed: 0,
  });

  const concurrency = Math.min(8, total);
  let cursor = 0;

  const prefixNormalized = stripPrefix ? stripPrefix.replace(/\/+$/, '') + '/' : '';

  async function worker() {
    while (cursor < total) {
      if (signal.aborted) return;
      const idx = cursor++;
      const filePath = filePaths[idx];

      try {
        const apiUrl = buildFileApiUrl(provider, owner, repo, ref, filePath, 'raw');
        const res = await fetch(apiUrl, { signal });
        if (!res.ok) {
          failed++;
        } else {
          const data = await res.arrayBuffer();
          const entryPath =
            prefixNormalized && filePath.startsWith(prefixNormalized)
              ? filePath.slice(prefixNormalized.length)
              : filePath;
          zip.file(entryPath, data);
        }
      } catch (err) {
        if (signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        failed++;
      } finally {
        completed++;
        if (!signal.aborted) {
          onProgress({
            status: 'fetching',
            label: zipFilename,
            completed,
            total,
            failed,
          });
        }
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  if (signal.aborted) {
    onProgress({
      status: 'cancelled',
      label: zipFilename,
      completed,
      total,
      failed,
    });
    return;
  }

  if (failed === total) {
    onProgress({
      status: 'error',
      label: zipFilename,
      completed,
      total,
      failed,
      errorMessage: 'Could not download the selected files. Please try again.',
    });
    return;
  }

  onProgress({
    status: 'compressing',
    label: zipFilename,
    completed,
    total,
    failed,
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  if (signal.aborted) {
    onProgress({
      status: 'cancelled',
      label: zipFilename,
      completed,
      total,
      failed,
    });
    return;
  }

  const safeZipName = zipFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
  triggerBlobDownload(blob, safeZipName.endsWith('.zip') ? safeZipName : `${safeZipName}.zip`);

  onProgress({
    status: 'done',
    label: safeZipName,
    completed,
    total,
    failed,
  });
}
