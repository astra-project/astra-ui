import { getSelectedOption, type Decision, type Output } from '@astra-spec/sdk/reports';
import { ArtifactPreview, DecisionDialog, OutputDialog, PaperDialog } from '@astra-spec/ui/components';
import { collectInventoryPapers, decisionInsights, outputRelations, outputResult } from '@astra-spec/ui/model';
import { DialogProvider } from '@astra-spec/ui/primitives';
import { byRef } from './derive';
import { analysisDocument, analysisRoot, defaultUniverse, index, loadPdfJs, paperMetadata, renderArtifact, statusReport } from './host';


const noop = () => undefined;

export const OutputFigure = () => {
  const record = byRef<Output>(index, 'outputs.bao_fit_plot');
  const result = outputResult(index, record, defaultUniverse);
  return (
    <DialogProvider mode="embedded">
      <OutputDialog
        record={record}
        relations={outputRelations(index, record, defaultUniverse)}
        result={result}
        status={result ? statusReport.statuses[result.id] : undefined}
        universeRef={defaultUniverse}
        renderArtifact={renderArtifact}
        onOpenArtifact={noop}
        onOpenRecord={noop}
        onClose={noop}
      />
    </DialogProvider>
  );
};

// The fixture ships no metric artifact, so this stands in for the host that
// reads one: a metric has no picture to frame, and its value is a pill in the
// provenance rather than a figure stretched across a reader column.
const renderMetric = (output: Output, { compact }: { compact: boolean }) => (
  <ArtifactPreview
    output={output}
    compact={compact}
    preview={{ kind: 'metric', value: 8.8134, uncertainty: 0.12, unit: 'Mpc/h', label: 'Mean displacement' }}
  />
);

export const OutputMetric = () => {
  const record = byRef<Output>(index, 'reconstruction.outputs.mean_displacement_bgs_full');
  return (
    <DialogProvider mode="embedded">
      <OutputDialog
        record={record}
        relations={outputRelations(index, record, defaultUniverse)}
        result={outputResult(index, record, defaultUniverse)}
        universeRef={defaultUniverse}
        renderArtifact={renderMetric}
        onOpenArtifact={noop}
        onOpenRecord={noop}
        onClose={noop}
      />
    </DialogProvider>
  );
};

export const Paper = () => {
  const [paper] = collectInventoryPapers(analysisDocument, index, analysisRoot, paperMetadata);
  if (!paper) throw new Error('Fixture has no papers');
  return (
    <DialogProvider mode="embedded">
      <PaperDialog
        record={paper}
        loadPdfJs={loadPdfJs}
        onFetchPaper={noop}
        onOpenInsight={noop}
        onClose={noop}
      />
    </DialogProvider>
  );
};

// The rail's decision picker only exists on a paper some decision cites, and
// the first fixture paper is cited by none: without this story no screenshot
// covers the picker, its decision mark, or the open action beside it.
export const PaperInformingDecisions = () => {
  const papers = collectInventoryPapers(analysisDocument, index, analysisRoot, paperMetadata);
  const paper = papers.find((candidate) => candidate.decisions.length > 1);
  if (!paper) throw new Error('Fixture has no paper informing more than one decision');
  return (
    <DialogProvider mode="embedded">
      <PaperDialog
        record={paper}
        loadPdfJs={loadPdfJs}
        onFetchPaper={noop}
        onOpenInsight={noop}
        onOpenDecision={noop}
        onClose={noop}
      />
    </DialogProvider>
  );
};

/** A decision with an option its author set aside, and the reason given. */
export const ExcludedOption = () => {
  const record = byRef<Decision>(index, 'decisions.covariance_source');
  return (
    <DialogProvider mode="embedded">
      <DecisionDialog
        record={record}
        selectedOptionId={defaultUniverse ? getSelectedOption(index, defaultUniverse, record.ref)?.id : undefined}
        insights={decisionInsights(index, record, defaultUniverse)}
        onOpenInsight={noop}
        onClose={noop}
      />
    </DialogProvider>
  );
};

export const WithBackTrail = () => {
  const record = byRef<Decision>(index, 'decisions.broadband');
  return (
    <DialogProvider mode="embedded" backText="BAO fit plot">
      <DecisionDialog
        record={record}
        insights={decisionInsights(index, record)}
        onOpenInsight={noop}
        onBack={noop}
        onClose={noop}
      />
    </DialogProvider>
  );
};
