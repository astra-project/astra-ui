import { resultStatus, type OutputContext } from '../model/output-status.js';
import { getSelectedOption } from '@astra-spec/sdk/reports';
import type {
  ResolvedAnalysisIndex,
  ResolvedAnalysis,
  Analysis,
  Decision,
  Insight,
  Output,
  StatusReport,
} from '@astra-spec/sdk/reports';
import type { ReactNode } from 'react';
import { locateRecord } from '../model/locate-record.js';
import { findPaper, paperForDoi, paperMetadataFor, type InventoryPaper, type InventoryPaperMetadataMap } from '../model/papers.js';
import { isInsight, isVisualOutput, recordTitle } from '../model/records.js';
import { decisionInsights, findingEvidence, informedDecisions, outputRelations, outputResult } from '../model/relations.js';
import { defaultUniverseRef } from '../model/universes.js';
import { useLabels } from '../lib/labels.js';
import type { ArtifactRenderer } from './artifact-preview.js';
import { DetailDialog, type DetailDialogProps, type DialogLayout } from '../primitives/dialog.js';
import type { SurfaceKind } from '../model/kind.js';
import type { TextRenderer } from '../lib/prose.js';
import { DecisionDetail } from './decision-detail.js';
import type { DetailEntry, OpenRecordHandler } from '../lib/detail-stack.js';
import { FindingDetail } from './finding-detail.js';
import { InputDetail } from './input-detail.js';
import { InsightDetail } from './insight-detail.js';
import { primaryLiteratureEvidence } from '../model/papers.js';
import { OutputDetail, OutputDialogActions, type OpenArtifactHandler } from './output-detail.js';
import { useOutputExpanded } from '../lib/use-output-expanded.js';
import { PaperDetail, PaperDialogActions, type OpenPaperFileHandler } from './paper-detail.js';
import type { PdfJsLoader } from '../lib/pdf-runtime.js';

export interface RecordDialogProps extends Pick<DetailDialogProps, 'mode' | 'backText' | 'className' | 'onBack' | 'onClose'> {
  entry: DetailEntry;
  document: ResolvedAnalysis;
  index: ResolvedAnalysisIndex;
  /**
   * The universe being viewed. A record entry pinned to another shows that one
   * instead; without either, the first that evaluates the entry's analysis.
   */
  universeRef?: string | undefined;
  statusReport?: StatusReport | undefined;
  /** Papers in scope, from `collectInventoryPapers()`; needed for paper entries and insight sources. */
  papers?: readonly InventoryPaper[] | undefined;
  paperMetadata?: InventoryPaperMetadataMap | undefined;
  renderArtifact?: ArtifactRenderer | undefined;
  /** Host renderer for recorded output provenance, shown below Recipe. */
  renderProvenance?: ((output: Output, context: OutputContext) => ReactNode) | undefined;
  /** Host-provided link to the current code file, shown beside Recipe. */
  renderCodeLink?: ((output: Output, context: OutputContext) => ReactNode) | undefined;
  renderText?: TextRenderer | undefined;
  loadPdfJs?: PdfJsLoader | undefined;
  onOpenPaperFile?: OpenPaperFileHandler | undefined;
  onOpenArtifact?: OpenArtifactHandler | undefined;
  onFetchPaper?: ((doi: string) => void) | undefined;
  /**
   * Navigation to another record from within the detail (drill-down). Its
   * `universeRef` is a pin: a pinned link's universe, or else this entry's own
   * pin, which every record opened from a pinned entry keeps. Absent, the
   * record follows the viewed universe.
   */
  onOpenRecord?: OpenRecordHandler | undefined;
  onOpenPaper?: ((doi: string, analysis: Analysis, focusInsightRef?: string) => void) | undefined;
  /** Body rendered (inside the dialog shell) when the entry no longer resolves, e.g. after a document refresh; nothing renders without it. */
  fallback?: ReactNode | undefined;
}

interface Chrome {
  kind: SurfaceKind;
  kindLabel: ReactNode;
  title: ReactNode;
  layout?: DialogLayout | undefined;
  actions?: ReactNode | undefined;
  body: ReactNode;
}

/**
 * Renders the right detail dialog for a stack entry, deriving relations,
 * evidence, insights, and papers from the index. One persistent dialog
 * element hosts every kind, so drilling down keeps focus and the top layer.
 */
export function RecordDialog({
  entry,
  document,
  index,
  universeRef: parentUniverseRef,
  statusReport,
  papers = [],
  paperMetadata = {},
  renderArtifact,
  renderProvenance,
  renderCodeLink,
  renderText,
  loadPdfJs,
  onOpenPaperFile,
  onOpenArtifact,
  onFetchPaper,
  onOpenRecord,
  onOpenPaper,
  fallback = null,
  ...dialog
}: RecordDialogProps) {
  const labels = useLabels();
  const analysis = index.analysisByKey.get(entry.analysisKey);
  const pin = entry.kind === 'record' ? entry.universeRef : undefined;
  const universeRef = pin ?? parentUniverseRef ?? (analysis && defaultUniverseRef(index, analysis));
  const located = entry.kind === 'record' ? locateRecord(index, entry.ref) : undefined;
  // Papers are looked up in the host's list first, then derived for the
  // entry's own analysis: a record reached by drill-down may cite a paper the
  // viewed analysis does not list.
  const paper = entry.kind === 'paper' && analysis
    ? findPaper(papers, entry.doi) ?? paperForDoi(document, index, analysis, entry.doi, paperMetadata)
    : undefined;
  const output = located?.kind === 'output' ? located.record : undefined;
  const result = output ? outputResult(index, output, universeRef) : undefined;
  const status = resultStatus(statusReport, result);
  const [expanded, setExpanded] = useOutputExpanded(output ?? PLACEHOLDER_OUTPUT, undefined, result?.id);

  const openRecord: OpenRecordHandler | undefined = onOpenRecord && ((record, owner, universe) => {
    onOpenRecord(record, owner, universe ?? pin);
  });
  const openByRef = (ref: string) => {
    const target = locateRecord(index, ref);
    if (target) openRecord?.(target.record, target.analysis);
  };
  const openInsight = (insight: Insight) => { openByRef(insight.ref); };
  const openDecision = (decision: Decision) => { openByRef(decision.ref); };

  let chrome: Chrome | undefined;
  if (entry.kind === 'paper' && paper && analysis) {
    const focusRecord = entry.focusInsightRef ? locateRecord(index, entry.focusInsightRef)?.record : undefined;
    chrome = {
      kind: 'paper',
      kindLabel: labels.kinds.paper,
      title: paper.title,
      layout: 'reader',
      actions: <PaperDialogActions record={paper} onOpenPaperFile={onOpenPaperFile} />,
      body: (
        <PaperDetail
          record={paper}
          metadata={paperMetadataFor(paper.doi, paperMetadata)}
          focusInsight={isInsight(focusRecord) ? focusRecord : undefined}
          renderText={renderText}
          loadPdfJs={loadPdfJs}
          onFetchPaper={onFetchPaper}
          onOpenInsight={openInsight}
          onOpenDecision={openDecision}
        />
      ),
    };
  } else if (located && analysis) {
    const { record, kind } = located;
    switch (kind) {
      case 'output': {
        chrome = {
          kind: 'output',
          kindLabel: record.type,
          title: recordTitle(record),
          layout: isVisualOutput(record) ? 'reader' : undefined,
          actions: (
            <OutputDialogActions
              record={record}
              result={result}
              status={status}
              universeRef={universeRef}
              onOpenArtifact={onOpenArtifact}
              expanded={expanded}
              onExpandedChange={setExpanded}
            />
          ),
          body: (
            <OutputDetail
              record={record}
              relations={outputRelations(index, record, universeRef)}
              result={result}
              status={status}
              universeRef={universeRef}
              renderArtifact={renderArtifact}
              renderProvenance={renderProvenance}
              renderCodeLink={renderCodeLink}
              renderText={renderText}
              onOpenRecord={openRecord}
              expanded={expanded}
              onExpandedChange={setExpanded}
            />
          ),
        };
        break;
      }
      case 'input':
        chrome = {
          kind: 'input',
          kindLabel: labels.kinds.input,
          title: recordTitle(record),
          body: <InputDetail record={record} renderText={renderText} />,
        };
        break;
      case 'decision':
        chrome = {
          kind: 'decision',
          kindLabel: labels.kinds.decision,
          title: recordTitle(record),
          body: (
            <DecisionDetail
              record={record}
              insights={decisionInsights(index, record, universeRef)}
              selectedOptionId={universeRef ? getSelectedOption(index, universeRef, record.ref)?.id : undefined}
              renderText={renderText}
              onOpenInsight={openInsight}
            />
          ),
        };
        break;
      case 'finding':
        chrome = {
          kind: 'finding',
          kindLabel: labels.kinds.finding,
          // The claim is a paragraph, not a name: it leads the body instead,
          // where it can wrap. The header takes the record's own name, as
          // every other kind does.
          title: recordTitle(record),
          body: (
            <FindingDetail
              record={record}
              evidence={findingEvidence(index, record, universeRef)}
              statusReport={statusReport}
              renderText={renderText}
              renderArtifact={renderArtifact}
              onOpenRecord={openRecord}
            />
          ),
        };
        break;
      case 'prior_insight': {
        // The same rule InsightDetail displays by, so the passage it shows
        // and the paper this opens come from one evidence entry.
        const sourceDoi = primaryLiteratureEvidence(record)?.doi;
        const sourcePaper = sourceDoi
          ? findPaper(papers, sourceDoi) ?? paperForDoi(document, index, located.analysis, sourceDoi, paperMetadata)
          : undefined;
        chrome = {
          kind: 'prior_insight',
          kindLabel: labels.kinds.prior_insight,
          title: recordTitle(record),
          body: (
            <InsightDetail
              record={record}
              decisions={informedDecisions(document, record)}
              renderText={renderText}
              onOpenSource={sourcePaper && onOpenPaper
                ? () => { onOpenPaper(sourcePaper.doi, analysis, record.ref); }
                : undefined}
              onOpenDecision={openDecision}
            />
          ),
        };
        break;
      }
    }
  }

  if (!chrome) {
    if (fallback == null) return null;
    return (
      <DetailDialog {...dialog} kind="analysis" title={labels.notFound} closeLabel={labels.close}>
        {fallback}
      </DetailDialog>
    );
  }
  return (
    <DetailDialog
      {...dialog}
      kind={chrome.kind}
      layout={chrome.layout}
      kindLabel={chrome.kindLabel}
      title={chrome.title}
      closeLabel={labels.closeRecord(labels.kinds[chrome.kind])}
      actions={chrome.actions}
    >
      {chrome.body}
    </DetailDialog>
  );
}

const PLACEHOLDER_OUTPUT: Output = { ref: '', type: 'file', format: 'bin', tags: [], decisions: [] };
