import type { Analysis, ResolvedAnalysisIndex, Universe } from '@astra-spec/sdk/reports';
import { declaringParents } from './declarations.js';

const sameRevision = (left: Analysis, right: Analysis) =>
  left.commit?.id === right.commit?.id && left.commit?.repository === right.commit?.repository;

/** The analysis and its declaring ancestors at its revision, nearest first. */
function revisionAncestry(index: ResolvedAnalysisIndex, analysis: Analysis): Analysis[] {
  const parents = declaringParents(index);
  const chain: Analysis[] = [];
  for (let key: string | undefined = analysis.key; key !== undefined; key = parents.get(key)) {
    const owner = index.analysisByKey.get(key);
    if (!owner || !sameRevision(owner, analysis)) break;
    chain.push(owner);
  }
  return chain;
}

/**
 * The universes that evaluate an analysis. A repository root supplies them to
 * its sub-analyses; following a declaration at a commit enters a separate
 * root, with its own selections. Earlier v1 reports can also carry universes
 * on nested analyses.
 */
export function analysisUniverses(index: ResolvedAnalysisIndex, analysis: Analysis): Universe[] {
  const owners = [...index.analysisByKey.values()].filter((owner) => sameRevision(owner, analysis) && owner.universes.length > 0);
  const ancestry = revisionAncestry(index, analysis);
  // The SDK writes one root per revision. Should a hand-written report hold
  // several, an analysis reads the one that declares it, never a sibling's.
  if (owners.every((owner) => owner.folder === '.')) {
    return [...((owners.find((owner) => ancestry.includes(owner)) ?? owners[0])?.universes ?? [])];
  }

  // Older v1 reports with nested universes describe their scope through the
  // declaration graph, effective results, selections and evidence bindings.
  const listed = new Set<string>();
  const universes: Universe[] = [];
  const add = (universe: Universe) => {
    if (listed.has(universe.ref)) return;
    listed.add(universe.ref);
    universes.push(universe);
  };
  for (const owner of ancestry) owner.universes.forEach(add);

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

/**
 * The universe an analysis is shown in when none is chosen: the first that
 * evaluates it. Blocks and components fall back to it, as the inventory does,
 * so one mounted on its own still shows results and selections.
 */
export function defaultUniverseRef(index: ResolvedAnalysisIndex, analysis: Analysis): string | undefined {
  return analysisUniverses(index, analysis)[0]?.ref;
}

/**
 * The universe a link names beside its record, where that says something: the
 * link pins it, or the record is `shared` with a link in another universe.
 * Its label, else its ref.
 */
export function linkUniverseName(
  link: { universeRef?: string | undefined; universe?: Universe | undefined; pinned?: boolean | undefined },
  shared = false,
): string | undefined {
  if (link.universeRef === undefined || !(link.pinned === true || shared)) return undefined;
  return link.universe?.label ?? link.universeRef;
}

/** Names for universes listed together: the label, or the ref where two labels would read the same. */
export function universeTitles(universes: readonly Universe[]): string[] {
  const titles = universes.map((universe) => universe.label ?? universe.ref);
  return titles.map((title, position) =>
    titles.indexOf(title) === titles.lastIndexOf(title) ? title : `${title} (${universes[position]?.ref ?? ''})`,
  );
}
