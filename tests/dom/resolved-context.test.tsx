import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { indexResolvedAnalysis, type Output, type ResolvedAnalysis } from '@astra-spec/sdk/reports';
import { afterEach, expect, it, vi } from 'vitest';
import { Inventory } from '../../packages/react/src/views/inventory.js';
import { DecisionsList } from '../../packages/react/src/blocks/decisions-list.js';
import { OutputsList } from '../../packages/react/src/blocks/outputs-list.js';
import { FindingDetail } from '../../packages/react/src/components/finding-detail.js';
import { RecordDialog } from '../../packages/react/src/components/record-dialog.js';
import { RecordPreview } from '../../packages/react/src/components/record-preview.js';
import { findingEvidence } from '../../packages/react/src/model/relations.js';
import { DialogProvider } from '../../packages/react/src/primitives/dialog.js';
import { fixtureDocument } from '../fixture.mjs';
import { analysisAt } from '../helpers.js';
afterEach(cleanup);
it('opens each option context when a result depends on two pins to the same output', () => {
  const root = analysisAt(fixtureDocument);
  const compare: Output = {
    ref: 'outputs.compare',
    label: 'Comparison',
    type: 'data',
    format: 'json',
    tags: [],
    decisions: [],
    inputs: [
      { entry: 'baseline input', target: 'outputs.headline', universe: 'universes.baseline' },
      { entry: 'alternate input', target: 'outputs.headline', universe: 'universes.alternate' },
    ],
  };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [{ ...root, outputs: [...root.outputs, compare] }, ...fixtureDocument.analyses.slice(1)],
    results: [
      ...fixtureDocument.results,
      {
        id: 'compare',
        output: compare.ref,
        universe: 'universes.baseline',
        places: [],
        inputs: [
          { entry: 'baseline input', result: 'outputs.headline#baseline' },
          { entry: 'alternate input', result: 'outputs.headline#alternate' },
        ],
      },
    ],
  };
  const view = render(
    <Inventory
      document={document}
      defaultDetail={[{ kind: 'record', ref: compare.ref, analysisKey: '' }]}
    />,
  );
  // The two upstream rows read apart, by universe name.
  const upstream = screen.getAllByRole('button', { name: /^View output: Headline result/ });
  expect(upstream.map((row) => row.textContent)).toEqual([
    expect.stringContaining('intermediate output · Baseline'),
    expect.stringContaining('intermediate output · Alternate'),
  ]);
  expect(screen.getByRole('button', { name: /^View decision: Method choice \(Baseline\)/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /^View decision: Method choice \(Alternate\)/ }));
  expect(screen.getByText('Selected').closest('li')?.textContent).toContain('Alternate');
  fireEvent.click(screen.getByRole('button', { name: 'Back to previous record' }));
  fireEvent.click(screen.getByRole('button', { name: /^View decision: Method choice \(Baseline\)/ }));
  expect(screen.getByText('Selected').closest('li')?.textContent).toContain('Fiducial');
  view.unmount();
});
it('previews an unplanned output cited by its authored name, with no fabricated result', () => {
  const root = analysisAt(fixtureDocument),
    base = root.findings[0];
  if (!base) throw new Error('Fixture finding missing');
  const finding = {
    ...base,
    evidence: [{ artifact: 'headline', cites: [], bindings: [{ universe: 'universes.baseline', output: 'outputs.headline' }] }],
  };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [{ ...root, findings: [finding] }, ...fixtureDocument.analyses.slice(1)],
    results: fixtureDocument.results.filter((result) => result.output !== 'outputs.headline'),
  };
  const renderArtifact = vi.fn(() => null),
    open = vi.fn();
  render(
    <RecordPreview
      document={document}
      index={indexResolvedAnalysis(document)}
      entry={{ kind: 'record', record: finding, analysis: root }}
      renderArtifact={renderArtifact}
      onOpenRecord={open}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Open output details: Headline result' }));
  expect(open).toHaveBeenCalledWith(
    expect.objectContaining({ ref: 'outputs.headline' }),
    analysisAt(document),
    undefined,
  );
  expect(renderArtifact).toHaveBeenCalledWith(
    expect.objectContaining({ ref: 'outputs.headline' }),
    expect.objectContaining({ result: undefined }),
  );
});

it('scopes once-built switch evidence by its evaluation binding in compact previews', () => {
  const root = analysisAt(fixtureDocument),
    base = root.findings[0];
  if (!base) throw new Error('Finding missing');
  const outputs: Output[] = ['a', 'b'].map((id) => ({
    ref: `outputs.fixed_${id}`,
    label: `Fixed ${id.toUpperCase()}`,
    type: 'figure',
    format: 'png',
    tags: [],
    decisions: [],
  }));
  const finding = {
    ...base,
    evidence: [
      {
        artifact: 'choice',
        cites: ['fixed-a', 'fixed-b'],
        bindings: [
          { universe: 'universes.baseline', output: 'outputs.fixed_a', result: 'fixed-a' },
          { universe: 'universes.alternate', output: 'outputs.fixed_b', result: 'fixed-b' },
        ],
      },
    ],
  };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [
      { ...root, outputs: [...root.outputs, ...outputs], findings: [finding] },
      ...fixtureDocument.analyses.slice(1),
    ],
    results: [
      ...fixtureDocument.results,
      ...outputs.map((output, position) => ({
        id: position ? 'fixed-b' : 'fixed-a',
        output: output.ref,
        places: [],
        inputs: [],
      })),
    ],
  };
  const renderArtifact = vi.fn((_: Output, options: { result?: { id: string } | undefined }) => (
    <span>{options.result?.id}</span>
  ));
  const props = {
    document,
    index: indexResolvedAnalysis(document),
    entry: { kind: 'record' as const, record: finding, analysis: analysisAt(document) },
    renderArtifact,
  };
  const view = render(<RecordPreview {...props} universeRef="universes.baseline" />);
  expect(screen.getByText('fixed-a')).toBeTruthy();
  expect(screen.queryByText('fixed-b')).toBeNull();
  view.rerender(<RecordPreview {...props} universeRef="universes.alternate" />);
  expect(screen.getByText('fixed-b')).toBeTruthy();
  expect(screen.queryByText('fixed-a')).toBeNull();
});

it('shows authored dependencies and switch cases for an output without a planned result', () => {
  const root = analysisAt(fixtureDocument),
    base = root.outputs[1];
  if (!base) throw new Error('Output missing');
  const output = {
    ...base,
    inputs: [
      { entry: 'choice', target: 'switches.choice' },
      { entry: 'catalog', target: 'inputs.catalog' },
    ],
  };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [
      {
        ...root,
        outputs: [root.outputs[0] as Output, output],
        switches: [
          {
            ref: 'switches.choice',
            decision: 'decisions.method',
            cases: {
              fiducial: { entry: 'headline', target: 'outputs.headline' },
              alternate: { entry: 'clustering.correlation', target: 'clustering.outputs.correlation' },
            },
          },
        ],
      },
      ...fixtureDocument.analyses.slice(1),
    ],
  };
  render(
    <Inventory document={document} defaultDetail={[{ kind: 'record', ref: output.ref, analysisKey: '' }]} />,
  );
  expect(screen.getByRole('heading', { name: /^Declared dependencies/ })).toBeTruthy();
  expect(screen.getByRole('heading', { name: /^Switch switches.choice/ })).toBeTruthy();
  expect(screen.getByText('clustering.outputs.correlation')).toBeTruthy();
  expect(screen.getByText('Decision: decisions.method')).toBeTruthy();
});

it('keeps a no-case switch binding visible as unavailable evidence', () => {
  const root = analysisAt(fixtureDocument),
    base = root.findings[0];
  if (!base) throw new Error('Finding missing');
  const finding = {
    ...base,
    evidence: [{ artifact: 'choice', cites: [], bindings: [{ universe: 'universes.baseline' }] }],
  };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [{ ...root, findings: [finding] }, ...fixtureDocument.analyses.slice(1)],
  };
  const renderArtifact = vi.fn(() => null);
  render(
    <RecordPreview
      document={document}
      index={indexResolvedAnalysis(document)}
      universeRef="universes.baseline"
      entry={{ kind: 'record', record: finding, analysis: analysisAt(document) }}
      renderArtifact={renderArtifact}
    />,
  );
  expect(screen.getByText('choice')).toBeTruthy();
  expect(renderArtifact).not.toHaveBeenCalled();
});

it('shows a block or component mounted without a universe in the first that evaluates its analysis', () => {
  const root = analysisAt(fixtureDocument),
    index = indexResolvedAnalysis(fixtureDocument),
    open = () => undefined;
  const renderArtifact = vi.fn((_: Output, context: { result?: { id: string } | undefined }) => (
    <span>{context.result?.id}</span>
  ));
  render(
    <>
      <OutputsList analysis={root} index={index} renderArtifact={renderArtifact} onOpenRecord={open} />
      <DecisionsList analysis={root} index={index} onOpenRecord={open} />
    </>,
  );
  expect(screen.getByText('outputs.headline#baseline')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Method choice, selected option Fiducial' })).toBeTruthy();
  cleanup();

  render(
    <DialogProvider mode="embedded">
      <RecordDialog
        entry={{ kind: 'record', ref: 'outputs.headline', analysisKey: '' }}
        document={fixtureDocument}
        index={index}
        onClose={open}
      />
    </DialogProvider>,
  );
  expect(screen.getByText('python plot.py')).toBeTruthy();
  cleanup();

  const decision = root.decisions[0];
  if (!decision) throw new Error('Decision missing');
  render(<RecordPreview document={fixtureDocument} index={index} entry={{ kind: 'record', record: decision, analysis: root }} />);
  expect(screen.getByText('Selected.').closest('li')?.textContent).toContain('Fiducial');
});

it('previews evidence bound only in other universes by its quote, without naming an output', () => {
  const root = analysisAt(fixtureDocument),
    base = root.findings[0];
  if (!base) throw new Error('Finding missing');
  const finding = {
    ...base,
    evidence: [
      {
        artifact: 'headline',
        quote: { exact: 'The headline holds up.' },
        cites: ['outputs.headline#alternate'],
        bindings: [
          {
            universe: 'universes.alternate',
            output: 'outputs.headline',
            target_universe: 'universes.alternate',
            result: 'outputs.headline#alternate',
          },
        ],
      },
    ],
  };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [{ ...root, findings: [finding] }, ...fixtureDocument.analyses.slice(1)],
  };
  const view = render(
    <RecordPreview
      document={document}
      index={indexResolvedAnalysis(document)}
      universeRef="universes.baseline"
      entry={{ kind: 'record', record: finding, analysis: analysisAt(document) }}
    />,
  );
  expect(screen.getByText('The headline holds up.')).toBeTruthy();
  expect(view.container.querySelector('.astra-record-preview__relation-trigger')).toBeNull();
});

it('names an unresolved citation without an artifact address in words', () => {
  const root = analysisAt(fixtureDocument),
    base = root.findings[0];
  if (!base) throw new Error('Finding missing');
  const finding = { ...base, evidence: [{ bindings: [{ universe: 'universes.baseline' }] }] };
  const document: ResolvedAnalysis = {
    ...fixtureDocument,
    analyses: [{ ...root, findings: [finding] }, ...fixtureDocument.analyses.slice(1)],
  };
  const index = indexResolvedAnalysis(document);
  render(<FindingDetail record={finding} evidence={findingEvidence(index, finding, 'universes.baseline')} />);
  expect(screen.getByText('Unresolved result')).toBeTruthy();
});
