export type RepoProvider = 'github' | 'gitlab' | 'codeberg' | 'bitbucket';

export interface ParsedRepoUrl {
  provider: RepoProvider;
  owner: string;
  repo: string;
  ref?: string;
  subpath?: string;
  targetType?: 'repo' | 'tree' | 'blob';
}

export interface RepoTreeItem {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
  sha?: string;
}

export interface RepoBranch {
  name: string;
  isDefault: boolean;
}

export interface RepoInfo {
  provider: RepoProvider;
  owner: string;
  repo: string;
  fullName: string;
  description: string | null;
  defaultBranch: string;
  activeRef: string;
  stars: number | null;
  language: string | null;
  license: string | null;
  sizeKB: number | null;
  updatedAt: string | null;
  htmlUrl: string;
  isPrivate: boolean;
  branches: RepoBranch[];
  tree: RepoTreeItem[];
  truncated: boolean;
  fileCount: number;
  totalBytes: number;
  fetchedAt: number;
}

export interface FilePreviewResponse {
  path: string;
  name: string;
  size: number;
  mimeType: string;
  isBinary: boolean;
  isImage: boolean;
  isTruncated: boolean;
  content: string | null;
  lineCount: number;
  downloadUrl: string;
  rawUrl: string;
}

export interface RecentRepo {
  id: string;
  provider: RepoProvider;
  owner: string;
  repo: string;
  ref?: string;
  description?: string | null;
  fileCount?: number;
  visitedAt: number;
}

export interface ZipProgressState {
  status: 'idle' | 'fetching' | 'compressing' | 'done' | 'error' | 'cancelled';
  label: string;
  completed: number;
  total: number;
  failed: number;
  errorMessage?: string;
}
