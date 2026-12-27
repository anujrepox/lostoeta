import { getExtension } from '../utils/format';

interface FileIconProps {
  name: string;
  isFolder?: boolean;
  isOpen?: boolean;
  className?: string;
}

function FolderSvg({ color, open, badge }: { color: string; open?: boolean; badge?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="h-full w-full" aria-hidden="true">
      {open ? (
        <>
          <path
            d="M1.5 3.25A1.25 1.25 0 0 1 2.75 2h2.7l1.25 1.5h6.05A1.25 1.25 0 0 1 14 4.75V6H2.7a1 1 0 0 0-.96.73L1.5 7.5V3.25Z"
            fill={color}
            opacity="0.72"
          />
          <path
            d="M2.2 6.5h12.05a.75.75 0 0 1 .72.96l-1.35 4.8a1.25 1.25 0 0 1-1.2.91H2.4a1.25 1.25 0 0 1-1.2-.9L.95 7.46A.75.75 0 0 1 2.2 6.5Z"
            fill={color}
          />
        </>
      ) : (
        <path
          d="M1.5 3.25A1.25 1.25 0 0 1 2.75 2h2.7L6.7 3.5h6.55A1.25 1.25 0 0 1 14.5 4.75v7.5a1.25 1.25 0 0 1-1.25 1.25H2.75a1.25 1.25 0 0 1-1.25-1.25v-9Z"
          fill={color}
        />
      )}
      {badge && (
        <circle cx="11.5" cy="11.25" r="2.6" fill="#000" fillOpacity="0.45" />
      )}
      {badge && (
        <circle cx="11.5" cy="11.25" r="1.9" fill={badge} />
      )}
    </svg>
  );
}

function BadgeIcon({ bg, text, fg = '#fff' }: { bg: string; text: string; fg?: string }) {
  const fontSize = text.length >= 3 ? 5.2 : text.length === 2 ? 6.6 : 8;
  return (
    <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" rx="2.5" fill={bg} />
      <text
        x="8"
        y="10.7"
        textAnchor="middle"
        fill={fg}
        fontSize={fontSize}
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
        letterSpacing="-0.03em"
      >
        {text}
      </text>
    </svg>
  );
}

function ReactAtomSvg({ color = '#61dafb' }: { color?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="h-full w-full" aria-hidden="true">
      <circle cx="8" cy="8" r="1.5" fill={color} />
      <ellipse cx="8" cy="8" rx="6.4" ry="2.5" stroke={color} strokeWidth="1.15" />
      <ellipse cx="8" cy="8" rx="6.4" ry="2.5" stroke={color} strokeWidth="1.15" transform="rotate(60 8 8)" />
      <ellipse cx="8" cy="8" rx="6.4" ry="2.5" stroke={color} strokeWidth="1.15" transform="rotate(120 8 8)" />
    </svg>
  );
}

function getFolderStyle(lowerName: string): { color: string; badge?: string } {
  switch (lowerName) {
    case 'src':
    case 'source':
      return { color: '#4caf50', badge: '#a5d6a7' };
    case 'components':
    case 'component':
      return { color: '#0288d1', badge: '#81d4fa' };
    case 'pages':
    case 'app':
    case 'views':
    case 'screens':
      return { color: '#26a69a', badge: '#80cbc4' };
    case 'public':
    case 'static':
    case 'assets':
    case 'images':
    case 'img':
    case 'icons':
    case 'media':
      return { color: '#ec407a', badge: '#f48fb1' };
    case 'utils':
    case 'lib':
    case 'helpers':
    case 'shared':
    case 'common':
      return { color: '#ffb300', badge: '#ffe082' };
    case 'hooks':
      return { color: '#29b6f6', badge: '#b3e5fc' };
    case 'api':
    case 'server':
    case 'backend':
    case 'routes':
    case 'services':
      return { color: '#7e57c2', badge: '#d1c4e9' };
    case 'styles':
    case 'css':
    case 'theme':
      return { color: '#42a5f5', badge: '#bbdefb' };
    case 'test':
    case 'tests':
    case '__tests__':
    case 'spec':
    case 'e2e':
      return { color: '#66bb6a', badge: '#c8e6c9' };
    case 'docs':
    case 'doc':
    case 'documentation':
      return { color: '#26c6da', badge: '#b2ebf2' };
    case 'config':
    case 'configs':
    case '.vscode':
      return { color: '#5c6bc0', badge: '#c5cae9' };
    case '.github':
    case '.git':
      return { color: '#ef5350', badge: '#ef9a9a' };
    case 'scripts':
    case 'bin':
    case 'tools':
      return { color: '#8d6e63', badge: '#d7ccc8' };
    case 'types':
    case '@types':
      return { color: '#3178c6', badge: '#90caf9' };
    case 'dist':
    case 'build':
    case 'out':
    case 'output':
      return { color: '#78909c' };
    case 'node_modules':
      return { color: '#689f38' };
    case 'data':
    case 'db':
    case 'database':
    case 'prisma':
    case 'migrations':
      return { color: '#ff7043', badge: '#ffab91' };
    case 'packages':
    case 'apps':
    case 'modules':
      return { color: '#ab47bc', badge: '#e1bee7' };
    default:
      return { color: '#90a4ae' };
  }
}

function renderRealFileIcon(name: string) {
  const lower = name.toLowerCase();
  const ext = getExtension(name);

  // Special exact filenames (VS Code style)
  if (lower === 'package.json' || lower === 'package-lock.json') {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" rx="2" fill="#cb3837" />
        <path d="M3.5 3.5h9v9H10V6H8v6.5H3.5v-9Z" fill="#fff" />
      </svg>
    );
  }
  if (lower === 'tsconfig.json' || lower.startsWith('tsconfig.')) {
    return <BadgeIcon bg="#3178c6" text="TS" />;
  }
  if (lower === 'dockerfile' || lower.startsWith('dockerfile.') || lower.includes('docker-compose')) {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <rect x="3" y="4.5" width="2.2" height="2" rx="0.3" fill="#2496ed" />
        <rect x="5.7" y="4.5" width="2.2" height="2" rx="0.3" fill="#2496ed" />
        <rect x="8.4" y="4.5" width="2.2" height="2" rx="0.3" fill="#2496ed" />
        <rect x="5.7" y="2" width="2.2" height="2" rx="0.3" fill="#2496ed" />
        <path
          d="M1 7.8h12.2c.6 0 1.2-.2 1.7-.7-.1 1.7-.6 3.5-2.1 4.6C11.4 12.7 9.4 13.2 7 13.2c-3.9 0-6-2.1-6-5.4Z"
          fill="#2496ed"
        />
      </svg>
    );
  }
  if (lower === '.gitignore' || lower === '.gitattributes' || lower === '.gitmodules') {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="10"
          height="10"
          rx="1.8"
          transform="rotate(45 8 8)"
          fill="#f05032"
        />
        <circle cx="8" cy="5.7" r="1.05" fill="#fff" />
        <circle cx="8" cy="10.4" r="1.05" fill="#fff" />
        <circle cx="10.5" cy="8.1" r="1.05" fill="#fff" />
        <path d="M8 6.4v3.3M8.5 6.3l1.6 1.5" stroke="#fff" strokeWidth="0.95" strokeLinecap="round" />
      </svg>
    );
  }
  if (lower.startsWith('.env')) {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="#eab308" />
        <circle cx="6.2" cy="8" r="2.2" stroke="#1f2937" strokeWidth="1.5" fill="none" />
        <path d="M8.4 8h4M10.8 8v2M12.2 8v1.4" stroke="#1f2937" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (lower === 'license' || lower === 'license.md' || lower === 'license.txt') {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <circle cx="8" cy="6.2" r="4.2" fill="#f59e0b" />
        <circle cx="8" cy="6.2" r="2.2" fill="#fef3c7" />
        <path d="M5.6 9.8L4.5 14.5 8 12.6l3.5 1.9-1.1-4.7" fill="#d97706" />
      </svg>
    );
  }
  if (lower.startsWith('vite.config')) {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <path d="M14.5 2.6 8.3 13.9a.35.35 0 0 1-.62 0L1.5 2.6a.35.35 0 0 1 .37-.5L8 3.2l6.13-1.1a.35.35 0 0 1 .37.5Z" fill="#646cff" />
        <path d="M10.7 1.3 6.2 2.2a.25.25 0 0 0-.2.24l-.27 4.7a.25.25 0 0 0 .31.26l1.24-.28a.25.25 0 0 1 .3.3l-.37 1.8a.25.25 0 0 0 .32.29l.77-.23a.25.25 0 0 1 .32.29l-.58 2.83c-.04.18.2.28.3.13l.06-.1 3.74-7.45a.25.25 0 0 0-.27-.36l-1.27.25a.25.25 0 0 1-.29-.3l.83-2.9a.25.25 0 0 0-.3-.33Z" fill="#ffd62e" />
      </svg>
    );
  }
  if (lower.startsWith('tailwind.config')) {
    return (
      <svg viewBox="0 0 16 16" fill="none" className="h-full w-full" aria-hidden="true">
        <path d="M8 3.5c-2.1 0-3.4 1.05-3.9 3.15.78-1.05 1.7-1.44 2.75-1.17.6.15 1.02.59 1.49 1.07.76.78 1.65 1.68 3.58 1.68 2.1 0 3.4-1.05 3.9-3.15-.78 1.05-1.7 1.44-2.75 1.17-.6-.15-1.02-.59-1.49-1.07C10.82 4.4 9.93 3.5 8 3.5ZM4.1 8.2C2 8.2.7 9.25.2 11.35c.78-1.05 1.7-1.44 2.75-1.17.6.15 1.02.59 1.49 1.07.76.78 1.65 1.68 3.58 1.68 2.1 0 3.4-1.05 3.9-3.15-.78 1.05-1.7 1.44-2.75 1.17-.6-.15-1.02-.59-1.49-1.07C6.92 9.1 6.03 8.2 4.1 8.2Z" fill="#38bdf8" />
      </svg>
    );
  }
  if (lower === 'yarn.lock' || lower === 'bun.lock' || lower === 'bun.lockb' || lower.endsWith('.lock')) {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="#9ca3af" strokeWidth="1.4" fill="none" />
        <rect x="3" y="7" width="10" height="7" rx="1.8" fill="#6b7280" />
        <circle cx="8" cy="10.4" r="1.1" fill="#e5e7eb" />
      </svg>
    );
  }
  if (lower === 'readme.md' || lower === 'readme') {
    return (
      <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="#0ea5e9" />
        <circle cx="8" cy="4.9" r="1.05" fill="#fff" />
        <rect x="7.1" y="7" width="1.8" height="4.8" rx="0.9" fill="#fff" />
      </svg>
    );
  }

  // Extensions (VS Code Material Icon Theme palette)
  switch (ext) {
    case 'ts':
    case 'mts':
    case 'cts':
      return <BadgeIcon bg="#3178c6" text="TS" />;
    case 'tsx':
      return <ReactAtomSvg color="#38bdf8" />;
    case 'js':
    case 'mjs':
    case 'cjs':
      return <BadgeIcon bg="#f7df1e" text="JS" fg="#111827" />;
    case 'jsx':
      return <ReactAtomSvg color="#61dafb" />;
    case 'html':
    case 'htm':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path d="M2.2 1.8h11.6l-1.05 11.4L8 14.5l-4.75-1.3L2.2 1.8Z" fill="#e44d26" />
          <path d="M8 2.9v10.5l3.75-1.03.85-9.47H8Z" fill="#f16529" />
          <path d="M4.6 5.2h6.8l-.2 1.6H6.2l.14 1.5h4.7l-.38 3.6L8 12.6l-2.66-.7-.18-1.9H6.7l.08.9L8 11.2l1.22-.3.14-1.2H5.02L4.6 5.2Z" fill="#fff" />
        </svg>
      );
    case 'css':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path d="M2.2 1.8h11.6l-1.05 11.4L8 14.5l-4.75-1.3L2.2 1.8Z" fill="#264de4" />
          <path d="M8 2.9v10.5l3.75-1.03.85-9.47H8Z" fill="#2965f1" />
          <path d="M4.7 5.2h6.6l-.65 6.7L8 12.6l-2.65-.7-.18-1.9h1.52l.08.9L8 11.2l1.22-.3.15-1.3H5.2l-.14-1.5h4.46l.12-1.3H4.85L4.7 5.2Z" fill="#fff" />
        </svg>
      );
    case 'scss':
    case 'sass':
    case 'less':
      return <BadgeIcon bg="#cd6799" text="CSS" />;
    case 'vue':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path d="M1 2.5h2.8L8 9.8l4.2-7.3H15L8 14.2 1 2.5Z" fill="#41b883" />
          <path d="M3.8 2.5h2.7L8 5.2l1.5-2.7h2.7L8 9.8 3.8 2.5Z" fill="#35495e" />
        </svg>
      );
    case 'svelte':
      return <BadgeIcon bg="#ff3e00" text="S" />;
    case 'json':
    case 'jsonc':
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-full w-full" aria-hidden="true">
          <path
            d="M5.6 2.8C4.3 2.8 3.8 3.5 3.8 4.6v1.6c0 .8-.5 1.4-1.3 1.8.8.4 1.3 1 1.3 1.8v1.6c0 1.1.5 1.8 1.8 1.8M10.4 2.8c1.3 0 1.8.7 1.8 1.8v1.6c0 .8.5 1.4 1.3 1.8-.8.4-1.3 1-1.3 1.8v1.6c0 1.1-.5 1.8-1.8 1.8"
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="8" r="1.2" fill="#fbbf24" />
        </svg>
      );
    case 'md':
    case 'mdx':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <rect x="1" y="3" width="14" height="10" rx="1.8" stroke="#60a5fa" strokeWidth="1.3" fill="none" />
          <path d="M3.2 10.6V5.4l1.9 2.2 1.9-2.2v5.2M11.6 5.4v3.4H10l2.1 2.2 2.1-2.2h-1.6V5.4h-1Z" fill="#60a5fa" />
        </svg>
      );
    case 'py':
    case 'pyw':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path d="M7.9 1.5c-2.5 0-2.4 1.1-2.4 1.1v1.7h2.5v.6H4.1S2 4.6 2 7.2c0 2.5 1.8 2.4 1.8 2.4h1.1V8.3s-.1-1.8 1.8-1.8h2.6s1.6 0 1.6-1.6V3.1s.2-1.6-3-1.6ZM6.3 2.7a.55.55 0 1 1 0 1.1.55.55 0 0 1 0-1.1Z" fill="#3776ab" />
          <path d="M8.1 14.5c2.5 0 2.4-1.1 2.4-1.1v-1.7H8v-.6h3.9s2.1.3 2.1-2.3c0-2.5-1.8-2.4-1.8-2.4h-1.1v1.3s.1 1.8-1.8 1.8H6.7s-1.6 0-1.6 1.6v1.8s-.2 1.6 3 1.6Zm1.6-1.2a.55.55 0 1 1 0-1.1.55.55 0 0 1 0 1.1Z" fill="#ffd43b" />
        </svg>
      );
    case 'go':
      return <BadgeIcon bg="#00add8" text="GO" />;
    case 'rs':
      return <BadgeIcon bg="#ce422b" text="RS" />;
    case 'java':
      return <BadgeIcon bg="#e76f00" text="JV" />;
    case 'kt':
    case 'kts':
      return <BadgeIcon bg="#7f52ff" text="KT" />;
    case 'c':
    case 'h':
      return <BadgeIcon bg="#5c6bc0" text="C" />;
    case 'cpp':
    case 'hpp':
    case 'cc':
      return <BadgeIcon bg="#00599c" text="C+" />;
    case 'cs':
      return <BadgeIcon bg="#68217a" text="C#" />;
    case 'php':
      return <BadgeIcon bg="#777bb4" text="PHP" />;
    case 'rb':
      return <BadgeIcon bg="#cc342d" text="RB" />;
    case 'swift':
      return <BadgeIcon bg="#f05138" text="SW" />;
    case 'dart':
      return <BadgeIcon bg="#0175c2" text="DT" />;
    case 'sql':
    case 'db':
    case 'sqlite':
      return (
        <svg viewBox="0 0 16 16" fill="none" className="h-full w-full" aria-hidden="true">
          <ellipse cx="8" cy="3.8" rx="5.2" ry="2" fill="#f59e0b" />
          <path d="M2.8 3.8v8.4c0 1.1 2.33 2 5.2 2s5.2-.9 5.2-2V3.8" fill="#d97706" fillOpacity="0.4" stroke="#f59e0b" strokeWidth="1.2" />
          <path d="M2.8 8c0 1.1 2.33 2 5.2 2s5.2-.9 5.2-2" stroke="#f59e0b" strokeWidth="1.2" />
        </svg>
      );
    case 'yml':
    case 'yaml':
    case 'toml':
    case 'ini':
    case 'xml':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path d="M3 3h10v2H3V3Zm0 4h7v2H3V7Zm0 4h10v2H3v-2Z" fill="#ef4444" />
        </svg>
      );
    case 'sh':
    case 'bash':
    case 'zsh':
    case 'bat':
    case 'ps1':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <rect x="1.2" y="2" width="13.6" height="12" rx="2" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          <path d="M4.2 5.8 6.8 8l-2.6 2.2M8.2 10.4h3.5" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'svg':
      return <BadgeIcon bg="#f59e0b" text="SVG" fg="#111827" />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'webp':
    case 'ico':
    case 'bmp':
    case 'avif':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="1.2" />
          <circle cx="5.2" cy="6" r="1.3" fill="#34d399" />
          <path d="M2.5 12.2 6 8.6l2.5 2.4 2.2-2.2 2.8 3.4H2.5Z" fill="#10b981" />
        </svg>
      );
    case 'pdf':
      return <BadgeIcon bg="#dc2626" text="PDF" />;
    case 'zip':
    case 'gz':
    case 'tar':
    case 'rar':
    case '7z':
    case 'tgz':
      return <BadgeIcon bg="#b45309" text="ZIP" />;
    case 'csv':
    case 'tsv':
    case 'xlsx':
    case 'xls':
      return <BadgeIcon bg="#16a34a" text="CSV" />;
    case 'txt':
    case 'log':
    case 'rst':
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path d="M3.5 1.8h6.2L12.5 4.6v9.6H3.5V1.8Z" fill="#64748b" fillOpacity="0.2" stroke="#94a3b8" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M5.5 6.8h5M5.5 9.2h5M5.5 11.6h3.2" stroke="#94a3b8" strokeWidth="1.15" strokeLinecap="round" />
        </svg>
      );
    case 'woff':
    case 'woff2':
    case 'ttf':
    case 'otf':
      return <BadgeIcon bg="#9333ea" text="Aa" />;
    case 'mp4':
    case 'webm':
    case 'mov':
      return <BadgeIcon bg="#e11d48" text="VID" />;
    case 'mp3':
    case 'wav':
    case 'ogg':
      return <BadgeIcon bg="#0891b2" text="AUD" />;
    default:
      return (
        <svg viewBox="0 0 16 16" className="h-full w-full" aria-hidden="true">
          <path
            d="M3.5 1.8h6.2l2.8 2.8v9.6H3.5V1.8Z"
            fill="#64748b"
            fillOpacity="0.16"
            stroke="#94a3b8"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M9.5 1.8v3h3" stroke="#94a3b8" strokeWidth="1.1" fill="none" />
        </svg>
      );
  }
}

export function FileIcon({ name, isFolder = false, isOpen = false, className = 'w-4 h-4 shrink-0' }: FileIconProps) {
  if (isFolder) {
    const style = getFolderStyle(name.toLowerCase());
    return (
      <span className={`inline-flex items-center justify-center ${className}`}>
        <FolderSvg color={style.color} open={isOpen} badge={style.badge} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      {renderRealFileIcon(name)}
    </span>
  );
}
