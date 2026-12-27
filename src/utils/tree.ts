import type { RepoTreeItem } from '../shared/types';

export interface TreeNode {
  name: string;
  path: string;
  type: 'blob' | 'tree';
  size: number;
  fileCount: number;
  children: TreeNode[];
}

export function buildDirectoryTree(items: RepoTreeItem[]): {
  root: TreeNode;
  nodeMap: Map<string, TreeNode>;
  allFilePaths: string[];
  folderFilesMap: Map<string, string[]>;
} {
  const root: TreeNode = {
    name: '',
    path: '',
    type: 'tree',
    size: 0,
    fileCount: 0,
    children: [],
  };

  const nodeMap = new Map<string, TreeNode>();
  nodeMap.set('', root);

  const allFilePaths: string[] = [];

  function ensureFolder(folderPath: string): TreeNode {
    const existing = nodeMap.get(folderPath);
    if (existing) return existing;

    const parts = folderPath.split('/');
    const name = parts[parts.length - 1];
    const parentPath = parts.slice(0, -1).join('/');
    const parent = ensureFolder(parentPath);

    const node: TreeNode = {
      name,
      path: folderPath,
      type: 'tree',
      size: 0,
      fileCount: 0,
      children: [],
    };
    parent.children.push(node);
    nodeMap.set(folderPath, node);
    return node;
  }

  for (const item of items) {
    if (item.type === 'tree') {
      ensureFolder(item.path);
    } else {
      const parts = item.path.split('/');
      const name = parts[parts.length - 1];
      const parentPath = parts.slice(0, -1).join('/');
      const parent = ensureFolder(parentPath);

      if (!nodeMap.has(item.path)) {
        const node: TreeNode = {
          name,
          path: item.path,
          type: 'blob',
          size: item.size ?? 0,
          fileCount: 1,
          children: [],
        };
        parent.children.push(node);
        nodeMap.set(item.path, node);
        allFilePaths.push(item.path);
      }
    }
  }

  const folderFilesMap = new Map<string, string[]>();

  function finalizeNode(node: TreeNode): { size: number; fileCount: number; files: string[] } {
    if (node.type === 'blob') {
      return { size: node.size, fileCount: 1, files: [node.path] };
    }

    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'tree' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });

    let totalSize = 0;
    let totalFiles = 0;
    const files: string[] = [];

    for (const child of node.children) {
      const result = finalizeNode(child);
      totalSize += result.size;
      totalFiles += result.fileCount;
      for (const f of result.files) files.push(f);
    }

    node.size = totalSize;
    node.fileCount = totalFiles;
    folderFilesMap.set(node.path, files);
    return { size: totalSize, fileCount: totalFiles, files };
  }

  finalizeNode(root);

  return { root, nodeMap, allFilePaths, folderFilesMap };
}

export function getAncestorFolders(fileOrFolderPath: string): string[] {
  if (!fileOrFolderPath) return [];
  const parts = fileOrFolderPath.split('/');
  const ancestors: string[] = [];
  for (let i = 1; i < parts.length; i++) {
    ancestors.push(parts.slice(0, i).join('/'));
  }
  return ancestors;
}

export function filterTreeNodes(node: TreeNode, queryLower: string): TreeNode | null {
  if (!queryLower) return node;
  if (node.type === 'blob') {
    return node.path.toLowerCase().includes(queryLower) ? node : null;
  }

  const matchedChildren: TreeNode[] = [];
  for (const child of node.children) {
    const filtered = filterTreeNodes(child, queryLower);
    if (filtered) matchedChildren.push(filtered);
  }

  if (matchedChildren.length > 0) {
    return { ...node, children: matchedChildren };
  }

  if (node.path && node.path.toLowerCase().includes(queryLower)) {
    return node;
  }

  return null;
}

export function getVisibleFilePaths(node: TreeNode): string[] {
  if (node.type === 'blob') return [node.path];
  const result: string[] = [];
  for (const child of node.children) {
    for (const p of getVisibleFilePaths(child)) {
      result.push(p);
    }
  }
  return result;
}
