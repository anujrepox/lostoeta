import React from 'react';
import type { HighlightLanguage } from './format';

const KEYWORDS: Record<string, Set<string>> = {
  js: new Set([
    'const', 'let', 'var', 'function', 'return', 'import', 'export', 'from', 'default', 'async', 'await',
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally',
    'throw', 'new', 'class', 'extends', 'super', 'this', 'typeof', 'instanceof', 'in', 'of', 'true', 'false',
    'null', 'undefined', 'void', 'delete',
  ]),
  ts: new Set([
    'const', 'let', 'var', 'function', 'return', 'import', 'export', 'from', 'default', 'async', 'await',
    'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally',
    'throw', 'new', 'class', 'extends', 'implements', 'interface', 'type', 'enum', 'namespace', 'readonly',
    'public', 'private', 'protected', 'static', 'abstract', 'as', 'is', 'keyof', 'typeof', 'instanceof',
    'in', 'of', 'true', 'false', 'null', 'undefined', 'void', 'declare', 'satisfies', 'super', 'this',
  ]),
  py: new Set([
    'def', 'class', 'return', 'import', 'from', 'as', 'if', 'elif', 'else', 'for', 'while', 'break',
    'continue', 'pass', 'try', 'except', 'finally', 'raise', 'with', 'yield', 'lambda', 'and', 'or', 'not',
    'in', 'is', 'True', 'False', 'None', 'async', 'await', 'global', 'nonlocal', 'assert', 'del',
  ]),
  go: new Set([
    'package', 'import', 'func', 'var', 'const', 'type', 'struct', 'interface', 'map', 'chan', 'return',
    'if', 'else', 'for', 'range', 'switch', 'case', 'default', 'break', 'continue', 'go', 'defer', 'select',
    'fallthrough', 'true', 'false', 'nil', 'make', 'new', 'len', 'cap', 'append', 'error',
  ]),
  rs: new Set([
    'fn', 'let', 'mut', 'const', 'pub', 'struct', 'enum', 'impl', 'trait', 'type', 'use', 'mod', 'crate',
    'self', 'Self', 'super', 'where', 'for', 'in', 'while', 'loop', 'if', 'else', 'match', 'return', 'break',
    'continue', 'async', 'await', 'move', 'ref', 'as', 'true', 'false', 'Some', 'None', 'Ok', 'Err', 'unsafe',
  ]),
  c: new Set([
    'int', 'long', 'short', 'char', 'float', 'double', 'void', 'bool', 'boolean', 'byte', 'auto', 'const',
    'static', 'extern', 'struct', 'class', 'enum', 'union', 'typedef', 'namespace', 'template', 'typename',
    'public', 'private', 'protected', 'virtual', 'override', 'final', 'new', 'delete', 'return', 'if', 'else',
    'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'try', 'catch', 'throw', 'true',
    'false', 'null', 'nullptr', 'include', 'package', 'import', 'extends', 'implements', 'this', 'super',
  ]),
  sh: new Set([
    'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'do', 'done', 'case', 'esac', 'function', 'return',
    'export', 'local', 'readonly', 'source', 'echo', 'exit', 'true', 'false', 'FROM', 'RUN', 'COPY', 'ADD',
    'ENV', 'WORKDIR', 'CMD', 'ENTRYPOINT', 'EXPOSE', 'ARG', 'AS', 'LABEL',
  ]),
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE',
    'ALTER', 'DROP', 'INDEX', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON', 'AS', 'AND', 'OR', 'NOT',
    'NULL', 'IS', 'IN', 'ORDER', 'BY', 'GROUP', 'HAVING', 'LIMIT', 'OFFSET', 'DISTINCT', 'UNION', 'CASE',
    'WHEN', 'THEN', 'ELSE', 'END', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'TRUE', 'FALSE', 'select',
    'from', 'where', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create', 'table', 'join', 'on',
    'as', 'and', 'or', 'not', 'null', 'order', 'by', 'group', 'limit', 'distinct', 'primary', 'key',
  ]),
};

function tokenizeCodeLine(line: string, lang: HighlightLanguage, keyPrefix: string): React.ReactNode[] {
  if (lang === 'plain' || line.length === 0) return [line];

  // Markdown quick styling
  if (lang === 'md') {
    if (/^\s*#{1,6}\s/.test(line)) {
      return [<span key={`${keyPrefix}-h`} className="tok-kw">{line}</span>];
    }
    if (/^\s*(```|~~~)/.test(line)) {
      return [<span key={`${keyPrefix}-f`} className="tok-com">{line}</span>];
    }
    if (/^\s*[-*+]\s/.test(line) || /^\s*\d+\.\s/.test(line)) {
      const m = line.match(/^(\s*(?:[-*+]|\d+\.)\s)(.*)$/);
      if (m) {
        return [
          <span key={`${keyPrefix}-b`} className="tok-num">{m[1]}</span>,
          m[2],
        ];
      }
    }
    return [line];
  }

  // YAML quick styling
  if (lang === 'yaml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      return [<span key={`${keyPrefix}-c`} className="tok-com">{line}</span>];
    }
    const kv = line.match(/^(\s*-?\s*)([A-Za-z0-9_.\-\/"]+)(\s*:\s*)(.*)$/);
    if (kv) {
      return [
        kv[1],
        <span key={`${keyPrefix}-k`} className="tok-key">{kv[2]}</span>,
        kv[3],
        <span key={`${keyPrefix}-v`} className={/^(true|false|null|\d+(\.\d+)?)$/i.test(kv[4].trim()) ? 'tok-num' : 'tok-str'}>{kv[4]}</span>,
      ];
    }
    return [line];
  }

  // JSON quick styling
  if (lang === 'json') {
    const parts: React.ReactNode[] = [];
    const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    let lastIndex = 0;
    let idx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      if (match[1]) {
        parts.push(
          <span key={`${keyPrefix}-${idx++}`} className={match[2] ? 'tok-key' : 'tok-str'}>
            {match[1]}
          </span>
        );
        if (match[2]) parts.push(match[2]);
      } else {
        parts.push(
          <span key={`${keyPrefix}-${idx++}`} className="tok-num">
            {match[0]}
          </span>
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) parts.push(line.slice(lastIndex));
    return parts;
  }

  // HTML/XML/SVG
  if (lang === 'html') {
    const parts: React.ReactNode[] = [];
    const regex = /(<!--[\s\S]*?-->)|(<\/?[A-Za-z0-9:\-]+)|(\s+[A-Za-z0-9:\-@_]+)(=)("[^"]*"|'[^']*')|(\/?>)/g;
    let lastIndex = 0;
    let idx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) parts.push(line.slice(lastIndex, match.index));
      if (match[1]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-com">{match[1]}</span>);
      } else if (match[2]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-tag">{match[2]}</span>);
      } else if (match[3]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-attr">{match[3]}</span>);
        parts.push(match[4]);
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-str">{match[5]}</span>);
      } else if (match[6]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-tag">{match[6]}</span>);
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) parts.push(line.slice(lastIndex));
    return parts;
  }

  // CSS
  if (lang === 'css') {
    const parts: React.ReactNode[] = [];
    const regex = /(\/\*.*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[a-z-]+)|([a-z-]+(?=\s*:))|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms)?\b)/g;
    let lastIndex = 0;
    let idx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) parts.push(line.slice(lastIndex, match.index));
      if (match[1]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-com">{match[1]}</span>);
      } else if (match[2]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-str">{match[2]}</span>);
      } else if (match[3]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-kw">{match[3]}</span>);
      } else if (match[4]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-key">{match[4]}</span>);
      } else if (match[5]) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-num">{match[5]}</span>);
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) parts.push(line.slice(lastIndex));
    return parts;
  }

  // General C-like / JS / TS / Python / Go / Rust / Shell / SQL
  const kwSet = KEYWORDS[lang] || KEYWORDS.js;
  const commentToken = lang === 'py' || lang === 'sh' ? '#.*$' : lang === 'sql' ? '--.*$' : '\\/\\/.*$';
  const pattern = new RegExp(
    `(${commentToken}|\\/\\*.*?\\*\\/)|("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?|0x[0-9a-fA-F]+)\\b|\\b([A-Za-z_][A-Za-z0-9_]*)\\b`,
    'g'
  );

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let idx = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) parts.push(line.slice(lastIndex, match.index));

    if (match[1]) {
      parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-com">{match[1]}</span>);
    } else if (match[2]) {
      parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-str">{match[2]}</span>);
    } else if (match[3]) {
      parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-num">{match[3]}</span>);
    } else if (match[4]) {
      const word = match[4];
      if (kwSet.has(word)) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-kw">{word}</span>);
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-type">{word}</span>);
      } else if (line[pattern.lastIndex] === '(') {
        parts.push(<span key={`${keyPrefix}-${idx++}`} className="tok-fn">{word}</span>);
      } else {
        parts.push(word);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) parts.push(line.slice(lastIndex));
  return parts;
}

export function highlightLines(content: string, lang: HighlightLanguage): React.ReactNode[][] {
  const lines = content.split('\n');
  // Cap token highlighting for huge files to maintain instantaneous UI responsiveness
  const maxHighlightedLines = 2500;
  return lines.map((line, i) => {
    if (i >= maxHighlightedLines || line.length > 800) {
      return [line];
    }
    return tokenizeCodeLine(line, lang, `l${i}`);
  });
}
