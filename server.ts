import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import type { RepoBranch, RepoInfo, RepoProvider, RepoTreeItem } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_PREVIEW_BYTES = 2 * 1024 * 1024; // 2 MB text preview cap
const MAX_RAW_BYTES = 50 * 1024 * 1024; // 50 MB single file stream cap
const CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 150;

const VALID_PROVIDERS = new Set<RepoProvider>(['github', 'gitlab', 'codeberg', 'bitbucket']);
const ALLOWED_MIME_IMAGES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
  'image/bmp',
  'image/svg+xml',
]);

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const repoInfoCache = new Map<string, CacheEntry<RepoInfo>>();

function getCached<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(map: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs = CACHE_TTL_MS): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) map.delete(oldestKey);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function isSafeProvider(value: unknown): value is RepoProvider {
  return typeof value === 'string' && VALID_PROVIDERS.has(value as RepoProvider);
}

function isSafeIdentifier(value: unknown, allowSlash = false): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (trimmed.includes('\0') || trimmed.includes('\\') || trimmed.includes('..')) return false;
  if (trimmed.startsWith('/') || trimmed.endsWith('/')) return false;
  const pattern = allowSlash ? /^[a-zA-Z0-9._\-\/+]+$/ : /^[a-zA-Z0-9._\-+]+$/;
  return pattern.test(trimmed);
}

function isSafeRef(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (trimmed.includes('\0') || trimmed.includes('\\') || trimmed.includes('..')) return false;
  if (trimmed.startsWith('/') || trimmed.endsWith('/')) return false;
  if (trimmed.includes('?') || trimmed.includes('#') || trimmed.includes('%')) return false;
  return /^[a-zA-Z0-9._\-\/+@]+$/.test(trimmed);
}

function isSafeRelativePath(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!value || value.length > 1000) return false;
  if (value.includes('\0') || value.includes('\\')) return false;
  if (value.startsWith('/')) return false;
  const segments = value.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') return false;
  }
  return true;
}

function sanitizeFilename(name: string): string {
  const base = path.posix.basename(name) || 'download';
  const cleaned = base.replace(/[^a-zA-Z0-9._\-() ]/g, '_').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, 180) || 'download';
}

function encodePathSegments(relPath: string): string {
  return relPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildGithubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RepoZip-WebApp/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function buildGenericHeaders(): Record<string, string> {
  return {
    Accept: 'application/json',
    'User-Agent': 'RepoZip-WebApp/1.0',
  };
}

function guessMimeType(filePath: string): string {
  const ext = path.posix.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.bmp': 'image/bmp',
    '.pdf': 'application/pdf',
    '.zip': 'application/zip',
    '.gz': 'application/gzip',
    '.tar': 'application/x-tar',
    '.wasm': 'application/wasm',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.json': 'application/json',
    '.xml': 'application/xml',
    '.html': 'text/html',
    '.htm': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.cjs': 'text/javascript',
    '.ts': 'text/plain',
    '.tsx': 'text/plain',
    '.jsx': 'text/plain',
    '.md': 'text/markdown',
    '.txt': 'text/plain',
    '.yml': 'text/yaml',
    '.yaml': 'text/yaml',
    '.toml': 'text/plain',
    '.csv': 'text/csv',
    '.sh': 'text/plain',
    '.py': 'text/plain',
    '.rs': 'text/plain',
    '.go': 'text/plain',
    '.java': 'text/plain',
    '.c': 'text/plain',
    '.cpp': 'text/plain',
    '.h': 'text/plain',
    '.sql': 'text/plain',
  };
  return map[ext] || 'application/octet-stream';
}

function isProbablyBinary(buffer: Buffer, mimeType: string): boolean {
  if (ALLOWED_MIME_IMAGES.has(mimeType)) {
    return mimeType !== 'image/svg+xml';
  }
  const binaryPrefixes = ['video/', 'audio/', 'font/'];
  if (binaryPrefixes.some((p) => mimeType.startsWith(p))) return true;
  if (
    mimeType === 'application/zip' ||
    mimeType === 'application/gzip' ||
    mimeType === 'application/x-tar' ||
    mimeType === 'application/pdf' ||
    mimeType === 'application/wasm'
  ) {
    return true;
  }
  const sampleLength = Math.min(buffer.length, 4096);
  for (let i = 0; i < sampleLength; i++) {
    if (buffer[i] === 0) return true;
  }
  return false;
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchJsonWithTimeout(url: string, headers: Record<string, string>): Promise<globalThis.Response> {
  return fetch(url, {
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: 'follow',
  });
}

async function fetchGithubRepoInfo(owner: string, repo: string, requestedRef?: string): Promise<RepoInfo> {
  const headers = buildGithubHeaders();
  const baseRepoUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const [metaRes, branchesRes] = await Promise.all([
    fetchJsonWithTimeout(baseRepoUrl, headers),
    fetchJsonWithTimeout(`${baseRepoUrl}/branches?per_page=100`, headers),
  ]);

  if (metaRes.status === 404) {
    throw new HttpError(404, `Repository "${owner}/${repo}" was not found on GitHub or is private.`);
  }
  if (metaRes.status === 403 || metaRes.status === 429) {
    const remaining = metaRes.headers.get('x-ratelimit-remaining');
    if (remaining === '0' || metaRes.status === 429) {
      const resetHeader = metaRes.headers.get('x-ratelimit-reset');
      const resetMin = resetHeader ? Math.max(1, Math.ceil((Number(resetHeader) * 1000 - Date.now()) / 60000)) : null;
      throw new HttpError(
        429,
        `GitHub API rate limit reached${resetMin ? ` (resets in ~${resetMin} min)` : ''}. Try again shortly or use a direct ZIP download.`
      );
    }
    throw new HttpError(403, `Access forbidden for GitHub repository "${owner}/${repo}".`);
  }
  if (!metaRes.ok) {
    throw new HttpError(metaRes.status, `GitHub returned HTTP ${metaRes.status} while loading repository info.`);
  }

  const meta = (await metaRes.json()) as {
    name: string;
    full_name: string;
    description: string | null;
    default_branch: string;
    stargazers_count: number;
    language: string | null;
    license: { spdx_id?: string; name?: string } | null;
    size: number;
    updated_at: string;
    html_url: string;
    private: boolean;
  };

  const defaultBranch = meta.default_branch || 'main';
  const activeRef = requestedRef || defaultBranch;

  let branches: RepoBranch[] = [];
  if (branchesRes.ok) {
    const rawBranches = (await branchesRes.json()) as Array<{ name: string }>;
    branches = rawBranches.map((b) => ({
      name: b.name,
      isDefault: b.name === defaultBranch,
    }));
  }
  if (!branches.some((b) => b.name === defaultBranch)) {
    branches.unshift({ name: defaultBranch, isDefault: true });
  }
  if (requestedRef && !branches.some((b) => b.name === requestedRef)) {
    branches.push({ name: requestedRef, isDefault: false });
  }

  const treeUrl = `${baseRepoUrl}/git/trees/${encodePathSegments(activeRef)}?recursive=1`;
  const treeRes = await fetchJsonWithTimeout(treeUrl, headers);

  if (treeRes.status === 404) {
    throw new HttpError(404, `Branch or ref "${activeRef}" was not found in "${owner}/${repo}".`);
  }
  if (treeRes.status === 403 || treeRes.status === 429) {
    throw new HttpError(429, 'GitHub API rate limit reached while loading the file tree.');
  }
  if (!treeRes.ok) {
    throw new HttpError(treeRes.status, `Failed to load repository file tree (HTTP ${treeRes.status}).`);
  }

  const treeData = (await treeRes.json()) as {
    tree: Array<{ path: string; type: string; size?: number; sha?: string }>;
    truncated?: boolean;
  };

  const items: RepoTreeItem[] = (treeData.tree || [])
    .filter((entry) => (entry.type === 'blob' || entry.type === 'tree') && isSafeRelativePath(entry.path))
    .map((entry) => ({
      path: entry.path,
      type: entry.type as 'blob' | 'tree',
      size: typeof entry.size === 'number' ? entry.size : undefined,
      sha: entry.sha,
    }));

  let fileCount = 0;
  let totalBytes = 0;
  for (const item of items) {
    if (item.type === 'blob') {
      fileCount++;
      totalBytes += item.size ?? 0;
    }
  }

  return {
    provider: 'github',
    owner,
    repo: meta.name || repo,
    fullName: meta.full_name || `${owner}/${repo}`,
    description: meta.description ?? null,
    defaultBranch,
    activeRef,
    stars: typeof meta.stargazers_count === 'number' ? meta.stargazers_count : null,
    language: meta.language ?? null,
    license: meta.license?.spdx_id && meta.license.spdx_id !== 'NOASSERTION' ? meta.license.spdx_id : meta.license?.name ?? null,
    sizeKB: typeof meta.size === 'number' ? meta.size : null,
    updatedAt: meta.updated_at ?? null,
    htmlUrl: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    isPrivate: Boolean(meta.private),
    branches,
    tree: items,
    truncated: Boolean(treeData.truncated),
    fileCount,
    totalBytes,
    fetchedAt: Date.now(),
  };
}

async function fetchGitlabRepoInfo(owner: string, repo: string, requestedRef?: string): Promise<RepoInfo> {
  const headers = buildGenericHeaders();
  const projectKey = encodeURIComponent(`${owner}/${repo}`);
  const baseUrl = `https://gitlab.com/api/v4/projects/${projectKey}`;

  const [metaRes, branchesRes] = await Promise.all([
    fetchJsonWithTimeout(baseUrl, headers),
    fetchJsonWithTimeout(`${baseUrl}/repository/branches?per_page=100`, headers),
  ]);

  if (metaRes.status === 404) {
    throw new HttpError(404, `Repository "${owner}/${repo}" was not found on GitLab or is private.`);
  }
  if (metaRes.status === 429) {
    throw new HttpError(429, 'GitLab API rate limit reached. Please try again shortly.');
  }
  if (!metaRes.ok) {
    throw new HttpError(metaRes.status, `GitLab returned HTTP ${metaRes.status}.`);
  }

  const meta = (await metaRes.json()) as {
    id: number;
    name: string;
    path_with_namespace: string;
    description: string | null;
    default_branch: string;
    star_count: number;
    last_activity_at: string;
    visibility: string;
  };

  const defaultBranch = meta.default_branch || 'main';
  const activeRef = requestedRef || defaultBranch;

  let branches: RepoBranch[] = [];
  if (branchesRes.ok) {
    const rawBranches = (await branchesRes.json()) as Array<{ name: string }>;
    branches = rawBranches.map((b) => ({ name: b.name, isDefault: b.name === defaultBranch }));
  }
  if (!branches.some((b) => b.name === defaultBranch)) {
    branches.unshift({ name: defaultBranch, isDefault: true });
  }

  const items: RepoTreeItem[] = [];
  let page = 1;
  let truncated = false;
  const maxPages = 15;

  while (page <= maxPages) {
    const treeUrl = `${baseUrl}/repository/tree?ref=${encodeURIComponent(activeRef)}&recursive=true&per_page=100&page=${page}`;
    const treeRes = await fetchJsonWithTimeout(treeUrl, headers);
    if (treeRes.status === 404) {
      throw new HttpError(404, `Branch or ref "${activeRef}" was not found in "${owner}/${repo}".`);
    }
    if (!treeRes.ok) {
      throw new HttpError(treeRes.status, `Failed to load GitLab file tree (HTTP ${treeRes.status}).`);
    }
    const pageData = (await treeRes.json()) as Array<{ path: string; type: string; id?: string }>;
    for (const entry of pageData) {
      if ((entry.type === 'blob' || entry.type === 'tree') && isSafeRelativePath(entry.path)) {
        items.push({
          path: entry.path,
          type: entry.type as 'blob' | 'tree',
          sha: entry.id,
        });
      }
    }
    const nextPage = treeRes.headers.get('x-next-page');
    if (!nextPage || pageData.length < 100) break;
    page = Number(nextPage) || page + 1;
    if (page > maxPages) truncated = true;
  }

  const fileCount = items.filter((i) => i.type === 'blob').length;

  return {
    provider: 'gitlab',
    owner,
    repo: meta.name || repo,
    fullName: meta.path_with_namespace || `${owner}/${repo}`,
    description: meta.description ?? null,
    defaultBranch,
    activeRef,
    stars: typeof meta.star_count === 'number' ? meta.star_count : null,
    language: null,
    license: null,
    sizeKB: null,
    updatedAt: meta.last_activity_at ?? null,
    htmlUrl: `https://gitlab.com/${encodePathSegments(owner)}/${encodeURIComponent(repo)}`,
    isPrivate: meta.visibility === 'private',
    branches,
    tree: items,
    truncated,
    fileCount,
    totalBytes: 0,
    fetchedAt: Date.now(),
  };
}

async function fetchCodebergRepoInfo(owner: string, repo: string, requestedRef?: string): Promise<RepoInfo> {
  const headers = buildGenericHeaders();
  const baseUrl = `https://codeberg.org/api/v1/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const [metaRes, branchesRes] = await Promise.all([
    fetchJsonWithTimeout(baseUrl, headers),
    fetchJsonWithTimeout(`${baseUrl}/branches?limit=100`, headers),
  ]);

  if (metaRes.status === 404) {
    throw new HttpError(404, `Repository "${owner}/${repo}" was not found on Codeberg or is private.`);
  }
  if (!metaRes.ok) {
    throw new HttpError(metaRes.status, `Codeberg returned HTTP ${metaRes.status}.`);
  }

  const meta = (await metaRes.json()) as {
    name: string;
    full_name: string;
    description: string | null;
    default_branch: string;
    stars_count: number;
    language: string | null;
    size: number;
    updated_at: string;
    private: boolean;
  };

  const defaultBranch = meta.default_branch || 'main';
  const activeRef = requestedRef || defaultBranch;

  let branches: RepoBranch[] = [];
  if (branchesRes.ok) {
    const rawBranches = (await branchesRes.json()) as Array<{ name: string }>;
    branches = rawBranches.map((b) => ({ name: b.name, isDefault: b.name === defaultBranch }));
  }
  if (!branches.some((b) => b.name === defaultBranch)) {
    branches.unshift({ name: defaultBranch, isDefault: true });
  }

  const treeUrl = `${baseUrl}/git/trees/${encodePathSegments(activeRef)}?recursive=true`;
  const treeRes = await fetchJsonWithTimeout(treeUrl, headers);
  if (treeRes.status === 404) {
    throw new HttpError(404, `Branch or ref "${activeRef}" was not found on Codeberg.`);
  }
  if (!treeRes.ok) {
    throw new HttpError(treeRes.status, `Failed to load Codeberg file tree (HTTP ${treeRes.status}).`);
  }

  const treeData = (await treeRes.json()) as {
    tree: Array<{ path: string; type: string; size?: number; sha?: string }>;
    truncated?: boolean;
  };

  const items: RepoTreeItem[] = (treeData.tree || [])
    .filter((e) => (e.type === 'blob' || e.type === 'tree') && isSafeRelativePath(e.path))
    .map((e) => ({
      path: e.path,
      type: e.type as 'blob' | 'tree',
      size: typeof e.size === 'number' ? e.size : undefined,
      sha: e.sha,
    }));

  let fileCount = 0;
  let totalBytes = 0;
  for (const item of items) {
    if (item.type === 'blob') {
      fileCount++;
      totalBytes += item.size ?? 0;
    }
  }

  return {
    provider: 'codeberg',
    owner,
    repo: meta.name || repo,
    fullName: meta.full_name || `${owner}/${repo}`,
    description: meta.description ?? null,
    defaultBranch,
    activeRef,
    stars: typeof meta.stars_count === 'number' ? meta.stars_count : null,
    language: meta.language ?? null,
    license: null,
    sizeKB: typeof meta.size === 'number' ? meta.size : null,
    updatedAt: meta.updated_at ?? null,
    htmlUrl: `https://codeberg.org/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    isPrivate: Boolean(meta.private),
    branches,
    tree: items,
    truncated: Boolean(treeData.truncated),
    fileCount,
    totalBytes,
    fetchedAt: Date.now(),
  };
}

async function fetchBitbucketRepoInfo(owner: string, repo: string, requestedRef?: string): Promise<RepoInfo> {
  const headers = buildGenericHeaders();
  const baseUrl = `https://api.bitbucket.org/2.0/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  const [metaRes, branchesRes] = await Promise.all([
    fetchJsonWithTimeout(baseUrl, headers),
    fetchJsonWithTimeout(`${baseUrl}/refs/branches?pagelen=100`, headers),
  ]);

  if (metaRes.status === 404) {
    throw new HttpError(404, `Repository "${owner}/${repo}" was not found on Bitbucket or is private.`);
  }
  if (!metaRes.ok) {
    throw new HttpError(metaRes.status, `Bitbucket returned HTTP ${metaRes.status}.`);
  }

  const meta = (await metaRes.json()) as {
    name: string;
    full_name: string;
    description: string | null;
    mainbranch?: { name?: string };
    language: string | null;
    size: number;
    updated_on: string;
    is_private: boolean;
  };

  const defaultBranch = meta.mainbranch?.name || 'main';
  const activeRef = requestedRef || defaultBranch;

  let branches: RepoBranch[] = [];
  if (branchesRes.ok) {
    const raw = (await branchesRes.json()) as { values?: Array<{ name: string }> };
    branches = (raw.values || []).map((b) => ({ name: b.name, isDefault: b.name === defaultBranch }));
  }
  if (!branches.some((b) => b.name === defaultBranch)) {
    branches.unshift({ name: defaultBranch, isDefault: true });
  }

  // Traverse top directories cleanly (up to max 300 entries for responsiveness)
  const items: RepoTreeItem[] = [];
  let truncated = false;
  const maxRequests = 12;
  let requests = 0;

  async function walkDir(dirPath: string): Promise<void> {
    if (requests >= maxRequests) {
      truncated = true;
      return;
    }
    requests++;
    const encodedDir = dirPath ? encodePathSegments(dirPath) + '/' : '';
    const listUrl = `${baseUrl}/src/${encodePathSegments(activeRef)}/${encodedDir}?pagelen=100`;
    const res = await fetchJsonWithTimeout(listUrl, headers);
    if (!res.ok) return;
    const data = (await res.json()) as {
      values?: Array<{ path: string; type: string; size?: number }>;
      next?: string;
    };
    const subdirs: string[] = [];
    for (const entry of data.values || []) {
      if (!isSafeRelativePath(entry.path)) continue;
      if (entry.type === 'commit_directory') {
        items.push({ path: entry.path, type: 'tree' });
        subdirs.push(entry.path);
      } else if (entry.type === 'commit_file') {
        items.push({ path: entry.path, type: 'blob', size: entry.size });
      }
    }
    if (data.next) truncated = true;
    for (const dir of subdirs) {
      if (requests >= maxRequests) {
        truncated = true;
        break;
      }
      await walkDir(dir);
    }
  }

  await walkDir('');

  let fileCount = 0;
  let totalBytes = 0;
  for (const item of items) {
    if (item.type === 'blob') {
      fileCount++;
      totalBytes += item.size ?? 0;
    }
  }

  return {
    provider: 'bitbucket',
    owner,
    repo: meta.name || repo,
    fullName: meta.full_name || `${owner}/${repo}`,
    description: meta.description ?? null,
    defaultBranch,
    activeRef,
    stars: null,
    language: meta.language ?? null,
    license: null,
    sizeKB: typeof meta.size === 'number' ? Math.round(meta.size / 1024) : null,
    updatedAt: meta.updated_on ?? null,
    htmlUrl: `https://bitbucket.org/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    isPrivate: Boolean(meta.is_private),
    branches,
    tree: items,
    truncated,
    fileCount,
    totalBytes,
    fetchedAt: Date.now(),
  };
}

function getRawUpstreamUrl(provider: RepoProvider, owner: string, repo: string, ref: string, filePath: string): string {
  const safePath = encodePathSegments(filePath);
  const safeRef = encodePathSegments(ref);
  switch (provider) {
    case 'github':
      return `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${safeRef}/${safePath}`;
    case 'gitlab':
      return `https://gitlab.com/${encodePathSegments(owner)}/${encodeURIComponent(repo)}/-/raw/${safeRef}/${safePath}`;
    case 'codeberg':
      return `https://codeberg.org/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/raw/branch/${safeRef}/${safePath}`;
    case 'bitbucket':
      return `https://bitbucket.org/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/raw/${safeRef}/${safePath}`;
  }
}

function getArchiveUpstreamUrl(provider: RepoProvider, owner: string, repo: string, ref: string): string {
  const safeRef = encodePathSegments(ref);
  switch (provider) {
    case 'github':
      return `https://codeload.github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/zip/${safeRef}`;
    case 'gitlab':
      return `https://gitlab.com/api/v4/projects/${encodeURIComponent(`${owner}/${repo}`)}/repository/archive.zip?sha=${encodeURIComponent(ref)}`;
    case 'codeberg':
      return `https://codeberg.org/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/archive/${safeRef}.zip`;
    case 'bitbucket':
      return `https://bitbucket.org/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/get/${safeRef}.zip`;
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// GET /api/repo/info
app.get('/api/repo/info', async (req: Request, res: Response) => {
  try {
    const provider = req.query.provider;
    const owner = req.query.owner;
    const repo = req.query.repo;
    const refParam = req.query.ref;

    if (!isSafeProvider(provider)) {
      res.status(400).json({ error: 'Unsupported repository host. Use GitHub, GitLab, Codeberg, or Bitbucket.' });
      return;
    }
    const allowOwnerSlash = provider === 'gitlab';
    if (!isSafeIdentifier(owner, allowOwnerSlash) || !isSafeIdentifier(repo, false)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }
    const requestedRef = refParam !== undefined && refParam !== '' ? String(refParam).trim() : undefined;
    if (requestedRef && !isSafeRef(requestedRef)) {
      res.status(400).json({ error: 'Invalid branch or ref name.' });
      return;
    }

    const cacheKey = `${provider}:${owner}:${repo}:${requestedRef || '__default__'}`;
    const cached = getCached(repoInfoCache, cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'private, max-age=30');
      res.json(cached);
      return;
    }

    let info: RepoInfo;
    if (provider === 'github') {
      info = await fetchGithubRepoInfo(owner.trim(), repo.trim(), requestedRef);
    } else if (provider === 'gitlab') {
      info = await fetchGitlabRepoInfo(owner.trim(), repo.trim(), requestedRef);
    } else if (provider === 'codeberg') {
      info = await fetchCodebergRepoInfo(owner.trim(), repo.trim(), requestedRef);
    } else {
      info = await fetchBitbucketRepoInfo(owner.trim(), repo.trim(), requestedRef);
    }

    setCached(repoInfoCache, cacheKey, info);
    res.setHeader('Cache-Control', 'private, max-age=30');
    res.json(info);
  } catch (err) {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      res.status(504).json({ error: 'The upstream repository host timed out. Please try again.' });
      return;
    }
    res.status(500).json({ error: 'Unable to load repository details. Please verify the URL and try again.' });
  }
});

// GET /api/repo/file (preview JSON, raw stream for images/bundler, or forced attachment download)
app.get('/api/repo/file', async (req: Request, res: Response) => {
  try {
    const provider = req.query.provider;
    const owner = req.query.owner;
    const repo = req.query.repo;
    const ref = req.query.ref;
    const filePath = req.query.path;
    const download = req.query.download === '1';
    const raw = req.query.raw === '1';

    if (!isSafeProvider(provider)) {
      res.status(400).json({ error: 'Unsupported repository host.' });
      return;
    }
    if (!isSafeIdentifier(owner, provider === 'gitlab') || !isSafeIdentifier(repo, false)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }
    if (!isSafeRef(ref)) {
      res.status(400).json({ error: 'Invalid branch or ref name.' });
      return;
    }
    if (!isSafeRelativePath(filePath)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }

    const upstreamUrl = getRawUpstreamUrl(provider, owner.trim(), repo.trim(), ref.trim(), filePath);
    const upstreamHeaders: Record<string, string> = { 'User-Agent': 'RepoZip-WebApp/1.0' };
    if (provider === 'github' && process.env.GITHUB_TOKEN?.trim()) {
      upstreamHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    }

    const upstreamRes = await fetch(upstreamUrl, {
      headers: upstreamHeaders,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: 'follow',
    });

    if (upstreamRes.status === 404) {
      res.status(404).json({ error: 'File not found in this repository.' });
      return;
    }
    if (!upstreamRes.ok) {
      res.status(upstreamRes.status).json({ error: `Upstream returned HTTP ${upstreamRes.status}.` });
      return;
    }

    const contentLengthHeader = upstreamRes.headers.get('content-length');
    const declaredSize = contentLengthHeader ? Number(contentLengthHeader) : 0;
    const mimeType = guessMimeType(filePath);
    const safeName = sanitizeFilename(filePath);

    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Direct attachment download or raw byte stream (used by JSZip bundler & safe image preview)
    if (download || raw) {
      if (declaredSize > MAX_RAW_BYTES) {
        res.status(413).json({ error: 'File exceeds the 50 MB single-file proxy limit.' });
        return;
      }
      if (download) {
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
        res.setHeader('Content-Type', 'application/octet-stream');
      } else {
        // Sandboxed CSP ensures uploaded/repo SVGs or HTML cannot execute scripts if viewed directly
        res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; img-src 'self' data:;");
        res.setHeader('Content-Type', ALLOWED_MIME_IMAGES.has(mimeType) ? mimeType : 'application/octet-stream');
        res.setHeader('Cache-Control', 'private, max-age=300');
      }
      if (declaredSize > 0) {
        res.setHeader('Content-Length', String(declaredSize));
      }
      if (!upstreamRes.body) {
        res.end();
        return;
      }
      const nodeStream = Readable.fromWeb(upstreamRes.body as unknown as import('stream/web').ReadableStream);
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).json({ error: 'Stream interrupted while downloading file.' });
        } else {
          res.destroy();
        }
      });
      nodeStream.pipe(res);
      return;
    }

    // Inline JSON preview mode
    const queryBase = new URLSearchParams({
      provider,
      owner: owner.trim(),
      repo: repo.trim(),
      ref: ref.trim(),
      path: filePath,
    }).toString();

    const downloadUrl = `/api/repo/file?${queryBase}&download=1`;
    const rawUrl = `/api/repo/file?${queryBase}&raw=1`;

    const isImage = ALLOWED_MIME_IMAGES.has(mimeType);
    if (isImage && mimeType !== 'image/svg+xml') {
      res.setHeader('Cache-Control', 'private, max-age=120');
      res.json({
        path: filePath,
        name: path.posix.basename(filePath),
        size: declaredSize,
        mimeType,
        isBinary: true,
        isImage: true,
        isTruncated: false,
        content: null,
        lineCount: 0,
        downloadUrl,
        rawUrl,
      });
      return;
    }

    if (declaredSize > MAX_PREVIEW_BYTES) {
      res.json({
        path: filePath,
        name: path.posix.basename(filePath),
        size: declaredSize,
        mimeType,
        isBinary: mimeType === 'application/octet-stream',
        isImage: isImage,
        isTruncated: true,
        content: null,
        lineCount: 0,
        downloadUrl,
        rawUrl,
      });
      return;
    }

    const arrayBuf = await upstreamRes.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    const actualSize = buf.byteLength;
    const binary = isProbablyBinary(buf, mimeType);

    if (binary) {
      res.setHeader('Cache-Control', 'private, max-age=120');
      res.json({
        path: filePath,
        name: path.posix.basename(filePath),
        size: actualSize,
        mimeType,
        isBinary: true,
        isImage,
        isTruncated: false,
        content: null,
        lineCount: 0,
        downloadUrl,
        rawUrl,
      });
      return;
    }

    const truncated = actualSize > MAX_PREVIEW_BYTES;
    const sliceBuf = truncated ? buf.subarray(0, MAX_PREVIEW_BYTES) : buf;
    const content = sliceBuf.toString('utf8');
    const lineCount = content.length === 0 ? 0 : content.split('\n').length;

    res.setHeader('Cache-Control', 'private, max-age=120');
    res.json({
      path: filePath,
      name: path.posix.basename(filePath),
      size: actualSize,
      mimeType,
      isBinary: false,
      isImage,
      isTruncated: truncated,
      content,
      lineCount,
      downloadUrl,
      rawUrl,
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      res.status(504).json({ error: 'File request timed out.' });
      return;
    }
    res.status(500).json({ error: 'Unable to fetch file.' });
  }
});

// GET /api/repo/archive (streams full official repo ZIP directly from CDN)
app.get('/api/repo/archive', async (req: Request, res: Response) => {
  try {
    const provider = req.query.provider;
    const owner = req.query.owner;
    const repo = req.query.repo;
    const ref = req.query.ref;

    if (!isSafeProvider(provider)) {
      res.status(400).json({ error: 'Unsupported repository host.' });
      return;
    }
    if (!isSafeIdentifier(owner, provider === 'gitlab') || !isSafeIdentifier(repo, false)) {
      res.status(400).json({ error: 'Invalid repository owner or name.' });
      return;
    }
    if (!isSafeRef(ref)) {
      res.status(400).json({ error: 'Invalid branch or ref name.' });
      return;
    }

    const archiveUrl = getArchiveUpstreamUrl(provider, owner.trim(), repo.trim(), ref.trim());
    const headers: Record<string, string> = { 'User-Agent': 'RepoZip-WebApp/1.0' };
    if (provider === 'github' && process.env.GITHUB_TOKEN?.trim()) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
    }

    const upstreamRes = await fetch(archiveUrl, {
      headers,
      signal: AbortSignal.timeout(60_000),
      redirect: 'follow',
    });

    if (upstreamRes.status === 404) {
      res.status(404).json({ error: 'Archive not found for this repository or branch.' });
      return;
    }
    if (!upstreamRes.ok) {
      res.status(upstreamRes.status).json({ error: `Failed to download archive (HTTP ${upstreamRes.status}).` });
      return;
    }

    const zipName = sanitizeFilename(`${repo.trim()}-${ref.trim().replace(/\//g, '-')}.zip`);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const contentLen = upstreamRes.headers.get('content-length');
    if (contentLen) {
      res.setHeader('Content-Length', contentLen);
    }

    if (!upstreamRes.body) {
      res.end();
      return;
    }
    const nodeStream = Readable.fromWeb(upstreamRes.body as unknown as import('stream/web').ReadableStream);
    nodeStream.on('error', () => {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Archive stream was interrupted.' });
      } else {
        res.destroy();
      }
    });
    nodeStream.pipe(res);
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      res.status(504).json({ error: 'Archive download timed out.' });
      return;
    }
    res.status(500).json({ error: 'Unable to stream repository archive.' });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RepoZip server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
