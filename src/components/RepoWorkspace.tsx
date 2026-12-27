import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  GitBranch,
  Loader2,
} from 'lucide-react';
import type { FilePreviewResponse, RepoInfo } from '../shared/types';
import { formatBytes, formatCompactNumber, formatCount } from '../utils/format';
import { buildFileApiUrl, getProviderLabel, isSafeExternalUrl } from '../utils/repoUrl';
import { buildDirectoryTree, filterTreeNodes, getAncestorFolders } from '../utils/tree';
import { FilePreview } from './FilePreview';
import { FileTreeSidebar } from './FileTreeSidebar';
import { FolderView } from './FolderView';

interface RepoWorkspaceProps {
  repoInfo: RepoInfo;
  initialSubpath?: string;
  initialTargetType?: 'repo' | 'tree' | 'blob';
  onSwitchBranch: (ref: string) => void;
  isSwitchingBranch: boolean;
  onGoHome: () => void;
  onDownloadSelectedZip: (paths: string[], label: string, stripPrefix?: string) => void;
  onDownloadSingleFile: (filePath: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function RepoWorkspace({
  repoInfo,
  initialSubpath,
  initialTargetType,
  onSwitchBranch,
  isSwitchingBranch,
  onGoHome,
  onDownloadSelectedZip,
  onDownloadSingleFile,
  isDark,
  onToggleTheme,
}: RepoWorkspaceProps) {
  const treeData = useMemo(() => buildDirectoryTree(repoInfo.tree), [repoInfo.tree]);

  const [filterQuery, setFilterQuery] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => new Set());
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [selectedType, setSelectedType] = useState<'tree' | 'blob'>('tree');
  const [mobileTab, setMobileTab] = useState<'files' | 'preview'>('files');

  const [filePreview, setFilePreview] = useState<FilePreviewResponse | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const filterInputRef = useRef<HTMLInputElement>(null);

  // Initialize selection and expanded folders whenever repo/branch changes
  useEffect(() => {
    setFilterQuery('');

    const target = initialSubpath || '';
    const existing = treeData.nodeMap.get(target);

    if (existing) {
      setSelectedPath(existing.path);
      setSelectedType(existing.type);
      const ancestors = getAncestorFolders(existing.path);
      if (existing.type === 'tree' && existing.path) {
        ancestors.push(existing.path);
      }
      setExpandedFolders(new Set(ancestors));
      if (existing.type === 'blob') setMobileTab('preview');
    } else if (initialTargetType === 'blob' && target) {
      setSelectedPath('');
      setSelectedType('tree');
      setExpandedFolders(new Set());
    } else {
      setSelectedPath('');
      setSelectedType('tree');
      const initExpanded = new Set<string>();
      if (treeData.root.children.length === 1 && treeData.root.children[0].type === 'tree') {
        initExpanded.add(treeData.root.children[0].path);
      }
      setExpandedFolders(initExpanded);
    }
  }, [repoInfo.fullName, repoInfo.activeRef, initialSubpath, initialTargetType, treeData]);

  // Keyboard shortcut: "/" focuses file search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/') return;
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;
      e.preventDefault();
      filterInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load file preview whenever a blob is selected
  useEffect(() => {
    if (selectedType !== 'blob' || !selectedPath) {
      setFilePreview(null);
      setFileError(null);
      setIsLoadingFile(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingFile(true);
    setFileError(null);

    const previewUrl = buildFileApiUrl(
      repoInfo.provider,
      repoInfo.owner,
      repoInfo.repo,
      repoInfo.activeRef,
      selectedPath,
      'preview'
    );

    fetch(previewUrl, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Failed to load file (HTTP ${res.status}).`);
        }
        return data as FilePreviewResponse;
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setFilePreview(data);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
        setFileError(err instanceof Error ? err.message : 'Unable to preview this file.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingFile(false);
        }
      });

    return () => controller.abort();
  }, [repoInfo.provider, repoInfo.owner, repoInfo.repo, repoInfo.activeRef, selectedPath, selectedType]);

  const filteredRoot = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return treeData.root;
    return filterTreeNodes(treeData.root, q) || { ...treeData.root, children: [] };
  }, [treeData.root, filterQuery]);

  const currentFolderNode = useMemo(() => {
    if (selectedType === 'tree') {
      return treeData.nodeMap.get(selectedPath) || treeData.root;
    }
    return treeData.root;
  }, [treeData, selectedPath, selectedType]);

  const handleToggleFolderExpand = (folderPath: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  };

  const handleExpandAll = () => {
    const allDirs = new Set<string>();
    for (const [key, node] of treeData.nodeMap.entries()) {
      if (key && node.type === 'tree') allDirs.add(key);
    }
    setExpandedFolders(allDirs);
  };

  const handleCollapseAll = () => {
    setExpandedFolders(new Set());
  };

  const handleNavigateFolder = (folderPath: string) => {
    setSelectedPath(folderPath);
    setSelectedType('tree');
    if (folderPath) {
      setExpandedFolders((prev) => {
        const next = new Set(prev);
        for (const anc of getAncestorFolders(folderPath)) next.add(anc);
        next.add(folderPath);
        return next;
      });
    }
    setMobileTab('preview');
  };

  const handleOpenFile = (filePath: string) => {
    setSelectedPath(filePath);
    setSelectedType('blob');
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      for (const anc of getAncestorFolders(filePath)) next.add(anc);
      return next;
    });
    setMobileTab('preview');
  };

  const handleDownloadFolderZip = (folderPath: string) => {
    const files = treeData.folderFilesMap.get(folderPath) || [];
    const folderLabel = folderPath ? folderPath.split('/').pop() || 'folder' : repoInfo.repo;
    onDownloadSelectedZip(files, `${repoInfo.repo}-${folderLabel}.zip`, folderPath);
  };

  const safeExternalHref = isSafeExternalUrl(repoInfo.htmlUrl) ? repoInfo.htmlUrl : '#';

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-slate-50 dark:bg-black">
      {/* Repository Context Toolbar */}
      <div className="border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              onClick={onGoHome}
              title="Back to URL input"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-500 transition-colors hover:bg-slate-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-mono text-sm font-semibold text-neutral-900 dark:text-white">
                {repoInfo.fullName}
              </span>
              <a
                href={safeExternalHref}
                target="_blank"
                rel="noopener noreferrer"
                title={`Open on ${getProviderLabel(repoInfo.provider)}`}
                aria-label={`Open ${repoInfo.fullName} on ${getProviderLabel(repoInfo.provider)}`}
                className="shrink-0 text-neutral-500 transition-colors hover:text-neutral-900 dark:hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="relative inline-flex items-center">
              <GitBranch className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-neutral-500" />
              <select
                value={repoInfo.activeRef}
                disabled={isSwitchingBranch}
                onChange={(e) => onSwitchBranch(e.target.value)}
                aria-label="Select branch"
                className="h-7 cursor-pointer rounded-md border border-slate-200 bg-slate-50 pl-7 pr-6 font-mono text-xs text-slate-700 focus:border-neutral-500 focus:outline-none disabled:opacity-60 dark:border-neutral-800 dark:bg-black dark:text-neutral-200"
              >
                {repoInfo.branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              {isSwitchingBranch && <Loader2 className="ml-1.5 h-3.5 w-3.5 animate-spin text-neutral-400" />}
            </div>

            <div className="hidden items-center gap-2 text-xs text-neutral-500 xl:flex">
              <span>{getProviderLabel(repoInfo.provider)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatCount(repoInfo.fileCount)} files</span>
              {repoInfo.totalBytes > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatBytes(repoInfo.totalBytes)}</span>
                </>
              )}
              {repoInfo.stars !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatCompactNumber(repoInfo.stars)} stars</span>
                </>
              )}
              {repoInfo.license && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{repoInfo.license}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {repoInfo.truncated && (
          <div className="mx-auto mt-2 flex max-w-[1440px] items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              This repository is very large, so only the first set of files is shown in the tree. Download the full ZIP to get everything.
            </span>
          </div>
        )}
      </div>

      {/* Mobile Tab Switcher */}
      <div className="flex border-b border-slate-200 bg-white lg:hidden dark:border-neutral-800 dark:bg-neutral-950">
        <button
          type="button"
          onClick={() => setMobileTab('files')}
          className={`flex-1 cursor-pointer border-b-2 py-2.5 text-xs font-semibold transition-colors ${
            mobileTab === 'files'
              ? 'border-neutral-900 text-neutral-900 dark:border-white dark:text-white'
              : 'border-transparent text-neutral-500'
          }`}
        >
          Files ({formatCount(repoInfo.fileCount)})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={`flex-1 cursor-pointer border-b-2 py-2.5 text-xs font-semibold transition-colors ${
            mobileTab === 'preview'
              ? 'border-neutral-900 text-neutral-900 dark:border-white dark:text-white'
              : 'border-transparent text-neutral-500'
          }`}
        >
          {selectedType === 'blob' ? 'File Preview' : 'Folder View'}
        </button>
      </div>

      {/* 2-Pane Split Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className={`${mobileTab === 'files' ? 'flex' : 'hidden'} h-full w-full lg:flex lg:w-auto`}>
          <FileTreeSidebar
            filteredRoot={filteredRoot}
            expandedFolders={expandedFolders}
            selectedPath={selectedPath}
            selectedType={selectedType}
            filterQuery={filterQuery}
            onFilterChange={setFilterQuery}
            onToggleFolderExpand={handleToggleFolderExpand}
            onExpandAll={handleExpandAll}
            onCollapseAll={handleCollapseAll}
            onSelectNode={(node) => {
              if (node.type === 'blob') handleOpenFile(node.path);
              else {
                setSelectedPath(node.path);
                setSelectedType('tree');
              }
            }}
            onDownloadFile={onDownloadSingleFile}
            onDownloadFolderZip={handleDownloadFolderZip}
            filterInputRef={filterInputRef}
            totalFiles={repoInfo.fileCount}
            isDark={isDark}
            onToggleTheme={onToggleTheme}
          />
        </div>

        <main
          id="preview-panel"
          className={`${mobileTab === 'preview' ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col overflow-hidden lg:flex`}
        >
          {selectedType === 'blob' && selectedPath ? (
            <FilePreview
              repoName={repoInfo.repo}
              filePath={selectedPath}
              preview={filePreview}
              isLoading={isLoadingFile}
              errorMessage={fileError}
              onNavigateFolder={handleNavigateFolder}
              onDownloadFile={onDownloadSingleFile}
            />
          ) : (
            <FolderView
              repoName={repoInfo.repo}
              folderNode={currentFolderNode}
              onNavigateFolder={handleNavigateFolder}
              onOpenFile={handleOpenFile}
              onDownloadFile={onDownloadSingleFile}
              onDownloadFolderZip={handleDownloadFolderZip}
            />
          )}
        </main>
      </div>
    </div>
  );
}
