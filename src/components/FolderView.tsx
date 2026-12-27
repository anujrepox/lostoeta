import React from 'react';
import { ChevronRight, Download, FolderArchive, FileText } from 'lucide-react';
import { formatBytes, formatCount, getExtension } from '../utils/format';
import type { TreeNode } from '../utils/tree';
import { FileIcon } from './FileIcon';

interface FolderViewProps {
  repoName: string;
  folderNode: TreeNode;
  onNavigateFolder: (path: string) => void;
  onOpenFile: (path: string) => void;
  onDownloadFile: (path: string) => void;
  onDownloadFolderZip: (folderPath: string) => void;
}

export function FolderView({
  repoName,
  folderNode,
  onNavigateFolder,
  onOpenFile,
  onDownloadFile,
  onDownloadFolderZip,
}: FolderViewProps) {
  const isRoot = folderNode.path === '';
  const pathSegments = folderNode.path ? folderNode.path.split('/') : [];
  const readmeNode = folderNode.children.find(
    (c) => c.type === 'blob' && /^readme(\.(md|mdx|txt|rst))?$/i.test(c.name)
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header / Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-sm">
            <button
              type="button"
              onClick={() => onNavigateFolder('')}
              className={`cursor-pointer transition-colors hover:text-neutral-900 dark:hover:text-white ${
                isRoot ? 'font-semibold text-neutral-900 dark:text-white' : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {repoName}
            </button>
            {pathSegments.map((seg, i) => {
              const segPath = pathSegments.slice(0, i + 1).join('/');
              const isLast = i === pathSegments.length - 1;
              return (
                <React.Fragment key={segPath}>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-600" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => onNavigateFolder(segPath)}
                    className={`cursor-pointer transition-colors hover:text-neutral-900 dark:hover:text-white ${
                      isLast ? 'font-semibold text-neutral-900 dark:text-white' : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {seg}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-neutral-500">
            <span className="tabular-nums">{formatCount(folderNode.fileCount)} files</span>
            {folderNode.size > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatBytes(folderNode.size)}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {readmeNode && (
            <button
              type="button"
              onClick={() => onOpenFile(readmeNode.path)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-neutral-800 dark:bg-black dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>View {readmeNode.name}</span>
            </button>
          )}
          {!isRoot && (
            <button
              type="button"
              onClick={() => onDownloadFolderZip(folderNode.path)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-700 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <FolderArchive className="h-3.5 w-3.5" />
              <span>Download Folder ZIP</span>
            </button>
          )}
        </div>
      </div>

      {/* Directory Table */}
      <div className="slim-scroll min-h-0 flex-1 overflow-auto bg-slate-50 p-4 sm:p-5 dark:bg-black">
        <div className="slim-scroll overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-neutral-800 dark:bg-black">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950">
                <th className="px-4 py-2.5">Name</th>
                <th className="hidden w-28 px-3 py-2.5 sm:table-cell">Type</th>
                <th className="w-28 px-3 py-2.5 text-right">Size</th>
                <th className="w-24 px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-neutral-900">
              {!isRoot && (
                <tr className="transition-colors hover:bg-slate-50 dark:hover:bg-neutral-950">
                  <td colSpan={4} className="px-4 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        const parentPath = pathSegments.slice(0, -1).join('/');
                        onNavigateFolder(parentPath);
                      }}
                      className="cursor-pointer font-mono text-xs font-medium text-neutral-400 hover:text-white"
                    >
                      .. (parent folder)
                    </button>
                  </td>
                </tr>
              )}
              {folderNode.children.map((child) => {
                const isDir = child.type === 'tree';
                const ext = isDir ? 'Folder' : getExtension(child.name).toUpperCase() || 'File';

                return (
                  <tr
                    key={child.path}
                    className="group h-10 transition-colors hover:bg-slate-50 dark:hover:bg-neutral-950"
                  >
                    <td className="max-w-[320px] px-4">
                      <button
                        type="button"
                        onClick={() => (isDir ? onNavigateFolder(child.path) : onOpenFile(child.path))}
                        className="flex w-full cursor-pointer items-center gap-2.5 py-2 text-left text-slate-900 transition-colors hover:text-blue-600 dark:text-neutral-100 dark:hover:text-white"
                      >
                        <FileIcon name={child.name} isFolder={isDir} className="h-4 w-4 shrink-0" />
                        <span className="truncate font-mono text-[13px] font-medium">{child.name}</span>
                      </button>
                    </td>
                    <td className="hidden px-3 text-xs text-neutral-500 sm:table-cell">
                      {isDir ? `${formatCount(child.fileCount)} files` : ext}
                    </td>
                    <td className="px-3 text-right font-mono text-xs tabular-nums text-neutral-500">
                      {child.size > 0 ? formatBytes(child.size) : '—'}
                    </td>
                    <td className="px-4 text-right">
                      <button
                        type="button"
                        onClick={() => (isDir ? onDownloadFolderZip(child.path) : onDownloadFile(child.path))}
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-200 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
                      >
                        {isDir ? <FolderArchive className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                        <span className="hidden md:inline">{isDir ? 'ZIP' : 'Get'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {folderNode.children.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-sm text-neutral-500">
                    This directory is empty.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
