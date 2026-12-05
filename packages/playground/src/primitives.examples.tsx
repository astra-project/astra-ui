import {
  Button,
  IconButton,
  CountHeading,
  EmptyState,
  RecordIdentity,
  RecordList,
  RelationList,
  SurfaceHeader,
} from '@astra-spec/ui/primitives';
import { analysisRoot } from './host';

const noop = () => undefined;

export const Buttons = () => (
  <div className="playground-stack">
    <div className="playground-row">
      <Button variant="primary">Primary</Button>
      <Button>Secondary</Button>
      <Button variant="quiet">Quiet</Button>
      <Button tone="accent">Accent</Button>
      <Button disabled>Disabled</Button>
      <Button asChild><a href="?">Catalog</a></Button>
      <Button size="small">Small</Button>
      <IconButton label="Close">×</IconButton>
    </div>
  </div>
);

export const Headers = () => (
  <div className="playground-stack playground-frame">
    <SurfaceHeader
      kind="output"
      eyebrow="Output · DESI DR1 BAO"
      title="BAO fit plot"
      identifier="outputs.bao_fit_plot"
      actions={<IconButton label="Close">×</IconButton>}
    />
    <SurfaceHeader kind="decision" density="compact" eyebrow="Decision" title="Smoothing radius" />
    <SurfaceHeader density="inline" eyebrow="Inline" title="Inline header" />
  </div>
);

export const RecordLists = () => (
  <div className="playground-frame">
    <RecordList
      label="Outputs"
      columnTemplate="minmax(14rem, 1fr) 6.875rem 1.5rem"
      columns={[
        { label: 'Output', className: 'astra-record-list__primary' },
        { label: 'Type', className: 'astra-record-list__secondary' },
        { className: 'astra-record-list__arrow' },
      ]}
      rows={analysisRoot.outputs.slice(0, 5).map((record) => ({
        key: record.ref,
        accessibleLabel: record.label ?? record.ref,
        onOpen: noop,
        cells: [
          <RecordIdentity kind="output" title={record.label ?? record.ref} subtitle={record.ref} />,
          <span className="astra-record-list__tag">{record.type}</span>,
          <span aria-hidden="true">→</span>,
        ],
      }))}
    />
    <EmptyState>No records match this filter.</EmptyState>
  </div>
);

export const Relations = () => (
  <div className="playground-frame">
    <RelationList
      className="astra-detail__relations"
      title="Decision dependencies"
      empty="None"
      description="Records this output depends on."
      items={analysisRoot.decisions.slice(0, 3).map((decision) => ({
        key: decision.ref,
        label: decision.label ?? decision.ref,
        identifier: decision.ref,
        kind: 'decision' as const,
        onOpen: noop,
      }))}
    />
    <RelationList
      className="astra-detail__relations"
      title="Static relations"
      empty="None"
      items={analysisRoot.inputs.slice(0, 2).map((input) => ({
        key: input.ref,
        label: input.label ?? input.ref,
        detail: input.path,
        kind: 'input' as const,
      }))}
    />
    <CountHeading title="Count heading" count={12} />
  </div>
);
