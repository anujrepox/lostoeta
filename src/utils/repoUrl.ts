import type { ParsedRepoUrl, RepoProvider } from '../shared/types';

function cleanRepoName(name: string): string {
  return name.replace(/\.git$/i, '').trim();
}

export function parseRepoUrl(rawInput: string): ParsedRepoUrl | null {
  const input = rawInput.trim();
  if (!input) return null;

  // Shorthand support: owner/repo (defaults to GitHub)
  if (/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(input)) {
    const [owner, repo] = input.split('/');
    return {
      provider: 'github',
      owner,
      repo: cleanRepoName(repo),
      targetType: 'repo',
    };
  }

  let normalized = input;
  if (
    /^(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org|www\.github\.com|www\.gitlab\.com|www\.bitbucket\.org)\//i.test(
      normalized
    )
  ) {
    normalized = `https://${normalized}`;
  }

  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const parts = url.pathname
    .split('/')
    .map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    })
    .filter(Boolean);

  if (parts.length < 2) return null;

  // GitHub
  if (host === 'github.com') {
    const owner = parts[0];
    const repo = cleanRepoName(parts[1]);
    if (!owner || !repo) return null;

    if ((parts[2] === 'tree' || parts[2] === 'blob') && parts.length >= 4) {
      const targetType = parts[2];
      const ref = parts[3];
      const subpath = parts.slice(4).join('/') || undefined;
      return { provider: 'github', owner, repo, ref, subpath, targetType };
    }

    return { provider: 'github', owner, repo, targetType: 'repo' };
  }

  // GitLab (supports nested groups like gitlab.com/group/sub/repo/-/tree/main/src)
  if (host === 'gitlab.com') {
    const dashIndex = parts.indexOf('-');
    if (dashIndex >= 2) {
      const repoPath = parts.slice(0, dashIndex);
      const repo = cleanRepoName(repoPath[repoPath.length - 1]);
      const owner = repoPath.slice(0, -1).join('/');
      if (!owner || !repo) return null;

      const action = parts[dashIndex + 1];
      if ((action === 'tree' || action === 'blob') && parts.length > dashIndex + 2) {
        const ref = parts[dashIndex + 2];
        const subpath = parts.slice(dashIndex + 3).join('/') || undefined;
        return {
          provider: 'gitlab',
          owner,
          repo,
          ref,
          subpath,
          targetType: action === 'blob' ? 'blob' : 'tree',
        };
      }
      return { provider: 'gitlab', owner, repo, targetType: 'repo' };
    }

    const repo = cleanRepoName(parts[parts.length - 1]);
    const owner = parts.slice(0, -1).join('/');
    if (!owner || !repo) return null;
    return { provider: 'gitlab', owner, repo, targetType: 'repo' };
  }

  // Codeberg
  if (host === 'codeberg.org') {
    const owner = parts[0];
    const repo = cleanRepoName(parts[1]);
    if (!owner || !repo) return null;

    if (parts[2] === 'src' && parts[3] === 'branch' && parts.length >= 5) {
      const ref = parts[4];
      const subpath = parts.slice(5).join('/') || undefined;
      return { provider: 'codeberg', owner, repo, ref, subpath, targetType: subpath ? 'tree' : 'repo' };
    }

    return { provider: 'codeberg', owner, repo, targetType: 'repo' };
  }

  // Bitbucket
  if (host === 'bitbucket.org') {
    const owner = parts[0];
    const repo = cleanRepoName(parts[1]);
    if (!owner || !repo) return null;

    if (parts[2] === 'src' && parts.length >= 4) {
      const ref = parts[3];
      const subpath = parts.slice(4).join('/') || undefined;
      return { provider: 'bitbucket', owner, repo, ref, subpath, targetType: subpath ? 'tree' : 'repo' };
    }

    return { provider: 'bitbucket', owner, repo, targetType: 'repo' };
  }

  return null;
}

export function getProviderLabel(provider: RepoProvider): string {
  switch (provider) {
    case 'github':
      return 'GitHub';
    case 'gitlab':
      return 'GitLab';
    case 'codeberg':
      return 'Codeberg';
    case 'bitbucket':
      return 'Bitbucket';
  }
}

export function buildArchiveDownloadUrl(provider: RepoProvider, owner: string, repo: string, ref: string): string {
  const params = new URLSearchParams({ provider, owner, repo, ref });
  return `/api/repo/archive?${params.toString()}`;
}

export function buildFileApiUrl(
  provider: RepoProvider,
  owner: string,
  repo: string,
  ref: string,
  filePath: string,
  mode: 'preview' | 'raw' | 'download' = 'preview'
): string {
  const params = new URLSearchParams({ provider, owner, repo, ref, path: filePath });
  if (mode === 'raw') params.set('raw', '1');
  if (mode === 'download') params.set('download', '1');
  return `/api/repo/file?${params.toString()}`;
}

export function buildCanonicalRepoUrl(provider: RepoProvider, owner: string, repo: string, ref?: string): string {
  switch (provider) {
    case 'github':
      return ref
        ? `https://github.com/${owner}/${repo}/tree/${encodeURIComponent(ref)}`
        : `https://github.com/${owner}/${repo}`;
    case 'gitlab':
      return ref
        ? `https://gitlab.com/${owner}/${repo}/-/tree/${encodeURIComponent(ref)}`
        : `https://gitlab.com/${owner}/${repo}`;
    case 'codeberg':
      return ref
        ? `https://codeberg.org/${owner}/${repo}/src/branch/${encodeURIComponent(ref)}`
        : `https://codeberg.org/${owner}/${repo}`;
    case 'bitbucket':
      return ref
        ? `https://bitbucket.org/${owner}/${repo}/src/${encodeURIComponent(ref)}`
        : `https://bitbucket.org/${owner}/${repo}`;
  }
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
