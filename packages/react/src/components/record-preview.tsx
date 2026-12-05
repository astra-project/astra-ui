import { getSelectedOption } from '@astra-spec/sdk/reports';
import type { AstraRecord } from '../model/records.js';
import { KindGlyph } from '../primitives/kind-glyph.js';
import type {
  ResolvedAnalysisIndex,
  ResolvedAnalysis,
  Analysis,
  Decision,
  Evidence,
  Input,
  Insight,
  Output,
  StatusReport,
} from '@astra-spec/sdk/reports';
import { forwardRef, useState, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { cn } from '../lib/cn.js';
import { useLabels } from '../lib/labels.js';
import { doiHref } from '../model/doi.js';
import { analysisTitle, recordTitle, recordKind, recordId, isInsight, isOutput } from '../model/records.js';
import { decisionInsights, outputResult, outputInputs, findingEvidence, type FindingEvidenceLink } from '../model/relations.js';
import { defaultUniverseRef } from '../model/universes.js';
import { resultStatus } from '../model/output-status.js';
import { Prose } from '../primitives/prose.js';
import type { TextRenderer } from '../lib/prose.js';
import { type SurfaceKind } from '../model/kind.js';
import { SurfaceHeader } from '../primitives/surface-header.js';
import type { ArtifactRenderer } from './artifact-preview.js';
import { primaryLiteratureEvidence } from '../model/papers.js';
import type { OpenRecordHandler } from '../lib/detail-stack.js';

export interface RecordPreviewTarget {
  record: AstraRecord;
  analysis: Analysis;
  universeRef?: string | undefined;
}

export interface RecordPreviewReference {
  target: RecordPreviewTarget;
  /** Default record trigger. A host may wrap it in another PreviewPopover. */
  trigger: ReactElement;
}

export type RecordPreviewReferenceRenderer = (
  reference: RecordPreviewReference,
) => ReactNode;

export interface RecordPreviewCitationContext {
  evidence: Evidence;
  record: Insight;
}

export type RecordPreviewCitationRenderer = (
  doi: string,
  context: RecordPreviewCitationContext,
) => ReactNode;

export type RecordPreviewEntry =
  | {
      kind: 'record';
      record: AstraRecord;
      analysis: Analysis;
    }
  | {
      kind: 'analysis';
      analysis: Analysis;
      href?: string | undefined;
    }
  | {
      kind: 'value';
      record: Output | Decision;
      analysis: Analysis;
      value: ReactNode;
      unit?: string | undefined;
      column?: string | undefined;
      filter?: string | undefined;
      product?: string | undefined;
      selection?: string | undefined;
    };

export interface RecordPreviewProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  entry: RecordPreviewEntry;
  document: ResolvedAnalysis;
  index: ResolvedAnalysisIndex;
  universeRef?: string | undefined;
  statusReport?: StatusReport | undefined;
  renderArtifact?: ArtifactRenderer | undefined;
  renderText?: TextRenderer | undefined;
  renderCitation?: RecordPreviewCitationRenderer | undefined;
  /** Opens the full record surface when a related-record trigger is activated. */
  onOpenRecord?: OpenRecordHandler | undefined;
  /** Optional navigation for an analysis preview. The callback receives only a safe HTTP(S) or relative href. */
  onOpenAnalysis?: ((analysis: Analysis, href?: string) => void) | undefined;
  /** Wraps related-record triggers, for example in a nested PreviewPopover. */
  renderRecordReference?: RecordPreviewReferenceRenderer | undefined;
  /** Compact decision previews show this many supporting insights before a remaining count. */
  maxSupportingInsights?: number | undefined;
  /** Draws the frame a `PreviewPopover` gives its content, for a preview set in a page. */
  framed?: boolean | undefined;
}

function claimExcerpt(claim: string): string {
  const text = claim.trim().replace(/\s+/g, ' ');
  const sentence = /^.{10,90}?[.!?](?=\s|$)/.exec(text)?.[0];
  if (sentence) return sentence;
  if (text.length <= 90) return text;
  return `${text.slice(0, 80).replace(/\s+\S*$/, '')}…`;
}

function relationTitle(record: AstraRecord): string {
  if (isInsight(record) && !record.label) {
    return claimExcerpt(record.claim) || recordId(record);
  }
  return recordTitle(record);
}

function KindEyebrow({ kind, label }: { kind: SurfaceKind; label: ReactNode }) {
  return (
    <span className="astra-record-preview__kind">
      <KindGlyph kind={kind} />
      {label}
    </span>
  );
}

function PreviewHeader({
  kind,
  kindLabel,
  title,
}: {
  kind?: SurfaceKind | undefined;
  kindLabel: ReactNode;
  title?: ReactNode | undefined;
}) {
  return (
    <SurfaceHeader
      density="compact"
      kind={kind}
      titleAs="h3"
      eyebrow={kind ? <KindEyebrow kind={kind} label={kindLabel} /> : kindLabel}
      title={title}
      className="astra-record-preview__header"
    />
  );
}

function Citation({
  evidence,
  record,
  renderCitation,
}: {
  evidence: Evidence;
  record: Insight;
  renderCitation?: RecordPreviewCitationRenderer | undefined;
}) {
  const doi = evidence.doi;
  if (!doi) return null;
  return (
    <div className="astra-record-preview__citation">
      {renderCitation ? (
        renderCitation(doi, { evidence, record })
      ) : (
        <a href={doiHref(doi)} target="_blank" rel="noreferrer">
          {doi} <span aria-hidden="true">↗</span>
        </a>
      )}
    </div>
  );
}

function RelatedRecord({
  record,
  index,
  onOpenRecord,
  renderRecordReference,
  universeRef,
  detail,
}: {
  record: AstraRecord;
  index: ResolvedAnalysisIndex;
  universeRef?: string | undefined;
  onOpenRecord?: OpenRecordHandler | undefined;
  renderRecordReference?: RecordPreviewReferenceRenderer | undefined;
  detail?: ReactNode | undefined;
}) {
  const labels = useLabels();
  const analysis = index.elementByRef.get(record.ref)?.analysis;
  const label = relationTitle(record);
  const kind = recordKind(record, index);
  const copy = (
    <>
      <KindGlyph className="astra-record-preview__relation-glyph" kind={kind} />
      <span className="astra-record-preview__relation-label">{label}</span>
      {detail != null ? (
        <small className="astra-record-preview__relation-detail">{detail}</small>
      ) : null}
    </>
  );
  const trigger =
    analysis && onOpenRecord ? (
      <button
        type="button"
        className="astra-record-preview__relation-trigger"
        data-kind={kind}
        aria-label={labels.preview.openRecord(labels.kinds[kind], label)}
        onClick={() => {
          onOpenRecord(record, analysis, universeRef);
        }}
      >
        {copy}
      </button>
    ) : (
      <span className="astra-record-preview__relation-trigger" data-kind={kind}>
        {copy}
      </span>
    );
  if (!analysis || !renderRecordReference) return trigger;
  return renderRecordReference({ target: { record, analysis, universeRef }, trigger });
}

interface SharedPreviewProps {
  document: ResolvedAnalysis;
  index: ResolvedAnalysisIndex;
  universeRef?: string | undefined;
  statusReport?: StatusReport | undefined;
  renderArtifact?: ArtifactRenderer | undefined;
  renderText?: TextRenderer | undefined;
  renderCitation?: RecordPreviewCitationRenderer | undefined;
  onOpenRecord?: OpenRecordHandler | undefined;
  renderRecordReference?: RecordPreviewReferenceRenderer | undefined;
}

function DecisionOptions({
  record,
  selectedId,
  reasons,
  renderText,
}: {
  record: Decision;
  selectedId: string | undefined;
  /** Strikes an excluded option through and prints why it was set aside. */
  reasons?: boolean | undefined;
  renderText?: TextRenderer | undefined;
}) {
  const labels = useLabels();
  return (
    <ul className="astra-record-preview__options" data-reasons={reasons ? '' : undefined}>
      {record.options.map((option) => {
        const selected = option.id === selectedId;
        return (
          <li
            key={option.id}
            data-selected={selected ? '' : undefined}
            data-unselected={selected ? undefined : ''}
            data-excluded={option.excluded ? '' : undefined}
          >
            <span aria-hidden="true">{selected ? '●' : '○'}</span>
            <span className="astra-record-preview__option-status">
              {labels.preview.optionStatus(selected, Boolean(option.excluded))}
            </span>
            <strong>{option.label}</strong>
            {reasons && option.excluded ? (
              <div className="astra-record-preview__option-reason">
                <Prose text={option.excluded} renderText={renderText} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function DecisionPreview({
  record,
  index,
  universeRef,
  renderText,
  onOpenRecord,
  renderRecordReference,
  maxSupportingInsights,
}: SharedPreviewProps & {
  record: Decision;
  maxSupportingInsights: number;
}) {
  const labels = useLabels();
  const supporting = decisionInsights(index, record, universeRef);
  const selectedId = universeRef ? getSelectedOption(index, universeRef, record.ref)?.id : undefined;
  const shown = supporting.slice(0, maxSupportingInsights);
  const remaining = supporting.length - shown.length;
  return (
    <>
      <PreviewHeader
        kind="decision"
        kindLabel={labels.kinds.decision}
        title={recordTitle(record)}
      />
      <div className="astra-record-preview__body">
        {record.rationale ? (
          <div className="astra-record-preview__description">
            <Prose
              text={record.rationale}
              field="rationale"
              renderText={renderText}
            />
          </div>
        ) : null}
        {record.options.length ? (
          <section className="astra-record-preview__section">
            <h4>{labels.preview.optionDetail}</h4>
            <DecisionOptions record={record} selectedId={selectedId} />
          </section>
        ) : null}
        {supporting.length ? (
          <section className="astra-record-preview__section">
            <h4>{labels.preview.supportedBy}</h4>
            <ul className="astra-record-preview__relations">
              {shown.map((insight) => (
                <li key={insight.ref} data-kind={insight.kind}>
                  <RelatedRecord
                    record={insight}
                    universeRef={universeRef}
                    index={index}
                    onOpenRecord={onOpenRecord}
                    renderRecordReference={renderRecordReference}
                  />
                </li>
              ))}
              {remaining > 0 ? (
                <li className="astra-record-preview__remaining">
                  {labels.preview.remainingDecisionDetails(remaining)}
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}

function FindingPreview({
  record,
  index,
  universeRef,
  statusReport,
  renderArtifact,
  renderText,
  renderCitation,
  onOpenRecord,
  renderRecordReference,
}: SharedPreviewProps & { record: Insight }) {
  const labels = useLabels();
  const links = findingEvidence(index, record, universeRef);
  return (
    <>
      <PreviewHeader
        kind="finding"
        kindLabel={labels.kinds.finding}
        title={recordTitle(record)}
      />
      <div className="astra-record-preview__body">
        <div className="astra-record-preview__claim">
          <Prose text={record.claim} field="claim" renderText={renderText} />
        </div>
        {record.scope ? (
          <span className="astra-record-preview__scope">
            <Prose text={record.scope} renderText={renderText} />
          </span>
        ) : null}
        {record.description ? (
          <div className="astra-record-preview__description">
            <Prose text={record.description} field="description" renderText={renderText} />
          </div>
        ) : null}
        {record.evidence.length ? (
          <section className="astra-record-preview__section">
            <h4>{labels.preview.evidence}</h4>
            <ul className="astra-record-preview__evidence">
              {record.evidence.flatMap((evidence, indexInRecord) => {
                // Evidence citing nothing here — DOI-only, or bound only in other
                // universes — still has its quote and citation, but no result.
                const cited = links.filter((link) => link.evidence === evidence);
                const rows: (FindingEvidenceLink | undefined)[] = cited.length ? cited : evidence.quote || evidence.doi ? [undefined] : [];
                return rows.map((link, citationIndex) => {
                  const output = link?.output;
                  const artifact =
                    output && renderArtifact
                      ? renderArtifact(output, {
                          compact: true,
                          result: link.result,
                          universeRef: link.universeRef,
                          status: resultStatus(statusReport, link.result),
                        })
                      : null;
                  return (
                    <li key={`${indexInRecord}-${citationIndex}`}>
                      {artifact != null ? <div className="astra-record-preview__artifact">{artifact}</div> : null}
                      {output ? (
                        <RelatedRecord
                          record={output}
                          universeRef={link.universeRef}
                          index={index}
                          detail={output.type}
                          onOpenRecord={onOpenRecord}
                          renderRecordReference={renderRecordReference}
                        />
                      ) : link && evidence.artifact ? (
                        <span className="astra-record-preview__relation-trigger" data-kind="output">
                          <KindGlyph className="astra-record-preview__relation-glyph" kind="output" />
                          <span className="astra-record-preview__relation-label">{evidence.artifact}</span>
                        </span>
                      ) : null}
                      {evidence.quote ? (
                        <blockquote className="astra-record-preview__quote">
                          <Prose text={evidence.quote.exact} field="quote" renderText={renderText} />
                        </blockquote>
                      ) : null}
                      <Citation evidence={evidence} record={record} renderCitation={renderCitation} />
                    </li>
                  );
                });
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}

function InsightPreview({ record, renderText, renderCitation }: SharedPreviewProps & { record: Insight }) {
  const labels = useLabels();
  const source = primaryLiteratureEvidence(record);
  return (
    <>
      <PreviewHeader
        kind="prior_insight"
        kindLabel={labels.kinds.prior_insight}
      />
      <div className="astra-record-preview__body">
        <div className="astra-record-preview__description">
          <Prose text={record.claim} field="claim" renderText={renderText} />
        </div>
        {source?.quote ? (
          <blockquote className="astra-record-preview__quote">
            <Prose
              text={source.quote.exact}
              field="quote"
              renderText={renderText}
            />
          </blockquote>
        ) : null}
        {source ? (
          <Citation
            evidence={source}
            record={record}
            renderCitation={renderCitation}
          />
        ) : null}
      </div>
    </>
  );
}

function OutputRecordPreview({
  record,
  index,
  universeRef,
  statusReport,
  renderArtifact,
  renderText,
}: SharedPreviewProps & { record: Output }) {
  const labels = useLabels();
  const result = outputResult(index, record, universeRef);
  const inputNames = outputInputs(index, record, universeRef).map((link) =>
    link.record ? recordTitle(link.record) : link.ref,
  );
  const recipe = result?.command;
  const flow = [inputNames.length ? inputNames.join(', ') : undefined, recipe, record.ref].filter(
    (value): value is string => Boolean(value),
  );
  const artifact = renderArtifact
    ? renderArtifact(record, {
        compact: true,
        result,
        universeRef,
        status: resultStatus(statusReport, result),
      })
    : null;
  return (
    <>
      <PreviewHeader
        kind="output"
        kindLabel={labels.kinds.output}
        title={recordTitle(record)}
      />
      <div className="astra-record-preview__body">
        {record.description ? (
          <div className="astra-record-preview__description">
            <Prose
              text={record.description}
              field="description"
              renderText={renderText}
            />
          </div>
        ) : null}
        {artifact != null ? (
          <div className="astra-record-preview__artifact">
            {artifact}
          </div>
        ) : null}
        {flow.length > 1 ? (
          <section className="astra-record-preview__section">
            <h4>{labels.preview.provenance}</h4>
            <ol className="astra-record-preview__flow">
              {flow.map((node, indexInFlow) => (
                <li key={`${node}-${indexInFlow}`}>
                  <code>{node}</code>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </>
  );
}

function InputPreview({ record, renderText }: SharedPreviewProps & { record: Input }) {
  const labels = useLabels();
  const source = record.path;
  return (
    <>
      <PreviewHeader
        kind="input"
        kindLabel={labels.kinds.input}
        title={recordTitle(record)}
      />
      <div className="astra-record-preview__body">
        {record.description ? (
          <div className="astra-record-preview__description">
            <Prose
              text={record.description}
              field="description"
              renderText={renderText}
            />
          </div>
        ) : null}
        {source ? (
          <section className="astra-record-preview__section">
            <h4>{labels.preview.source}</h4>
            <code className="astra-record-preview__source">{source}</code>
          </section>
        ) : null}
      </div>
    </>
  );
}

function RecordEntryPreview({
  record,
  maxSupportingInsights,
  ...shared
}: SharedPreviewProps & {
  record: AstraRecord;
  maxSupportingInsights: number;
}) {
  switch (recordKind(record, shared.index)) {
    case 'decision':
      return <DecisionPreview {...shared} record={record as Decision} maxSupportingInsights={maxSupportingInsights} />;
    case 'finding':
      return <FindingPreview {...shared} record={record as Insight} />;
    case 'prior_insight':
      return <InsightPreview {...shared} record={record as Insight} />;
    case 'output':
      return <OutputRecordPreview {...shared} record={record as Output} />;
    case 'input':
      return <InputPreview {...shared} record={record as Input} />;
  }
}

function AnalysisPreview({
  analysis,
  href,
  renderText,
  onOpenAnalysis,
}: {
  analysis: Analysis;
  href?: string | undefined;
  renderText?: TextRenderer | undefined;
  onOpenAnalysis?: ((analysis: Analysis, href?: string) => void) | undefined;
}) {
  const labels = useLabels();
  const title = analysisTitle(analysis);
  const safeHref = (() => {
    if (!href) return undefined;
    try {
      const parsed = new URL(href, 'https://astra-ui.invalid/');
      return parsed.protocol === 'http:' || parsed.protocol === 'https:'
        ? href
        : undefined;
    } catch {
      return undefined;
    }
  })();
  let titleNode: ReactNode = title;
  if (onOpenAnalysis) {
    titleNode = (
      <button
        type="button"
        className="astra-record-preview__analysis-link"
        onClick={() => {
          onOpenAnalysis(analysis, safeHref);
        }}
      >
        {title}
      </button>
    );
  } else if (safeHref) {
    titleNode = (
      <a className="astra-record-preview__analysis-link" href={safeHref}>
        {title}
      </a>
    );
  }
  return (
    <>
      <PreviewHeader
        kind="analysis"
        kindLabel={labels.kinds.analysis}
        title={titleNode}
      />
      <div className="astra-record-preview__body">
        {analysis.description ? (
          <div className="astra-record-preview__description">
            <Prose
              text={analysis.description}
              field="description"
              renderText={renderText}
            />
          </div>
        ) : null}
        <p className="astra-record-preview__counts">
          {labels.sectionCount('decisions', analysis.decisions.length)}
          {' · '}
          {labels.sectionCount('outputs', analysis.outputs.length)}
        </p>
      </div>
    </>
  );
}

function ValuePreview({
  entry,
  renderText,
}: {
  entry: Extract<RecordPreviewEntry, { kind: 'value' }>;
  renderText?: TextRenderer | undefined;
}) {
  const labels = useLabels();
  const { record } = entry;
  const kindLabel = isOutput(record) ? labels.kinds.output : labels.kinds.decision;
  const description = isOutput(record) ? record.description : record.rationale;
  return (
    <>
      <PreviewHeader
        kindLabel={kindLabel}
        title={
          <span className="astra-record-preview__value">
            {entry.value}
            {entry.unit ? (
              <small className="astra-record-preview__unit"> {entry.unit}</small>
            ) : null}
          </span>
        }
      />
      <div className="astra-record-preview__body">
        {entry.column ||
        entry.filter ||
        entry.product ||
        entry.selection ? (
          <div className="astra-record-preview__selection">
            {entry.column ? <code>{entry.column}</code> : null}
            {entry.filter ? <span>{entry.filter}</span> : null}
            {entry.selection ? <code>{entry.selection}</code> : null}
            {entry.product ? (
              <span>{labels.preview.valueSource(entry.product)}</span>
            ) : null}
          </div>
        ) : null}
        {description ? (
          <div className="astra-record-preview__description">
            <Prose text={description} field={isOutput(record) ? 'description' : 'rationale'} renderText={renderText} />
          </div>
        ) : null}
      </div>
    </>
  );
}

function previewKind(entry: RecordPreviewEntry, index: ResolvedAnalysisIndex): SurfaceKind {
  if (entry.kind === 'analysis') return 'analysis';
  return recordKind(entry.record, index);
}

/**
 * Compact, positioning-agnostic preview content for resolved records,
 * analyses, and inline values. Pair it with PreviewPopover or render it inline.
 */
export const RecordPreview = forwardRef<HTMLElement, RecordPreviewProps>(function RecordPreview(
  {
    entry,
    document,
    index,
    universeRef,
    statusReport,
    renderArtifact,
    renderText,
    renderCitation,
    onOpenRecord,
    onOpenAnalysis,
    renderRecordReference,
    maxSupportingInsights = 3,
    framed,
    className,
    ...props
  },
  ref,
) {
  const maximum = Number.isFinite(maxSupportingInsights)
    ? Math.max(0, Math.floor(maxSupportingInsights))
    : Number.MAX_SAFE_INTEGER;
  const shared: SharedPreviewProps = {
    document,
    index,
    // Without a universe a record shows in the first that evaluates it, as in the inventory.
    universeRef: universeRef ?? defaultUniverseRef(index, entry.analysis),
    statusReport,
    renderArtifact,
    renderText,
    renderCitation,
    onOpenRecord,
    renderRecordReference,
  };
  return (
    <article
      data-slot="record-preview"
      data-entry-kind={entry.kind}
      data-value-product={entry.kind === 'value' && entry.product ? '' : undefined}
      data-kind={previewKind(entry, index)}
      data-framed={framed ? '' : undefined}
      {...props}
      ref={ref}
      className={cn('astra-record-preview', className)}
    >
      {entry.kind === 'record' ? (
        <RecordEntryPreview {...shared} record={entry.record} maxSupportingInsights={maximum} />
      ) : entry.kind === 'analysis' ? (
        <AnalysisPreview
          analysis={entry.analysis}
          href={entry.href}
          renderText={renderText}
          onOpenAnalysis={onOpenAnalysis}
        />
      ) : (
        <ValuePreview entry={entry} renderText={renderText} />
      )}
    </article>
  );
});

const DECISION_VIEWS = ['rationale', 'options', 'evidence'] as const;

export type DecisionCardView = (typeof DECISION_VIEWS)[number];

export interface DecisionCardProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
    Pick<
      RecordPreviewProps,
      'index' | 'universeRef' | 'renderText' | 'renderCitation' | 'onOpenRecord' | 'renderRecordReference'
    > {
  record: Decision;
  analysis: Analysis;
  /** The view shown first. Without it, or when the decision has nothing for it, the first view that has content. */
  defaultView?: DecisionCardView | undefined;
}

/**
 * A decision set in a page, in the frame of its preview: its rationale, its
 * options with the reason each excluded one was set aside, and the insights
 * behind it, one view at a time.
 */
export const DecisionCard = forwardRef<HTMLElement, DecisionCardProps>(function DecisionCard(
  {
    record,
    analysis,
    index,
    universeRef,
    renderText,
    renderCitation,
    onOpenRecord,
    renderRecordReference,
    defaultView,
    className,
    ...props
  },
  ref,
) {
  const labels = useLabels();
  const [chosen, setChosen] = useState(defaultView);
  // Without a universe a decision shows in the first that evaluates it, as its preview does.
  const viewed = universeRef ?? defaultUniverseRef(index, analysis);
  const selected = viewed ? getSelectedOption(index, viewed, record.ref) : undefined;
  const supporting = decisionInsights(index, record, viewed);
  const panels: Record<DecisionCardView, ReactNode> = {
    rationale: record.rationale ? (
      <div className="astra-record-preview__description">
        <Prose text={record.rationale} field="rationale" renderText={renderText} />
      </div>
    ) : null,
    options: record.options.length ? (
      <DecisionOptions record={record} selectedId={selected?.id} reasons renderText={renderText} />
    ) : null,
    evidence: supporting.length ? (
      <ul className="astra-record-preview__evidence">
        {supporting.map((insight) => {
          const source = primaryLiteratureEvidence(insight);
          return (
            <li key={insight.ref}>
              <RelatedRecord
                record={insight}
                universeRef={viewed}
                index={index}
                onOpenRecord={onOpenRecord}
                renderRecordReference={renderRecordReference}
              />
              {/* An unlabelled insight is already named by its claim. */}
              {insight.label ? (
                <div className="astra-record-preview__note">
                  <Prose text={insight.claim} field="claim" renderText={renderText} />
                </div>
              ) : null}
              {source ? <Citation evidence={source} record={insight} renderCitation={renderCitation} /> : null}
            </li>
          );
        })}
      </ul>
    ) : null,
  };
  const views = DECISION_VIEWS.filter((name) => panels[name] != null);
  const view = chosen && views.includes(chosen) ? chosen : views[0];
  return (
    <article
      data-slot="decision-card"
      data-kind="decision"
      data-framed=""
      {...props}
      ref={ref}
      className={cn('astra-record-preview', className)}
    >
      <PreviewHeader kind="decision" kindLabel={labels.kinds.decision} title={recordTitle(record)} />
      <div className="astra-record-preview__body">
        {views.length > 1 ? (
          <div className="astra-record-preview__views" role="group" aria-label={labels.preview.decisionViews}>
            {views.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === view}
                onClick={() => {
                  setChosen(name);
                }}
              >
                {labels.preview[name]}
              </button>
            ))}
          </div>
        ) : null}
        {view ? <div className="astra-record-preview__view">{panels[view]}</div> : null}
        {record.options.length ? (
          <p className="astra-record-preview__outcome">
            {labels.preview.decisionOutcome(selected?.label ?? selected?.id, record.options.length)}
          </p>
        ) : null}
      </div>
    </article>
  );
});
