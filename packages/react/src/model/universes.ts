import type { Analysis, ResolvedAnalysisIndex, Universe } from '@astra-spec/sdk/reports';
import { declaringParents } from './declarations.js';

/**
 * A repository root supplies universes to its sub-analyses. Following a
 * declaration at a commit enters a separate root, with its own selections.
 * Earlier v1 reports can also carry universes on nested analyses.
 */
export function analysisUniverses(index: ResolvedAnalysisIndex, analysis: Analysis): Universe[] {
  const sameRevision = (owner: Analysis) =>
    owner.commit?.id === analysis.commit?.id && owner.commit?.repository === analysis.commit?.repository;
  const owners = [...index.analysisByKey.values()].filter((owner) => sameRevision(owner) && owner.universes.length > 0);
  if (owners.every((owner) => owner.folder === '.')) return owners.flatMap((owner) => owner.universes);

  // Older v1 reports with nested universes describe their scope through the
  // declaration graph, effective results, selections and evidence bindings.
  const listed = new Set<string>();
  const universes: Universe[] = [];
  const add = (universe: Universe) => {
    if (listed.has(universe.ref)) return;
    listed.add(universe.ref);
    universes.push(universe);
  };
  const parents = declaringParents(index);
  for (let key: string | undefined = analysis.key; key !== undefined; key = parents.get(key)) {
    const owner = index.analysisByKey.get(key);
    if (!owner || !sameRevision(owner)) break;
    owner.universes.forEach(add);
  }

  const relevant = new Set<string>();
  for (const output of analysis.outputs) {
    for (const result of index.resultsByOutput.get(output.ref) ?? []) {
      if (result.universe !== undefined) relevant.add(result.universe);
    }
  }
  for (const finding of analysis.findings) {
    for (const evidence of finding.evidence) {
      for (const binding of evidence.bindings ?? []) {
        if (binding.universe !== undefined) relevant.add(binding.universe);
      }
    }
  }
  for (const candidate of owners) {
    for (const universe of candidate.universes) {
      if (relevant.has(universe.ref) || analysis.decisions.some((decision) => Object.hasOwn(universe.selection, decision.ref))) {
        add(universe);
      }
    }
  }
  return universes;
}

/** Names for universes listed together: the label, or the ref where two labels would read the same. */
export function universeTitles(universes: readonly Universe[]): string[] {
  const titles = universes.map((universe) => universe.label ?? universe.ref);
  return titles.map((title, position) =>
    titles.indexOf(title) === titles.lastIndexOf(title) ? title : `${title} (${universes[position]?.ref ?? ''})`,
  );
}
