import type { ResolvedAnalysisIndex } from '@astra-spec/sdk/reports';

/** One parent per analysis for displaying the declaration graph as a tree. */
export function declaringParents(index: ResolvedAnalysisIndex): Map<string, string> {
  const parents = new Map<string, string>();
  const queue = [''];
  for (const key of queue) {
    for (const child of Object.values(index.analysisByKey.get(key)?.declares ?? {})) {
      if (child === '' || parents.has(child)) continue;
      parents.set(child, key);
      queue.push(child);
    }
  }
  return parents;
}
