export function formatBytes(bytes?: number | null): string {
  if (bytes === undefined || bytes === null || Number.isNaN(bytes) || bytes < 0) {
    return '—';
  }
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatCount(count: number): string {
  return count.toLocaleString('en-US');
}

export function formatCompactNumber(num: number): string {
  if (num < 1000) return String(num);
  if (num < 100_000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${Math.round(num / 1000)}k`;
}

export function formatRelativeDate(isoDate?: string | null): string {
  if (!isoDate) return '';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMo = Math.floor(diffDay / 30);
  if (diffMo < 12) return `${diffMo}mo ago`;
  const diffYr = Math.floor(diffMo / 12);
  return `${diffYr}y ago`;
}

export function getExtension(filePath: string): string {
  const base = filePath.split('/').pop() || '';
  const idx = base.lastIndexOf('.');
  if (idx <= 0) return '';
  return base.slice(idx + 1).toLowerCase();
}

export type HighlightLanguage =
  | 'js'
  | 'ts'
  | 'py'
  | 'go'
  | 'rs'
  | 'json'
  | 'yaml'
  | 'html'
  | 'css'
  | 'sh'
  | 'sql'
  | 'md'
  | 'c'
  | 'plain';

export function detectLanguage(filePath: string): { id: HighlightLanguage; label: string } {
  const name = (filePath.split('/').pop() || '').toLowerCase();
  const ext = getExtension(filePath);

  if (name === 'dockerfile' || name.startsWith('dockerfile.')) return { id: 'sh', label: 'Dockerfile' };
  if (name === 'makefile') return { id: 'sh', label: 'Makefile' };
  if (name === '.gitignore' || name === '.env.example') return { id: 'sh', label: 'Config' };

  switch (ext) {
    case 'ts':
    case 'mts':
    case 'cts':
      return { id: 'ts', label: 'TypeScript' };
    case 'tsx':
      return { id: 'ts', label: 'TSX' };
    case 'js':
    case 'mjs':
    case 'cjs':
      return { id: 'js', label: 'JavaScript' };
    case 'jsx':
      return { id: 'js', label: 'JSX' };
    case 'py':
    case 'pyw':
      return { id: 'py', label: 'Python' };
    case 'go':
      return { id: 'go', label: 'Go' };
    case 'rs':
      return { id: 'rs', label: 'Rust' };
    case 'json':
    case 'jsonc':
      return { id: 'json', label: 'JSON' };
    case 'yml':
    case 'yaml':
      return { id: 'yaml', label: 'YAML' };
    case 'toml':
      return { id: 'yaml', label: 'TOML' };
    case 'html':
    case 'htm':
    case 'xml':
    case 'svg':
    case 'vue':
      return { id: 'html', label: ext.toUpperCase() };
    case 'css':
    case 'scss':
    case 'less':
      return { id: 'css', label: ext.toUpperCase() };
    case 'sh':
    case 'bash':
    case 'zsh':
      return { id: 'sh', label: 'Shell' };
    case 'sql':
      return { id: 'sql', label: 'SQL' };
    case 'md':
    case 'mdx':
      return { id: 'md', label: 'Markdown' };
    case 'c':
    case 'h':
    case 'cpp':
    case 'hpp':
    case 'cc':
      return { id: 'c', label: ext.toUpperCase() };
    case 'java':
    case 'kt':
    case 'cs':
      return { id: 'c', label: ext === 'java' ? 'Java' : ext === 'kt' ? 'Kotlin' : 'C#' };
    case 'rb':
      return { id: 'py', label: 'Ruby' };
    case 'php':
      return { id: 'js', label: 'PHP' };
    case 'txt':
      return { id: 'plain', label: 'Plain Text' };
    default:
      return { id: 'plain', label: ext ? ext.toUpperCase() : 'Text' };
  }
}
