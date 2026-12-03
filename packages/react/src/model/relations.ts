import {
  getResult,
  getEvidenceBindings,
  getEvidenceOutput,
  getSelectedOption,
  traceResultProvenance,
  selectResult,
  type Analysis,
  type Decision,
  type Evidence,
  type Insight,
  type Output,
  type ProvenanceStep,
  type ResolvedAnalysis,
  type ResolvedAnalysisIndex,
  type Result,
  type Switch,
  type Universe,
} from '@astra-spec/sdk/reports';
import { locateRecord } from './locate-record.js';
import { isInsight, type AstraRecord } from './records.js';
import { analysisUniverses } from './universes.js';

/**
 * A referenced record and the universe it is read in. `record`/`analysis` are
 * absent when the ref does not resolve, `universe` when its ref does not.
 */
export interface LinkedRecord {
  ref: string;
  universeRef?: string | undefined;
  universe?: Universe | undefined;
  /**
   * The link fixes its universe — an authored `#` pin, or a universe other
   * than its reader's — so opening it keeps that universe instead of following
   * the one being viewed. Pass `universeRef` to `onOpenRecord` only when set.
   */
  pinned?: boolean | undefined;
  record?: AstraRecord | undefined;
  analysis?: Analysis | undefined;
}

export interface OutputRelations {
  inputs: LinkedRecord[];
  /**
   * Every decision on a dependency path to the output, from the SDK's provenance
   * trace: the ones it declares, then those reached through upstream results.
   * `via` names the immediate upstream records a decision arrives through, and
   * is absent on one the output declares.
   */
  decisions: (LinkedRecord & { via?: LinkedRecord[] | undefined })[];
  /** Authored switches directly referenced by an unplanned output. */
  switches?: readonly Switch[] | undefined;
}

export interface FindingEvidenceLink {
  evidence: Evidence;
  result?: Result | undefined;
  universeRef?: string | undefined;
  universe?: Universe | undefined;
  /** As on `LinkedRecord`: the citation keeps its universe whichever one is viewed. */
  pinned?: boolean | undefined;
  output?: Output | undefined;
  analysis?: Analysis | undefined;
}

function universeElement(index: ResolvedAnalysisIndex, ref: string | undefined): Universe | undefined {
  const found = ref === undefined ? undefined : index.elementByRef.get(ref);
  return found?.collection === 'universes' ? found.element : undefined;
}

export function linkedRecord(index: ResolvedAnalysisIndex, ref: string, universeRef?: string, pinned = false): LinkedRecord {
  const found = locateRecord(index, ref);
  const universe = universeElement(index, universeRef);
  return {
    ref,
    universeRef,
    ...(universe ? { universe } : {}),
    ...(pinned ? { pinned } : {}),
    ...(found ? { record: found.record, analysis: found.analysis } : {}),
  };
}
/** Select the effective result without interpreting IDs, including once-built outputs. */
export function outputResult(index: ResolvedAnalysisIndex, output: Output, universeRef?: string): Result | undefined {
  return universeRef ? selectResult(index, output.ref, universeRef) : getResult(index, output.ref);
}
function contextKey(ref: string, universeRef?: string): string {
  return JSON.stringify([ref, universeRef]);
}
/**
 * Whether an input edge reads its upstream at an authored pin: on the output's
 * reference for the entry, or on a switch case that reference selects in the
 * reader's universe — the chain the SDK's trace follows. `until` stops at the
 * switch a decision drives, for that decision's own selection context.
 */
function pinnedEdge(index: ResolvedAnalysisIndex, { result, source }: ProvenanceStep, until?: string): boolean {
  const output = index.elementByRef.get(result.output);
  let reference = output?.collection === 'outputs'
    ? output.element.inputs?.find(({ entry }) => entry === source.entry)
    : undefined;
  const visited = new Set<string>();
  while (reference) {
    if (reference.universe !== undefined) return true;
    const target = index.elementByRef.get(reference.target);
    if (target?.collection !== 'switches' || target.element.decision === until || visited.has(target.element.ref)) {
      return false;
    }
    visited.add(target.element.ref);
    const option = result.universe === undefined ? undefined : getSelectedOption(index, result.universe, target.element.decision);
    reference = option && Object.hasOwn(target.element.cases, option.id) ? target.element.cases[option.id] : undefined;
  }
  return false;
}
/** The record an input edge reads: an input, or the upstream result's output in that result's universe. */
function sourceLink(index: ResolvedAnalysisIndex, step: ProvenanceStep): LinkedRecord | undefined {
  const { result, source } = step;
  const upstream = source.result === undefined ? undefined : index.resultById.get(source.result);
  if (!upstream) return source.input === undefined ? undefined : linkedRecord(index, source.input);
  const { universe } = upstream;
  return linkedRecord(index, upstream.output, universe, universe !== undefined && (universe !== result.universe || pinnedEdge(index, step)));
}
/** One link per record and universe, in order of first appearance, pinned when any of them is. */
function uniqueLinks(links: LinkedRecord[]): LinkedRecord[] {
  const unique = new Map<string, LinkedRecord>();
  for (const link of links) {
    const key = contextKey(link.ref, link.universeRef);
    const seen = unique.get(key);
    if (!seen) unique.set(key, link);
    else if (link.pinned) seen.pinned = true;
  }
  return [...unique.values()];
}
/** Group SDK provenance occurrences for display; the SDK owns traversal and effective selections. */
function decisionLinks(
  index: ResolvedAnalysisIndex,
  output: Output,
  universeRef?: string,
): OutputRelations['decisions'] {
  const seed = outputResult(index, output, universeRef);
  if (!seed) return [...new Set(output.decisions)].map((ref) => linkedRecord(index, ref, universeRef));
  // `via` is absent once the output itself declares or switches on the decision.
  const groups = new Map<string, { link: LinkedRecord; via?: Map<string, LinkedRecord> }>();
  for (const { decision, universe, result, route } of traceResultProvenance(index, seed.id).decisions) {
    const key = contextKey(decision.ref, universe);
    const group = groups.get(key) ?? { link: linkedRecord(index, decision.ref, universe), via: new Map() };
    groups.set(key, group);
    // A switch's decision is selected where the switch is read, the route's
    // last edge; a pin further down that chain does not reach it.
    const switched = route.at(-1)?.result.id === result.id;
    if (
      universe !== undefined
      && (universe !== seed.universe
        || route.some((step, position) =>
          pinnedEdge(index, step, switched && position === route.length - 1 ? decision.ref : undefined)))
    ) {
      group.link.pinned = true;
    }
    const edge = route[0];
    if (result.id === seed.id) delete group.via;
    else if (group.via && edge) {
      const via = sourceLink(index, edge);
      if (via) group.via.set(contextKey(via.ref, via.universeRef), via);
    }
  }
  return [...groups.values()].map(({ link, via }) => ({ ...link, ...(via?.size ? { via: [...via.values()] } : {}) }));
}
/**
 * An output's inputs and upstream outputs, without tracing its decisions:
 * effective edges for a planned result, authored references otherwise.
 */
export function outputInputs(index: ResolvedAnalysisIndex, output: Output, universeRef?: string): LinkedRecord[] {
  const result = outputResult(index, output, universeRef);
  return uniqueLinks(
    result
      ? result.inputs.flatMap((source) => sourceLink(index, { result, source }) ?? [])
      : (output.inputs ?? []).map(({ target, universe }) => linkedRecord(index, target, universe, universe !== undefined)),
  );
}
/** Planned results expose effective edges; unplanned outputs retain their canonical authored references. */
export function outputRelations(index: ResolvedAnalysisIndex, output: Output, universeRef?: string): OutputRelations {
  const inputs = outputInputs(index, output, universeRef);
  const switches = inputs.flatMap((link) => {
    const found = index.elementByRef.get(link.ref);
    return found?.collection === 'switches' ? [found.element] : [];
  });
  return {
    inputs,
    decisions: decisionLinks(index, output, universeRef),
    ...(switches.length ? { switches: [...new Map(switches.map((value) => [value.ref, value])).values()] } : {}),
  };
}

/** What one piece of evidence resolves to: an output and its result, read in a universe. */
interface Citation {
  output?: string | undefined;
  universe?: string | undefined;
  result?: string | undefined;
}
/**
 * Citations for evidence in a report without binding information (older
 * reports): the authored address followed to its output, read in the universe
 * its `#id` pins — one of its root's, as the SDK reads pins — or else the
 * viewed one. An address that names no output, or pins an unknown universe,
 * stays an unresolved citation.
 */
function addressCitations(index: ResolvedAnalysisIndex, finding: Insight, position: number, universeRef?: string): Citation[] {
  const artifact = finding.evidence[position]?.artifact;
  if (artifact === undefined) return [];
  const output = getEvidenceOutput(index, finding.ref, position);
  const owner = output && index.elementByRef.get(output.ref)?.analysis;
  const [, pin] = artifact.split('#');
  const universe = pin === undefined
    ? universeRef
    : owner && analysisUniverses(index, owner).find(({ ref }) => ref.slice(ref.lastIndexOf('.') + 1) === pin)?.ref;
  if (!output || (pin !== undefined && universe === undefined)) return [{}];
  return [{ output: output.ref, universe, result: outputResult(index, output, universe)?.id }];
}
/**
 * Artifact-backed evidence of a finding, one link per SDK binding applicable in
 * the viewed universe (all of them when none is given). A binding names the
 * output and result the evidence resolves to there; DOI-only evidence has none.
 * A report without binding information (the SDK returns undefined, which is
 * not an empty selection) is read from the authored address instead.
 */
export function findingEvidence(index: ResolvedAnalysisIndex, finding: Insight, universeRef?: string): FindingEvidenceLink[] {
  return finding.evidence.flatMap((evidence, position) => {
    // The SDK reads `#` as a pin: that evidence keeps its universe whichever is viewed.
    const pinnedAddress = evidence.artifact?.includes('#') ?? false;
    const citations: readonly Citation[] =
      getEvidenceBindings(index, finding.ref, position, universeRef)?.map((binding) => ({
        output: binding.output,
        universe: binding.output === undefined ? binding.universe : binding.target_universe,
        result: binding.result,
      }))
      ?? addressCitations(index, finding, position, universeRef);
    return citations.map((citation): FindingEvidenceLink => {
      const found = citation.output === undefined ? undefined : locateRecord(index, citation.output);
      const universe = universeElement(index, citation.universe);
      const pinned = citation.universe !== undefined && (pinnedAddress || citation.universe !== universeRef);
      return {
        evidence,
        universeRef: citation.universe,
        ...(universe ? { universe } : {}),
        ...(pinned ? { pinned } : {}),
        result: citation.result === undefined ? undefined : index.resultById.get(citation.result),
        ...(found?.kind === 'output' ? { output: found.record, analysis: found.analysis } : {}),
      };
    });
  });
}

/** A supporting result and every evidence entry a finding anchors into it. */
export interface FindingEvidenceGroup {
  key: string;
  universeRef?: string | undefined;
  universe?: Universe | undefined;
  /** Some citation in the group pins its universe; see `LinkedRecord.pinned`. */
  pinned?: boolean | undefined;
  output?: Output | undefined;
  analysis?: Analysis | undefined;
  result?: Result | undefined;
  artifact?: string | undefined;
  evidence: Evidence[];
}
/**
 * Folds evidence links onto the result they cite. A finding that anchors two
 * quotes into the same artifact — one per quantity its claim names — is
 * supported by one result, not two identical-looking ones. Order of first
 * appearance; every entry is kept, so no anchor is dropped.
 */
export function groupFindingEvidence(links: FindingEvidenceLink[]): FindingEvidenceGroup[] {
  const groups = new Map<string, FindingEvidenceGroup>();
  for (const link of links) {
    const key = JSON.stringify(
      link.result
        ? ['result', link.result.id]
        : link.output
          ? ['output', link.output.ref, link.universeRef]
          : ['artifact', link.evidence.artifact ?? '', link.universeRef],
    );
    const old = groups.get(key);
    if (old) {
      old.evidence.push(link.evidence);
      if (link.pinned) old.pinned = true;
      continue;
    }
    groups.set(key, {
      key,
      output: link.output,
      analysis: link.analysis,
      result: link.result,
      universeRef: link.universeRef,
      universe: link.universe,
      pinned: link.pinned,
      artifact: link.evidence.artifact,
      evidence: [link.evidence],
    });
  }
  return [...groups.values()];
}

/** Literature evidence (a DOI, with or without a quote) a finding or insight cites. */
export function findingLiterature(finding: Insight): Evidence[] {
  return finding.evidence.filter((evidence) => Boolean(evidence.doi));
}

/** Insight refs cited by a decision's options, selected option first. */
export function decisionInsightPaths(decision: Decision, selectedId?: string): string[] {
  const selected = decision.options.find((option) => option.id === selectedId);
  return [
    ...new Set([
      ...(selected?.insights ?? []),
      ...decision.options.filter((option) => option.id !== selectedId).flatMap((option) => option.insights),
    ]),
  ];
}

/** The insights a decision's options cite, the option selected in `universeRef` first. */
export function decisionInsights(index: ResolvedAnalysisIndex, decision: Decision, universeRef?: string): Insight[] {
  const selected = universeRef ? getSelectedOption(index, universeRef, decision.ref)?.id : undefined;
  return decisionInsightPaths(decision, selected)
    .map((ref) => locateRecord(index, ref)?.record)
    .filter(isInsight);
}

/** Decisions anywhere in the document whose options cite this insight. */
export function informedDecisions(document: ResolvedAnalysis, insight: Insight): Decision[] {
  return document.analyses
    .flatMap((analysis) => analysis.decisions)
    .filter((decision) => decision.options.some((option) => option.insights.includes(insight.ref)));
}
