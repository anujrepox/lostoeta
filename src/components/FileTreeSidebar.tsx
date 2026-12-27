import React from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  FolderArchive,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { formatBytes, formatCount } from '../utils/format';
import type { TreeNode } from '../utils/tree';
import { FileIcon } from './FileIcon';

interface FileTreeSidebarProps {
  filteredRoot: TreeNode;
  expandedFolders: Set<string>;
  selectedPath: string;
  selectedType: 'tree' | 'blob';
  filterQuery: string;
  onFilterChange: (q: string) => void;
  onToggleFolderExpand: (folderPath: string) => void;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSelectNode: (node: TreeNode) => void;
  onDownloadFile: (filePath: string) => void;
  onDownloadFolderZip: (folderPath: string) => void;
  filterInputRef: React.RefObject<HTMLInputElement | null>;
  totalFiles: number;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function FileTreeSidebar({
  filteredRoot,
  expandedFolders,
  selectedPath,
  selectedType,
  filterQuery,
  onFilterChange,
  onToggleFolderExpand,
  onExpandAll,
  onCollapseAll,
  onSelectNode,
  onDownloadFile,
  onDownloadFolderZip,
  filterInputRef,
  totalFiles,
  isDark,
  onToggleTheme,
}: FileTreeSidebarProps) {
  const isFiltering = filterQuery.trim().length > 0;

  const renderNode = (node: TreeNode, depth: number): React.ReactNode => {
    const paddingLeft = 10 + depth * 14;

    if (node.type === 'tree') {
      const isExpanded = isFiltering || expandedFolders.has(node.path);
      const isActive = selectedType === 'tree' && selectedPath === node.path;

      return (
        <div key={`tree:${node.path}`}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              onSelectNode(node);
              onToggleFolderExpand(node.path);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(node);
                onToggleFolderExpand(node.path);
              }
            }}
            style={{ paddingLeft }}
            className={`group flex h-10 sm:h-8 cursor-pointer items-center gap-2 pr-2.5 text-xs transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-500 ${
              isActive
                ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-neutral-900 dark:text-white'
                : 'text-slate-700 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-900/60'
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center text-neutral-500">
              {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </span>
            <FileIcon name={node.name} isFolder isOpen={isExpanded} className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{node.name}</span>
            <span className="hidden sm:inline shrink-0 font-mono text-[11px] tabular-nums text-neutral-500 group-hover:hidden">
              {node.fileCount}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownloadFolderZip(node.path);
              }}
              title={`Download ${node.name} as ZIP`}
              aria-label={`Download ${node.name} as ZIP`}
              className="inline-flex sm:hidden shrink-0 cursor-pointer rounded p-1.5 sm:p-1 text-neutral-400 transition-colors hover:bg-neutral-200 hover:text-neutral-900 sm:group-hover:inline-flex dark:hover:bg-neutral-800 dark:hover:text-white"
            >
              <FolderArchive className="h-3.5 w-3.5" />
            </button>
          </div>
          {isExpanded && node.children.map((child) => renderNode(child, depth + 1))}
        </div>
      );
    }

    const isActive = selectedType === 'blob' && selectedPath === node.path;

    return (
      <div
        key={`blob:${node.path}`}
        role="button"
        tabIndex={0}
        onClick={() => onSelectNode(node)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(node);
          }
        }}
        style={{ paddingLeft: paddingLeft + 24 }}
        className={`group flex h-10 sm:h-8 cursor-pointer items-center gap-2 pr-2.5 text-xs transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-500 ${
          isActive
            ? 'bg-blue-50 font-medium text-blue-700 dark:bg-neutral-900 dark:text-white'
            : 'text-slate-700 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-900/60'
        }`}
      >
        <FileIcon name={node.name} className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-mono text-[12px]">{node.name}</span>
        {node.size > 0 && (
          <span className="hidden sm:inline shrink-0 font-mono text-[11px] tabular-nums text-neutral-500 group-hover:hidden">
            {formatBytes(node.size)}
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDownloadFile(node.path);
          }}
          title={`Download ${node.name}`}
          aria-label={`Download ${node.name}`}
          className="inline-flex sm:hidden shrink-0 cursor-pointer rounded p-1.5 sm:p-1 text-neutral-400 transition-colors hover:bg-neutral-200 hover:text-neutral-900 sm:group-hover:inline-flex dark:hover:bg-neutral-800 dark:hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  return (
    <aside
      id="explorer-panel"
      className="flex h-full w-full flex-col border-r border-slate-200 bg-white lg:w-[300px] lg:shrink-0 dark:border-neutral-800 dark:bg-black"
    >
      {/* Search + expand/collapse controls */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 p-2.5 dark:border-neutral-800">
        <div className="relative flex min-w-0 flex-1 items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-500" />
          <input
            ref={filterInputRef}
            type="text"
            value={filterQuery}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder="Filter files..."
            aria-label="Filter repository files"
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-neutral-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-black dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-neutral-600 dark:focus:bg-black"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => onFilterChange('')}
              aria-label="Clear filter"
              className="absolute right-2 cursor-pointer text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onExpandAll}
          title="Expand all folders"
          aria-label="Expand all folders"
          className="cursor-pointer rounded p-1.5 text-neutral-500 hover:bg-slate-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-white"
        >
          <ChevronsUpDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onCollapseAll}
          title="Collapse all folders"
          aria-label="Collapse all folders"
          className="cursor-pointer rounded p-1.5 text-neutral-500 hover:bg-slate-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-white"
        >
          <ChevronsDownUp className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Scrollable tree */}
      <div className="slim-scroll min-h-0 flex-1 overflow-y-auto py-1">
        {filteredRoot.children.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-neutral-500">
            No files match <span className="font-mono text-neutral-300">"{filterQuery}"</span>
          </div>
        ) : (
          filteredRoot.children.map((child) => renderNode(child, 0))
        )}
      </div>

      {/* Subtle footer */}
      <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2 text-[11px] text-neutral-500 dark:border-neutral-800">
        <span className="tabular-nums">{formatCount(totalFiles)} files</span>
        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="cursor-pointer rounded p-1 text-neutral-500 transition-colors hover:bg-slate-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-white"
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>
    </aside>
  );
}
