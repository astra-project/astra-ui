import { analysisAt } from '../helpers.js';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  indexResolvedAnalysis,
  type ResolvedAnalysis,
  type Decision,
  type Input,
  type Insight,
  type Output,
} from '@astra-spec/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DecisionCard,
  RecordPreview,
  type RecordPreviewReferenceRenderer,
} from '../../packages/react/src/components/index.js';
import {
  LabelsProvider,
  type AstraLabelOverrides,
} from '../../packages/react/src/lib/index.js';
import { fixtureDocument as untypedFixture } from '../fixture.mjs';

const fixtureDocument = untypedFixture as unknown as ResolvedAnalysis;
const index = indexResolvedAnalysis(fixtureDocument);
const record = <T,>(path: string) => index.elementByRef.get(path)?.element as T;

afterEach(cleanup);

const shared = { document: fixtureDocument, index, universeRef: 'universes.baseline' };

describe('RecordPreview', () => {
  it('renders a compact decision with options and bounded nested insight references', () => {
    const decision = record<Decision>('decisions.method');
    const onOpenRecord = vi.fn();
    const renderRecordReference = vi.fn<RecordPreviewReferenceRenderer>(
      ({ target, trigger }) => (
        <span data-testid={`nested-${target.record.ref}`}>{trigger}</span>
      ),
    );
    render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: decision, analysis: analysisAt(fixtureDocument, 0) }}
        maxSupportingInsights={0}
        onOpenRecord={onOpenRecord}
        renderRecordReference={renderRecordReference}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Method choice' })).toBeTruthy();
    expect(screen.getByText('Use the established method.')).toBeTruthy();
    expect(screen.getByText('Fiducial').closest('li')?.hasAttribute('data-selected')).toBe(true);
    expect(screen.getByText('Alternate').closest('li')?.hasAttribute('data-unselected')).toBe(true);
    expect(screen.getByText('Fiducial').closest('li')?.textContent).toContain('Selected.');
    expect(screen.getByText('Alternate').closest('li')?.textContent).toContain('Not selected.');
    expect(screen.getByText('+ 1 more in the decision details')).toBeTruthy();
    expect(renderRecordReference).not.toHaveBeenCalled();
  });

  it('renders all finding evidence content through host artifact, citation, text, and nested-record slots', () => {
    const base = record<Insight>('findings.headline_finding');
    const finding: Insight = {
      ...base,
      scope: 'baseline universe',
      description: 'A cautious interpretation.',
      evidence: [
        {
          id: 'combined',
          artifact: 'outputs.headline',
          cites: ['outputs.headline#baseline'],
          bindings: [
            {
              universe: 'universes.baseline',
              output: 'outputs.headline',
              target_universe: 'universes.baseline',
              result: 'outputs.headline#baseline',
            },
          ],
          doi: '10.9999/finding',
          quote: { exact: 'The measured signal is significant.' },
        },
      ],
    };
    const renderArtifact = vi.fn(() => <img alt="Compact result" src="/safe.png" />);
    const renderCitation = vi.fn((doi: string) => <cite>Author 2026 · {doi}</cite>);
    const renderText = vi.fn((text: string) => <em>{text}</em>);
    const renderRecordReference: RecordPreviewReferenceRenderer = ({ trigger }) => (
      <span data-testid="nested-output">{trigger}</span>
    );
    render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: finding, analysis: analysisAt(fixtureDocument, 0) }}
        renderArtifact={renderArtifact}
        renderCitation={renderCitation}
        renderText={renderText}
        renderRecordReference={renderRecordReference}
        onOpenRecord={() => undefined}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Headline finding' })).toBeTruthy();
    expect(screen.getByText('The headline result is significant.')).toBeTruthy();
    expect(screen.getByText('baseline universe')).toBeTruthy();
    expect(screen.getByText('A cautious interpretation.')).toBeTruthy();
    expect(screen.getByAltText('Compact result')).toBeTruthy();
    expect(screen.getByText('The measured signal is significant.')).toBeTruthy();
    expect(screen.getByText(/Author 2026/)).toBeTruthy();
    expect(screen.getByTestId('nested-output')).toBeTruthy();
    expect(renderArtifact).toHaveBeenCalledWith(
      expect.objectContaining({ ref: 'outputs.headline' }),
      expect.objectContaining({ compact: true, result: expect.objectContaining({id: 'outputs.headline#baseline'}) }),
    );
    expect(renderCitation).toHaveBeenCalledWith(
      '10.9999/finding',
      expect.objectContaining({ evidence: finding.evidence[0], record: finding }),
    );
    expect(renderText).toHaveBeenCalledWith(
      'The measured signal is significant.',
      { field: 'quote' },
    );
  });

  it('renders the full prior-insight claim, exact quote, and citation fallback or callback', () => {
    const base = record<Insight>('prior_insights.published_method');
    const insight: Insight = {
      ...base,
      evidence: [
        { id: 'orphan-quote', quote: { exact: 'This quote has no paper.' } },
        {
          id: 'primary-paper',
          doi: '10.9999/primary',
          quote: { exact: 'The fiducial method performs well.' },
        },
        {
          id: 'secondary-paper',
          doi: '10.9999/secondary',
          quote: { exact: 'A passage from a different paper.' },
        },
      ],
    };
    const renderCitation = vi.fn(() => <cite>Smith et al. (2026)</cite>);
    render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: insight, analysis: analysisAt(fixtureDocument, 0) }}
        renderCitation={renderCitation}
      />,
    );
    expect(screen.getByText('The fiducial method is established.')).toBeTruthy();
    expect(screen.getByText('The fiducial method performs well.')).toBeTruthy();
    expect(screen.queryByText('This quote has no paper.')).toBeNull();
    expect(screen.queryByText('A passage from a different paper.')).toBeNull();
    expect(screen.getByText('Smith et al. (2026)')).toBeTruthy();
    expect(renderCitation).toHaveBeenCalledWith(
      '10.9999/primary',
      expect.objectContaining({ evidence: insight.evidence[1], record: insight }),
    );
  });

  it('renders output description, compact artifact, effective command, inputs, and endpoint', () => {
    const base = record<Output>('outputs.headline');
    const output: Output = {
      ...base,

    };
    const renderArtifact = vi.fn(() => <div>Figure thumbnail</div>);
    render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: output, analysis: analysisAt(fixtureDocument, 0) }}
        renderArtifact={renderArtifact}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Headline result' })).toBeTruthy();
    expect(screen.getByText('The primary result.')).toBeTruthy();
    expect(screen.getByText('Figure thumbnail')).toBeTruthy();
    expect(screen.getByText('Input catalogue')).toBeTruthy();
    expect(screen.getByText('python plot.py')).toBeTruthy();
    expect(screen.getByText('outputs.headline')).toBeTruthy();
  });

  it('omits artifact frames when the host renderer opts out', () => {
    const output = record<Output>('outputs.headline');
    const finding = record<Insight>('findings.headline_finding');
    const renderArtifact = vi.fn(() => null);
    const { container, rerender } = render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: output, analysis: analysisAt(fixtureDocument, 0) }}
        renderArtifact={renderArtifact}
      />,
    );

    expect(container.querySelector('.astra-record-preview__artifact')).toBeNull();
    expect(renderArtifact).toHaveBeenCalledWith(output, expect.objectContaining({compact:true, result:expect.objectContaining({id:'outputs.headline#baseline'})}));

    renderArtifact.mockClear();
    rerender(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: finding, analysis: analysisAt(fixtureDocument, 0) }}
        renderArtifact={renderArtifact}
      />,
    );

    expect(container.querySelector('.astra-record-preview__artifact')).toBeNull();
    expect(renderArtifact).toHaveBeenCalledTimes(1);
    expect(renderArtifact).toHaveBeenCalledWith(
      expect.objectContaining({ ref: 'outputs.headline' }),
      expect.objectContaining({ compact: true, result: expect.objectContaining({id: 'outputs.headline#baseline'}) }),
    );
  });

  it('renders input source and tolerates absent optional copy', () => {
    const input = record<Input>('inputs.catalog');
    const bareInput: Input = {ref:input.ref,path:input.path,tags:input.tags};
    const { rerender } = render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'record', record: input, analysis: analysisAt(fixtureDocument, 0) }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Input catalogue' })).toBeTruthy();
    expect(screen.getByText('data/catalog.fits')).toBeTruthy();

    rerender(
      <RecordPreview
        {...shared}
        entry={{
          kind: 'record',
          record: bareInput,
          analysis: analysisAt(fixtureDocument, 0),
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'catalog' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Source' })).toBeTruthy();
  });

  it('renders an analysis description, counts, and explicit navigation only', () => {
    const child = analysisAt(fixtureDocument, 1);
    if (!child) throw new Error('fixture child analysis missing');
    const onOpenAnalysis = vi.fn();
    const { rerender } = render(
      <RecordPreview
        {...shared}
        entry={{ kind: 'analysis', analysis: child, href: '/publication/clustering' }}
        onOpenAnalysis={onOpenAnalysis}
      />,
    );
    expect(screen.getByText('Clustering')).toBeTruthy();
    expect(screen.getByText('0 decisions · 1 output')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clustering' }));
    expect(onOpenAnalysis).toHaveBeenCalledWith(child, '/publication/clustering');

    rerender(
      <RecordPreview
        {...shared}
        entry={{ kind: 'analysis', analysis: child, href: 'javascript:alert(1)' }}
      />,
    );
    expect(screen.queryByRole('link', { name: 'Clustering' })).toBeNull();

    onOpenAnalysis.mockClear();
    rerender(
      <RecordPreview
        {...shared}
        entry={{ kind: 'analysis', analysis: child, href: 'javascript:alert(1)' }}
        onOpenAnalysis={onOpenAnalysis}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clustering' }));
    expect(onOpenAnalysis).toHaveBeenCalledWith(child, undefined);
  });

  it('renders value context, unit, and source-record description', () => {
    const output = record<Output>('outputs.headline');
    render(
      <RecordPreview
        {...shared}
        entry={{
          kind: 'value',
          record: output,
          analysis: analysisAt(fixtureDocument, 0),
          value: '19.88 ± 0.17',
          unit: 'Mpc',
          column: 'alpha_iso',
          filter: 'tracer=lrg',
          product: 'Headline result',
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: /19.88 ± 0.17 Mpc/ })).toBeTruthy();
    expect(screen.getByText('alpha_iso')).toBeTruthy();
    expect(screen.getByText('tracer=lrg')).toBeTruthy();
    expect(screen.getByText('from Headline result')).toBeTruthy();
    expect(screen.getByText('The primary result.')).toBeTruthy();
  });

  it('forwards root attributes/ref and honors label overrides', () => {
    const insight = record<Insight>('prior_insights.published_method');
    const ref = { current: null as HTMLElement | null };
    render(
      <LabelsProvider labels={{ kinds: { prior_insight: 'Literature insight' } }}>
        <RecordPreview
          {...shared}
          ref={ref}
          id="preview-id"
          className="host-preview"
          data-testid="preview"
          entry={{ kind: 'record', record: insight, analysis: analysisAt(fixtureDocument, 0) }}
        />
      </LabelsProvider>,
    );
    const preview = screen.getByTestId('preview');
    expect(ref.current).toBe(preview);
    expect(preview.id).toBe('preview-id');
    expect(preview.classList.contains('host-preview')).toBe(true);
    expect(preview.dataset.slot).toBe('record-preview');
    expect(preview.dataset.kind).toBe('prior_insight');
    expect(screen.getByText('Literature insight')).toBeTruthy();
  });

  it('draws its own frame only when it is set in a page', () => {
    const entry = {
      kind: 'record' as const,
      record: record<Decision>('decisions.method'),
      analysis: analysisAt(fixtureDocument, 0),
    };
    const { rerender } = render(<RecordPreview {...shared} data-testid="preview" entry={entry} />);
    expect(screen.getByTestId('preview').hasAttribute('data-framed')).toBe(false);
    rerender(<RecordPreview {...shared} data-testid="preview" entry={entry} framed />);
    expect(screen.getByTestId('preview').hasAttribute('data-framed')).toBe(true);
  });

  it('routes all preview interface copy through label overrides', () => {
    const decision = record<Decision>('decisions.method');
    const localizedDecision: Decision = {
      ...decision,
      options: decision.options.map((option) =>
        option.id === 'alternate' ? { ...option, excluded: 'Outside the supported domain' } : option,
      ),
    };
    const finding = record<Insight>('findings.headline_finding');
    const output = record<Output>('outputs.headline');
    const input = record<Input>('inputs.catalog');
    const child = analysisAt(fixtureDocument, 1);
    if (!child) throw new Error('fixture child analysis missing');
    const labels: AstraLabelOverrides = {
      kinds: { prior_insight: 'Référence' },
      sectionCount: (section, count) => `${section}:${count}`,
      preview: {
        optionDetail: 'Détail des options',
        supportedBy: 'Justifié par',
        evidence: 'Éléments probants',
        provenance: 'Traçabilité',
        source: 'Origine',
        openRecord: (kindLabel, recordLabel) =>
          `Ouvrir ${kindLabel} : ${recordLabel}`,
        optionStatus: (selected, excluded) =>
          `${selected ? 'Retenue.' : 'Non retenue.'}${excluded ? ' Exclue.' : ''}`,
        remainingDecisionDetails: (count) =>
          `+ ${count} dans les détails du choix`,
        valueSource: (product) => `issu de ${product}`,
      },
    };
    const { rerender } = render(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{
            kind: 'record',
            record: localizedDecision,
            analysis: analysisAt(fixtureDocument, 0),
          }}
          maxSupportingInsights={0}
        />
      </LabelsProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Détail des options' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Justifié par' })).toBeTruthy();
    expect(screen.getByText('Fiducial').closest('li')?.textContent).toContain('Retenue.');
    expect(screen.getByText('Alternate').closest('li')?.textContent).toContain(
      'Non retenue. Exclue.',
    );
    expect(screen.getByText('+ 1 dans les détails du choix')).toBeTruthy();

    rerender(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{ kind: 'record', record: decision, analysis: analysisAt(fixtureDocument, 0) }}
          maxSupportingInsights={1}
          onOpenRecord={() => undefined}
        />
      </LabelsProvider>,
    );
    expect(screen.getByRole('button', {
      name: 'Ouvrir Référence : Published method',
    })).toBeTruthy();

    rerender(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{ kind: 'record', record: finding, analysis: analysisAt(fixtureDocument, 0) }}
        />
      </LabelsProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Éléments probants' })).toBeTruthy();

    rerender(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{ kind: 'record', record: output, analysis: analysisAt(fixtureDocument, 0) }}
        />
      </LabelsProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Traçabilité' })).toBeTruthy();

    rerender(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{ kind: 'record', record: input, analysis: analysisAt(fixtureDocument, 0) }}
        />
      </LabelsProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Origine' })).toBeTruthy();

    rerender(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{ kind: 'analysis', analysis: child }}
        />
      </LabelsProvider>,
    );
    expect(screen.getByText('decisions:0 · outputs:1')).toBeTruthy();

    rerender(
      <LabelsProvider labels={labels}>
        <RecordPreview
          {...shared}
          entry={{
            kind: 'value',
            record: output,
            analysis: analysisAt(fixtureDocument, 0),
            value: '19.88',
            product: 'Résultat principal',
          }}
        />
      </LabelsProvider>,
    );
    expect(screen.getByText('issu de Résultat principal')).toBeTruthy();
  });
});

describe('DecisionCard', () => {
  const analysis = analysisAt(fixtureDocument, 0);
  const base = record<Decision>('decisions.method');
  const decision: Decision = {
    ...base,
    options: base.options.map((option) =>
      option.id === 'alternate' ? { ...option, excluded: 'Too slow for the full sample.' } : option,
    ),
  };
  const card = { index, universeRef: 'universes.baseline', analysis };

  it('opens on the rationale and shows the options, then the evidence, in its place', () => {
    const onOpenRecord = vi.fn();
    const renderCitation = vi.fn((doi: string) => <cite>Author 2026 · {doi}</cite>);
    render(
      <DecisionCard {...card} data-testid="card" record={decision} onOpenRecord={onOpenRecord} renderCitation={renderCitation} />,
    );
    const root = screen.getByTestId('card');
    expect(root.matches('article.astra-record-preview[data-kind="decision"][data-framed]')).toBe(true);
    expect(screen.getByRole('heading', { name: 'Method choice' })).toBeTruthy();
    const views = screen.getByRole('group', { name: 'Decision view' });
    expect([...views.querySelectorAll('button')].map((button) => [button.textContent, button.getAttribute('aria-pressed')]))
      .toEqual([['Rationale', 'true'], ['Options', 'false'], ['Evidence', 'false']]);
    expect(screen.getByText('Use the established method.')).toBeTruthy();
    expect(screen.queryByText('Alternate')).toBeNull();
    expect(screen.getByText('Selected: Fiducial · 2 options')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    expect(screen.getByRole('button', { name: 'Options' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('Use the established method.')).toBeNull();
    expect(screen.getByText('Fiducial').closest('li')?.hasAttribute('data-selected')).toBe(true);
    const excluded = screen.getByText('Alternate').closest('li');
    expect(excluded?.hasAttribute('data-excluded')).toBe(true);
    expect(excluded?.closest('ul')?.hasAttribute('data-reasons')).toBe(true);
    expect(excluded?.querySelector('.astra-record-preview__option-reason')?.textContent).toBe('Too slow for the full sample.');
    expect(screen.getByText('Selected: Fiducial · 2 options')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Evidence' }));
    expect(screen.queryByText('Alternate')).toBeNull();
    expect(screen.getByText('The fiducial method is established.')).toBeTruthy();
    expect(screen.getByText(/Author 2026/)).toBeTruthy();
    expect(renderCitation).toHaveBeenCalledWith(
      'https://doi.org/10.1234/EXAMPLE',
      expect.objectContaining({ record: expect.objectContaining({ ref: 'prior_insights.published_method' }) }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open insight details: Published method' }));
    expect(onOpenRecord).toHaveBeenCalledWith(
      expect.objectContaining({ ref: 'prior_insights.published_method' }),
      analysis,
      'universes.baseline',
    );
  });

  it('offers only the views a decision has content for, and no switch for a single one', () => {
    const uncited: Decision = {
      ...decision,
      options: decision.options.map((option) => ({ ...option, insights: [] })),
    };
    const { rationale, ...unreasoned } = uncited;
    expect(rationale).toBe('Use the established method.');
    const { rerender } = render(<DecisionCard {...card} record={unreasoned} defaultView="evidence" />);
    expect(screen.queryByRole('group', { name: 'Decision view' })).toBeNull();
    expect(screen.getByText('Too slow for the full sample.')).toBeTruthy();

    rerender(<DecisionCard {...card} record={uncited} />);
    expect([...screen.getByRole('group', { name: 'Decision view' }).querySelectorAll('button')].map((button) => button.textContent))
      .toEqual(['Rationale', 'Options']);
  });

  it('opens on the view a host asks for', () => {
    render(<DecisionCard {...card} record={decision} defaultView="options" />);
    expect(screen.getByRole('button', { name: 'Options' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Too slow for the full sample.')).toBeTruthy();
  });

  it('keeps the reason out of the compact preview, which only marks the option', () => {
    render(<RecordPreview {...shared} entry={{ kind: 'record', record: decision, analysis }} />);
    const excluded = screen.getByText('Alternate').closest('li');
    expect(excluded?.hasAttribute('data-excluded')).toBe(true);
    expect(excluded?.closest('ul')?.hasAttribute('data-reasons')).toBe(false);
    expect(screen.queryByText('Too slow for the full sample.')).toBeNull();
  });

  it('takes its view names and its closing line from the labels', () => {
    render(
      <LabelsProvider
        labels={{
          preview: {
            rationale: 'Motivation',
            options: 'Possibilités',
            evidence: 'Éléments probants',
            decisionViews: 'Vue du choix',
            decisionOutcome: (selected, optionCount) => `Retenue : ${selected ?? 'aucune'} sur ${optionCount}`,
          },
        }}
      >
        <DecisionCard {...card} record={decision} />
      </LabelsProvider>,
    );
    expect([...screen.getByRole('group', { name: 'Vue du choix' }).querySelectorAll('button')].map((button) => button.textContent))
      .toEqual(['Motivation', 'Possibilités', 'Éléments probants']);
    expect(screen.getByText('Retenue : Fiducial sur 2')).toBeTruthy();
  });
});
