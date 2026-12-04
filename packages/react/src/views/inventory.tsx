import type { AstraRecord } from '../model/records.js';
import {
  indexResolvedAnalysis,
  type ResolvedAnalysisIndex,
  type ResolvedAnalysis,
  type Analysis,
  type Output,
  type StatusReport,
} from '@astra-spec/sdk/reports';
import { forwardRef, useEffect, useMemo, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { collectInventoryPapers, findPaper, paperForDoi, type InventoryPaper, type InventoryPaperMetadataMap } from '../model/papers.js';
import { locateRecord } from '../model/locate-record.js';
import { analysisUniverses, universeTitles } from '../model/universes.js';
import type { OpenArtifactHandler } from '../components/output-detail.js';
import { cn } from '../lib/cn.js';
import { LabelsProvider, useLabels, type AstraLabelOverrides } from '../lib/labels.js';
import type { OpenPaperFileHandler } from '../components/paper-detail.js';
import type { PdfJsLoader } from '../lib/pdf-runtime.js';
import type { OutputContext } from '../model/output-status.js';
import { RecordDialog } from '../components/record-dialog.js';
import { useDetailStack, type DetailEntry } from '../lib/detail-stack.js';
import type { ArtifactRenderer } from '../components/artifact-preview.js';
import { DialogProvider, type DialogMode } from '../primitives/dialog.js';
import type { TextRenderer } from '../lib/prose.js';
import { DecisionsList } from '../blocks/decisions-list.js';
import { AnalysisTree } from '../blocks/analysis-tree.js';
import { FindingsList } from '../blocks/findings-list.js';
import { InputsList } from '../blocks/inputs-list.js';
import { OutputsList } from '../blocks/outputs-list.js';
import { PapersList } from '../blocks/papers-list.js';
import { InventoryOutline, InventorySection } from '../blocks/section.js';
import { sectionKind, type InventorySectionId } from '../model/kind.js';

export const DEFAULT_SECTIONS: readonly InventorySectionId[] = ['outputs', 'decisions', 'inputs', 'findings', 'papers'];

export interface InventoryProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  document: ResolvedAnalysis;
  /** Pass a prebuilt index to share it with the host; otherwise one is derived from `document`. */
  index?: ResolvedAnalysisIndex | undefined;
  /**
   * The requested universe (controlled); selection is client-side over the
   * complete resolved report. An analysis it does not evaluate — a declaration
   * at a commit brings universes of its own — shows its first universe, and
   * the request stands for when the view returns.
   */
  universeRef?: string | undefined;
  defaultUniverseRef?: string | undefined;
  /** The user picked a universe; a requested one an analysis cannot show is not reported as changed. */
  onUniverseChange?: ((ref: string) => void) | undefined;
  /** The SDK status report; statuses are looked up by the result each output is shown with. */
  statusReport?: StatusReport | undefined;
  /** Controlled analysis selection; pair with `onSelectAnalysis`. Omit to let Inventory navigate internally. Unknown paths show the root. */
  analysisKey?: string | undefined;
  /** Observe navigation, or update `analysisKey` when controlling selection. */
  onSelectAnalysis?: ((key: string) => void) | undefined;
  /** Which sections to show, in order. */
  sections?: readonly InventorySectionId[] | undefined;
  /** Prefix for section anchor ids, so several explorers can share a page. */
  idPrefix?: string | undefined;
  showOutline?: boolean | undefined;
  /** Show project navigation below the outline (default true). Hosts controlling `analysisKey` must pair it with `onSelectAnalysis`. */
  showHierarchy?: boolean | undefined;
  labels?: AstraLabelOverrides | undefined;
  renderArtifact?: ArtifactRenderer | undefined;
  /** Host renderer for recorded output provenance, shown below Recipe. */
  renderProvenance?: ((output: Output, context: OutputContext) => ReactNode) | undefined;
  /** Host-provided link to the current code file, shown beside Recipe. */
  renderCodeLink?: ((output: Output, context: OutputContext) => ReactNode) | undefined;
  renderText?: TextRenderer | undefined;
  loadPdfJs?: PdfJsLoader | undefined;
  onOpenPaperFile?: OpenPaperFileHandler | undefined;
  onOpenArtifact?: OpenArtifactHandler | undefined;
  paperMetadata?: InventoryPaperMetadataMap | undefined;
  /** Notify the host to fetch this DOI; update paperMetadata when complete. */
  onFetchPaper?: ((doi: string) => void) | undefined;
  decisionTagLabels?: Readonly<Record<string, string>> | undefined;
  detailMode?: DialogMode | undefined;
  /** The open detail stack (controlled); pair with `onDetailChange`. */
  detail?: DetailEntry[] | undefined;
  defaultDetail?: DetailEntry[] | undefined;
  onDetailChange?: ((next: DetailEntry[]) => void) | undefined;
  /** Extra content rendered after the built-in sections. */
  children?: ReactNode | undefined;
}

const EMPTY_PAPER_METADATA: InventoryPaperMetadataMap = {};

function entryLabel(entry: DetailEntry, papers: readonly InventoryPaper[]): string {
  return entry.kind === 'paper'
    ? findPaper(papers, entry.doi)?.title ?? entry.doi
    : entry.ref.split('.').at(-1) ?? entry.ref;
}

/**
 * The ready-made inventory page: per-kind sections, an outline, and a
 * detail dialog stack. Every piece is exported separately for hosts that
 * compose their own layout.
 */
export const Inventory = forwardRef<HTMLDivElement, InventoryProps>(function Inventory({ labels, ...props }, ref) {
  return (
    <LabelsProvider labels={labels}>
      <ExplorerBody {...props} ref={ref} />
    </LabelsProvider>
  );
});

const ExplorerBody = forwardRef<HTMLDivElement, Omit<InventoryProps, 'labels'>>(function ExplorerBody(
  {
    document,
    index: providedIndex,
    universeRef: controlledUniverse,
    defaultUniverseRef,
    onUniverseChange,
    statusReport,
    analysisKey,
    onSelectAnalysis,
    sections = DEFAULT_SECTIONS,
    idPrefix = '',
    showOutline = true,
    showHierarchy = true,
    renderArtifact,
    renderProvenance,
    renderCodeLink,
    renderText,
    loadPdfJs,
    onOpenPaperFile,
    onOpenArtifact,
    paperMetadata = EMPTY_PAPER_METADATA,
    onFetchPaper,
    decisionTagLabels = {},
    detailMode = 'modal',
    detail,
    defaultDetail,
    onDetailChange,
    className,
    children,
    ...rest
  },
  ref,
) {
  const labels = useLabels();
  const index = useMemo(() => providedIndex ?? indexResolvedAnalysis(document), [document, providedIndex]);
  const [internalAnalysisPath, setInternalAnalysisPath] = useState('');
  // Reset a removed selection so reintroducing that path does not navigate back.
  if (analysisKey === undefined && internalAnalysisPath !== '' && !index.analysisByKey.has(internalAnalysisPath)) {
    setInternalAnalysisPath('');
  }
  const analysis = index.analysisByKey.get(analysisKey ?? internalAnalysisPath) ?? index.analysisByKey.get('');
  if (!analysis) throw new Error('Resolved report has no root analysis');
  // A declaration at a commit has a separate root and universe selection.
  const universes = useMemo(() => analysisUniverses(index, analysis), [index, analysis]);
  // The user's picks, latest first. The view shows the latest one this
  // analysis can, so visiting a declaration at a commit (whose universes are
  // its own) and coming back restores the root's choice.
  const [picks, setPicks] = useState<readonly string[]>(defaultUniverseRef === undefined ? [] : [defaultUniverseRef]);
  const universeRef = (controlledUniverse === undefined ? picks : [controlledUniverse])
    .find((ref) => universes.some((candidate) => candidate.ref === ref)) ?? universes[0]?.ref;
  const universeNames = universeTitles(universes);
  const selectUniverse = (ref: string) => {
    if (controlledUniverse === undefined) setPicks((current) => [ref, ...current.filter((other) => other !== ref)]);
    onUniverseChange?.(ref);
  };
  const selectAnalysis = (path: string) => {
    if (analysisKey === undefined) setInternalAnalysisPath(path);
    onSelectAnalysis?.(path);
  };
  const papers = useMemo(
    () => collectInventoryPapers(document, index, analysis, paperMetadata),
    [analysis, document, index, paperMetadata],
  );
  const stack = useDetailStack({ value: detail, defaultValue: defaultDetail, onChange: onDetailChange });

  // Switching analysis closes any open detail (uncontrolled stacks only), and
  // entries that stopped resolving after a document refresh are pruned so the
  // host's view of the stack stays truthful. One effect, so a single commit
  // makes at most one change: closing must not be followed by a prune of the
  // stack it just replaced. It runs after render, never inside it, because it
  // notifies the host.
  const lastAnalysis = useRef(analysis.key);
  useEffect(() => {
    const analysisChanged = lastAnalysis.current !== analysis.key;
    lastAnalysis.current = analysis.key;
    if (analysisChanged && detail === undefined) {
      if (stack.stack.length) stack.close();
      return;
    }
    const resolves = (entry: DetailEntry) => {
      const owner = index.analysisByKey.get(entry.analysisKey);
      if (!owner) return false;
      if (entry.kind === 'paper') return Boolean(findPaper(papers, entry.doi) ?? paperForDoi(document, index, owner, entry.doi, paperMetadata));
      if (entry.universeRef !== undefined && index.elementByRef.get(entry.universeRef)?.collection !== 'universes') return false;
      return Boolean(locateRecord(index, entry.ref));
    };
    const next = stack.stack.filter(resolves);
    if (next.length !== stack.stack.length) stack.set(next);
  }, [analysis.key, detail, document, index, paperMetadata, papers, stack]);

  // Records opened from a list follow the viewed universe; drill-down keeps
  // a link's pin (see `RecordDialog`), so the rest of the stack moves together
  // when the universe changes.
  const openRecord = (record: AstraRecord, owner: Analysis) => {
    stack.openRecord(record, owner);
  };

  const sectionContent: Record<InventorySectionId, { count: number; content: ReactNode }> = {
    outputs: {
      count: analysis.outputs.length,
      content: (
        <OutputsList
          analysis={analysis}
          index={index}
          universeRef={universeRef}
          statusReport={statusReport}
          renderArtifact={renderArtifact}
          onOpenRecord={openRecord}
        />
      ),
    },
    decisions: {
      count: analysis.decisions.length,
      content: (
        <DecisionsList
          analysis={analysis}
          index={index}
          universeRef={universeRef}
          tagLabels={decisionTagLabels}
          onOpenRecord={openRecord}
        />
      ),
    },
    inputs: {
      count: analysis.inputs.length,
      content: <InputsList analysis={analysis} onOpenRecord={openRecord} />,
    },
    findings: {
      count: analysis.findings.length,
      content: <FindingsList analysis={analysis} onOpenRecord={openRecord} />,
    },
    papers: {
      count: papers.length,
      content: (
        <PapersList
          papers={papers}
          analysis={analysis}
          onOpenPaper={(paper, owner) => { stack.openPaper(paper.doi, owner); }}
        />
      ),
    },
  };
  const anchorId = (section: InventorySectionId) => `${idPrefix}${section}`;

  return (
    <div data-slot="inventory" {...rest} ref={ref} className={cn('astra-inventory', className)}>
      {universes.length ? (
        <label className="astra-inventory__universe">
          {labels.universe}
          <select value={universeRef} onChange={(event) => { selectUniverse(event.target.value); }}>
            {universes.map((candidate, position) => (
              <option key={candidate.ref} value={candidate.ref}>
                {universeNames[position]}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div className="astra-inventory__layout" data-sidebar={showOutline || showHierarchy ? '' : undefined}>
        <div className="astra-inventory__sections">
          {sections.map((section) => (
            <InventorySection
              key={section}
              id={anchorId(section)}
              section={section}
              title={labels.sections[section]}
              count={sectionContent[section].count}
              countLabel={labels.sectionCount(section, sectionContent[section].count)}
            >
              {sectionContent[section].content}
            </InventorySection>
          ))}
          {children}
        </div>
        {showOutline || showHierarchy ? (
          <div className="astra-inventory__sidebar" data-has-tree={showHierarchy ? '' : undefined}>
            {showOutline ? <InventoryOutline
              entries={sections.map((section) => ({
                id: anchorId(section),
                label: labels.sections[section],
                count: sectionContent[section].count,
                kind: sectionKind(section),
              }))}
            /> : null}
            {showHierarchy ? (
              <AnalysisTree document={document} index={index} analysisKey={analysis.key} onSelectAnalysis={selectAnalysis} />
            ) : null}
          </div>
        ) : null}
      </div>
      {stack.active ? (
        <DialogProvider mode={detailMode} backText={stack.previous ? entryLabel(stack.previous, papers) : undefined}>
          <RecordDialog
            entry={stack.active}
            fallback={<p>{labels.notFound}</p>}
            document={document}
            index={index}
            universeRef={universeRef}
            statusReport={statusReport}
            papers={papers}
            paperMetadata={paperMetadata}
            renderArtifact={renderArtifact}
            renderProvenance={renderProvenance}
            renderCodeLink={renderCodeLink}
            renderText={renderText}
            loadPdfJs={loadPdfJs}
            onOpenPaperFile={onOpenPaperFile}
            onOpenArtifact={onOpenArtifact}
            onFetchPaper={onFetchPaper}
            onOpenRecord={stack.pushRecord}
            onOpenPaper={stack.pushPaper}
            onBack={stack.previous ? stack.back : undefined}
            onClose={stack.close}
          />
        </DialogProvider>
      ) : null}
    </div>
  );
});
