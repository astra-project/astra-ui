import { lazy, type ComponentType } from 'react';

// Load the selected example on demand so the overview does not pay for the
// resolved analysis, inventory components or PDF runtime.
function fromModule<T extends Record<string, ComponentType>>(load: () => Promise<T>) {
  return (name: keyof T) => lazy(async () => ({ default: (await load())[name] as ComponentType }));
}

const primitives = fromModule(() => import('./primitives.examples'));
const brand = fromModule(() => import('./brand.examples'));
const editorial = fromModule(() => import('./inline-references.examples'));
const dialogs = fromModule(() => import('./dialogs-embedded.examples'));
const artifacts = fromModule(() => import('./artifacts.examples'));
const outputs = fromModule(() => import('./outputs.examples'));
const explorer = fromModule(() => import('./explorer.examples'));
const papers = fromModule(() => import('./papers.examples'));
const tokens = fromModule(() => import('./tokens.examples'));
const records = fromModule(() => import('./records.examples'));

interface Entry {
  name: string;
  states: Record<string, ComponentType>;
}

export const catalog: Record<string, Entry[]> = {
  Primitives: [
    { name: 'AstraMark', states: { Sizes: brand('Mark') } },
    { name: 'Badge', states: { Variants: brand('Badges') } },
    { name: 'Button', states: { Variants: primitives('Buttons') } },
    { name: 'InlineReference', states: { Kinds: editorial('InlineReferences') } },
    { name: 'KindGlyph', states: { Kinds: editorial('KindGlyphs') } },
    { name: 'PreviewPopover', states: { Decision: records('HoverPreview') } },
    { name: 'RecordList', states: { Outputs: primitives('RecordLists') } },
    { name: 'RelationList', states: { Dependencies: primitives('Relations') } },
    { name: 'SurfaceHeader', states: { Densities: primitives('Headers') } },
  ],
  Components: [
    { name: 'ArtifactPreview', states: { Figure: artifacts('Figure'), Table: artifacts('Table'), Metric: artifacts('Metric'), Text: artifacts('Text'), Unavailable: artifacts('Unavailable') } },
    { name: 'DecisionCard', states: { Rationale: records('DecisionCardRationale'), Options: records('DecisionCardOptions'),
      Evidence: records('DecisionCardEvidence') } },
    { name: 'DecisionDialog', states: { 'Back trail': dialogs('WithBackTrail'), 'Excluded option': dialogs('ExcludedOption') } },
    { name: 'FindingDialog', states: { Evidence: records('FindingExample') } },
    { name: 'InputDialog', states: { Source: records('InputExample') } },
    { name: 'InsightDialog', states: { Claim: records('InsightExample') } },
    { name: 'OutputCard', states: { Figure: artifacts('FigureCard') } },
    { name: 'OutputDialog', states: { Figure: dialogs('OutputFigure'), Metric: dialogs('OutputMetric') } },
    { name: 'OutputProvenance', states: { Summary: outputs('Provenance'), Details: outputs('ProvenanceDetails') } },
    { name: 'OutputStatusIndicator', states: { Statuses: outputs('Statuses') } },
    { name: 'PaperDialog', states: { Overview: dialogs('Paper'), Decisions: dialogs('PaperInformingDecisions') } },
    { name: 'PaperPdfViewer', states: { Reader: papers('Reader'), 'Worker adapter': papers('ReaderWithWorker'),
      'Focused passage': papers('FocusedPassage'), 'Rotated 90': papers('Rotated90'),
      'Rotated 180': papers('Rotated180'), 'Rotated 270': papers('Rotated270') } },
    { name: 'RecordDialog', states: { Modal: records('ModalRecord') } },
    { name: 'RecordPreview', states: { Decision: records('DecisionPreview'), 'In a page': records('PlacedPreviews') } },
  ],
  Blocks: [
    { name: 'AnalysisTree', states: { Clustering: explorer('Tree') } },
    { name: 'DecisionsList', states: { Decisions: records('Decisions') } },
    { name: 'FindingsList', states: { Findings: records('Findings') } },
    { name: 'InputsList', states: { Inputs: records('Inputs') } },
    { name: 'OutputsList', states: { Grid: outputs('CompactGrid'), 'Narrow panel': outputs('NarrowPanel') } },
    { name: 'PapersList', states: { Papers: records('Papers') } },
  ],
  Views: [
    { name: 'Inventory', states: { Overview: explorer('Root'), Clustering: explorer('Clustering'),
      Reconstruction: explorer('Reconstruction'), 'Embedded detail': explorer('EmbeddedDetail'),
      'In a dialog': explorer('InDialog') } },
  ],
  Tokens: [{ name: 'Theme', states: { Colors: tokens('Colors'), Typography: tokens('Typography') } }],
};

export const examples = Object.entries(catalog).flatMap(([group, entries]) =>
  entries.flatMap(({ name, states }) => Object.entries(states).map(([state, render]) => ({
    id: name + '/' + state.toLowerCase().replaceAll(' ', '-'), name, group, state, render,
  }))),
);

// Smaller exports are shown inside their actual compositions. Each link points
// to the state that exercises the export, including nonvisual providers.
export const composedExamples: Record<string, Record<string, string>> = {
  Primitives: {
    CountHeading: 'RelationList/dependencies', DetailDialog: 'RecordDialog/modal',
    DetailLayout: 'OutputDialog/figure', DetailMain: 'OutputDialog/figure',
    DetailRail: 'OutputDialog/figure', DetailSection: 'InputDialog/source',
    Dialog: 'RecordDialog/modal', DialogAction: 'PaperDialog/overview',
    DialogBack: 'DecisionDialog/back-trail', DialogBody: 'RecordDialog/modal',
    DialogClose: 'RecordDialog/modal', DialogContent: 'RecordDialog/modal',
    DialogHeader: 'RecordDialog/modal', DialogProvider: 'DecisionDialog/back-trail',
    EmptyState: 'RecordList/outputs', IconButton: 'Button/variants',
    OutputStatusGlyph: 'OutputStatusIndicator/statuses', Prose: 'InsightDialog/claim',
    RecordIdentity: 'RecordList/outputs', Slot: 'Button/variants', Tooltip: 'OutputStatusIndicator/statuses',
  },
  Components: {
    DecisionDetail: 'DecisionDialog/back-trail', FindingDetail: 'FindingDialog/evidence',
    FigureZoom: 'OutputDialog/figure', InputDetail: 'InputDialog/source', InsightDetail: 'InsightDialog/claim',
    InsightEvidenceTitle: 'DecisionDialog/back-trail', InsightTrigger: 'DecisionDialog/back-trail',
    OutputDetail: 'OutputDialog/figure', OutputDialogActions: 'OutputDialog/figure',
    OutputEntry: 'OutputsList/grid', OutputPreview: 'OutputCard/figure',
    PaperDetail: 'PaperDialog/overview', PaperDialogActions: 'PaperDialog/overview',
    PaperRow: 'PapersList/papers',
  },
  Blocks: {
    InventoryOutline: 'Inventory/overview', InventoryRecords: 'InputsList/inputs',
    InventorySection: 'Inventory/overview', PaperRows: 'PapersList/papers',
  },
};
