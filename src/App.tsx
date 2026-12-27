import { useCallback, useEffect, useRef, useState } from 'react';
import { LandingView } from './components/LandingView';
import { RepoWorkspace } from './components/RepoWorkspace';
import { TopBar } from './components/TopBar';
import { ZipProgressToast } from './components/ZipProgressToast';
import type { ParsedRepoUrl, RepoInfo, ZipProgressState } from './shared/types';
import {
  buildArchiveDownloadUrl,
  buildCanonicalRepoUrl,
  buildFileApiUrl,
  parseRepoUrl,
} from './utils/repoUrl';
import { bundleFilesAsZip, triggerDirectDownload } from './utils/zipBundler';

const THEME_STORAGE_KEY = 'repozip_theme_v2';

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light') return false;
    if (saved === 'dark') return true;
  } catch {
    // Fallback to dark black
  }
  return true;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(loadInitialTheme);
  const [urlInput, setUrlInput] = useState('');
  const [isLoadingRepo, setIsLoadingRepo] = useState(false);
  const [isSwitchingBranch, setIsSwitchingBranch] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [repoInfo, setRepoInfo] = useState<RepoInfo | null>(null);
  const [initialSubpath, setInitialSubpath] = useState<string | undefined>(undefined);
  const [initialTargetType, setInitialTargetType] = useState<'repo' | 'tree' | 'blob' | undefined>(undefined);

  const [zipState, setZipState] = useState<ZipProgressState>({
    status: 'idle',
    label: '',
    completed: 0,
    total: 0,
    failed: 0,
  });

  const urlInputRef = useRef<HTMLInputElement>(null);
  const zipAbortRef = useRef<AbortController | null>(null);
  const repoAbortRef = useRef<AbortController | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const fetchRepo = useCallback(async (parsed: ParsedRepoUrl, isBranchSwitch = false) => {
    repoAbortRef.current?.abort();
    const controller = new AbortController();
    repoAbortRef.current = controller;

    if (isBranchSwitch) setIsSwitchingBranch(true);
    else setIsLoadingRepo(true);
    setLoadError(null);

    try {
      const params = new URLSearchParams({
        provider: parsed.provider,
        owner: parsed.owner,
        repo: parsed.repo,
      });
      if (parsed.ref) params.set('ref', parsed.ref);

      const res = await fetch(`/api/repo/info?${params.toString()}`, { signal: controller.signal });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `Could not load repository (HTTP ${res.status}).`);
      }

      const info = data as RepoInfo;
      setRepoInfo(info);
      setInitialSubpath(isBranchSwitch ? undefined : parsed.subpath);
      setInitialTargetType(isBranchSwitch ? 'repo' : parsed.targetType);

      const nextQuery = new URLSearchParams();
      nextQuery.set('repo', buildCanonicalRepoUrl(info.provider, info.owner, info.repo, info.activeRef));
      window.history.replaceState(null, '', `?${nextQuery.toString()}`);
    } catch (err) {
      if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
      setLoadError(err instanceof Error ? err.message : 'Unable to load repository. Please check the URL.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingRepo(false);
        setIsSwitchingBranch(false);
      }
    }
  }, []);

  // Restore ?repo= query param on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const repoParam = params.get('repo');
    if (repoParam) {
      const parsed = parseRepoUrl(repoParam);
      if (parsed) {
        setUrlInput(repoParam);
        fetchRepo(parsed, false);
      }
    }
  }, [fetchRepo]);

  const handleSubmitUrl = useCallback(
    (rawUrl: string) => {
      const parsed = parseRepoUrl(rawUrl);
      if (!parsed) {
        setLoadError(
          'Enter a valid repository URL from GitHub, GitLab, Codeberg, or Bitbucket (or GitHub shorthand like owner/repo).'
        );
        return;
      }
      fetchRepo(parsed, false);
    },
    [fetchRepo]
  );

  const handleGoHome = useCallback(() => {
    repoAbortRef.current?.abort();
    setRepoInfo(null);
    setInitialSubpath(undefined);
    setInitialTargetType(undefined);
    setLoadError(null);
    window.history.replaceState(null, '', window.location.pathname);
    window.setTimeout(() => urlInputRef.current?.focus(), 60);
  }, []);

  const handleSwitchBranch = useCallback(
    (nextRef: string) => {
      if (!repoInfo) return;
      fetchRepo(
        {
          provider: repoInfo.provider,
          owner: repoInfo.owner,
          repo: repoInfo.repo,
          ref: nextRef,
          targetType: 'repo',
        },
        true
      );
    },
    [repoInfo, fetchRepo]
  );

  const handleDownloadFullZip = useCallback(() => {
    if (!repoInfo) return;
    const url = buildArchiveDownloadUrl(repoInfo.provider, repoInfo.owner, repoInfo.repo, repoInfo.activeRef);
    triggerDirectDownload(url, `${repoInfo.repo}-${repoInfo.activeRef}.zip`);
  }, [repoInfo]);

  const handleDownloadSingleFile = useCallback(
    (filePath: string) => {
      if (!repoInfo) return;
      const url = buildFileApiUrl(
        repoInfo.provider,
        repoInfo.owner,
        repoInfo.repo,
        repoInfo.activeRef,
        filePath,
        'download'
      );
      triggerDirectDownload(url, filePath.split('/').pop());
    },
    [repoInfo]
  );

  const handleDownloadSelectedZip = useCallback(
    (paths: string[], label: string, stripPrefix?: string) => {
      if (!repoInfo) return;
      zipAbortRef.current?.abort();
      const controller = new AbortController();
      zipAbortRef.current = controller;

      bundleFilesAsZip({
        provider: repoInfo.provider,
        owner: repoInfo.owner,
        repo: repoInfo.repo,
        ref: repoInfo.activeRef,
        filePaths: paths,
        stripPrefix,
        zipFilename: label,
        signal: controller.signal,
        onProgress: (state) => setZipState(state),
      });
    },
    [repoInfo]
  );

  const handleCancelZip = useCallback(() => {
    zipAbortRef.current?.abort();
  }, []);

  const handleDismissZip = useCallback(() => {
    setZipState({ status: 'idle', label: '', completed: 0, total: 0, failed: 0 });
  }, []);

  const handleTopBarPrimaryAction = useCallback(() => {
    if (repoInfo) {
      handleDownloadFullZip();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      urlInputRef.current?.focus();
    }
  }, [repoInfo, handleDownloadFullZip]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-neutral-900 dark:bg-black dark:text-white">
      <TopBar
        hasRepo={Boolean(repoInfo)}
        onGoHome={handleGoHome}
        onPrimaryAction={handleTopBarPrimaryAction}
        primaryActionLabel={repoInfo ? 'Download ZIP' : 'Paste URL'}
      />

      {repoInfo ? (
        <RepoWorkspace
          repoInfo={repoInfo}
          initialSubpath={initialSubpath}
          initialTargetType={initialTargetType}
          onSwitchBranch={handleSwitchBranch}
          isSwitchingBranch={isSwitchingBranch}
          onGoHome={handleGoHome}
          onDownloadSelectedZip={handleDownloadSelectedZip}
          onDownloadSingleFile={handleDownloadSingleFile}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
        />
      ) : (
        <LandingView
          urlInputRef={urlInputRef}
          inputValue={urlInput}
          onInputChange={(val) => {
            setUrlInput(val);
            if (loadError) setLoadError(null);
          }}
          onSubmitUrl={handleSubmitUrl}
          isLoading={isLoadingRepo}
          errorMessage={loadError}
        />
      )}

      <ZipProgressToast state={zipState} onCancel={handleCancelZip} onDismiss={handleDismissZip} />
    </div>
  );
}
