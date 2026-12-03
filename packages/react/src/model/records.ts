import { getSelectedOption, type Analysis, type Decision, type Input, type Insight, type Output, type ResolvedAnalysisIndex } from '@astra-spec/sdk/reports';
import { locateRecord } from './locate-record.js';

/** The report elements the UI shows as records. */
export type AstraRecord = Input | Decision | Output | Insight;
export type RecordKind = 'input' | 'decision' | 'output' | 'prior_insight' | 'finding';

/**
 * A record's kind. With an index it is the collection that declares the ref.
 * Without one it is read from the fields each element type requires, the
 * element with the most of them first: report elements carry no kind of their
 * own except insights, and the schema is open, so a single extra field (an
 * input's `format`, an output's `options`) must not decide it.
 */
export function recordKind(record: AstraRecord, index?: ResolvedAnalysisIndex): RecordKind {
  const located = index ? locateRecord(index, record.ref) : undefined;
  if (located) return located.kind;
  if (record.kind === 'prior_insight' || record.kind === 'finding') return record.kind;
  if (typeof record.type === 'string' && typeof record.format === 'string' && Array.isArray(record.decisions)) {
    return 'output';
  }
  return typeof record.path === 'string' && !Array.isArray(record.options) ? 'input' : 'decision';
}

/** A short display identifier; navigation always uses the complete ref. */
export function recordId(record: AstraRecord): string {
  return record.ref.split('.').at(-1) ?? record.ref;
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return trimmed;
}

export function analysisTitle(analysis: Analysis): string {
  return nonEmpty(analysis.label) ?? nonEmpty(analysis.key) ?? 'Analysis';
}

export function recordTitle(record: AstraRecord): string {
  return nonEmpty(record.label) ?? recordId(record);
}

/** The option `universeRef` selects for a decision, read through the SDK; without a selection nothing is. */
export function selectedOptionLabel(index: ResolvedAnalysisIndex, decision: Decision, universeRef?: string): string {
  const option = universeRef === undefined ? undefined : getSelectedOption(index, universeRef, decision.ref);
  return option ? option.label ?? option.id : 'Not selected';
}

export function isInsight(record: AstraRecord | undefined): record is Insight {
  return record?.kind === 'prior_insight' || record?.kind === 'finding';
}

export function isOutput(record: AstraRecord | undefined): record is Output {
  return Boolean(record && recordKind(record) === 'output');
}

/** Figures and tables get the reader layout; everything else is a single-column detail. */
export function isVisualOutput(output: Output): boolean {
  return output.type === 'figure' || output.type === 'table';
}

/** Pluralises a count with the given singular/plural nouns. */
export function countLabel(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Where an input comes from: its repository path. */
export function inputSourceLabel(record: Input): string {
  return record.path;
}

/** A decision tag's display label: the host's, or the tag itself in sentence case. */
export function decisionTagLabel(tag: string, labels: Readonly<Record<string, string>>): string {
  return labels[tag]
    ?? tag.replace(/_/g, ' ').replace(/^./, (character: string) => character.toUpperCase());
}
