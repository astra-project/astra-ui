import type { Output } from '@astra-spec/sdk/reports';
import { ArtifactPreview, OutputCard, RecordDialog } from '@astra-spec/ui/components';
import { outputResult } from '@astra-spec/ui/model';
import { useState } from 'react';
import { byRef } from './derive';
import { analysisDocument, analysisRoot, defaultUniverse, fixtureArtifact, index, renderArtifact } from './host';

const figure = byRef<Output>(index, 'outputs.bao_fit_plot');
const table = byRef<Output>(index, 'outputs.bao_distance_table');
const data = byRef<Output>(index, 'outputs.xi_pre_recon_bgs');

export function Figure() {
  const artifact = fixtureArtifact(figure);
  if (!artifact) throw new Error('Missing BAO figure');
  return <ArtifactPreview output={figure} preview={{ kind: 'image', url: artifact.url, alt: 'BAO fit across tracer bins' }} />;
}

export function Table() {
  const result = outputResult(index, table, defaultUniverse);
  if (!result) throw new Error('Missing BAO distance table');
  return <>{renderArtifact(table, { compact: false, result })}</>;
}

export const Metric = () => <ArtifactPreview output={data} preview={{ kind: 'metric', value: 1.0021, uncertainty: 0.012, unit: 'α_iso', label: 'BAO scale' }} />;
export const Text = () => <ArtifactPreview output={data} preview={{ kind: 'text', text: 'alpha_iso = 1.0021 ± 0.012\nchi2/dof = 41.2/38' }} />;
export const Unavailable = () => <ArtifactPreview output={data} preview={{ kind: 'unavailable' }} />;

export function FigureCard() {
  const [open, setOpen] = useState(false);
  return <div style={{ maxWidth: 360 }}>
    <OutputCard output={figure} result={outputResult(index, figure, defaultUniverse)}
      renderArtifact={renderArtifact} onOpen={() => setOpen(true)} />
    {open && <RecordDialog entry={{ kind: 'record', ref: figure.ref, analysisKey: analysisRoot.key }}
      document={analysisDocument} index={index} renderArtifact={renderArtifact} onClose={() => setOpen(false)} />}
  </div>;
}
