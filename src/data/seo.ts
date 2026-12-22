/** Indexación únicamente en un build de release expresamente habilitado. */
export const indexableBuild = import.meta.env.R1_INDEXABLE === '1';
export const canonicalPaths = ['/', '/about/', '/projects/'] as const;

export function canonicalPath(path: string): string | undefined {
  const normalized = path === '/' ? '/' : path.replace(/\/+$/, '') + '/';
  return canonicalPaths.find(candidate => candidate === normalized);
}
