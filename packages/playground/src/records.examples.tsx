import { Inventory } from '@astra-spec/ui/views';
import { PreviewPopover, InlineReference } from '@astra-spec/ui/primitives';
import { DecisionCard, FindingDialog, InputDialog, InsightDialog, RecordDialog, RecordPreview, type DecisionCardView } from '@astra-spec/ui/components';
import type { Decision, Input, Insight } from '@astra-spec/sdk/reports';
import { findingEvidence, informedDecisions } from '@astra-spec/ui/model';
import { useState, type ReactNode } from 'react';
import { byRef } from './derive';
import { analysisDocument, analysisRoot, index, renderArtifact } from './host';

export function DecisionPreview() {
  const record = analysisRoot.decisions[0];
  if (!record) throw new Error('Missing decision fixture');
  return <RecordPreview document={analysisDocument} index={index} entry={{ kind: 'record', analysis: analysisRoot, record }} />;
}

/** Previews set in a page, each in the frame its popover would draw. */
export function PlacedPreviews() {
  const records = [analysisRoot.decisions[0], finding, insight];
  return <div style={{ display: 'grid', gap: 20, maxWidth: 640 }}>
    {records.map((record) => record && <RecordPreview key={record.ref} framed document={analysisDocument} index={index}
      entry={{ kind: 'record', analysis: analysisRoot, record }} renderArtifact={renderArtifact} />)}
  </div>;
}

/** A decision set in a page, opened on one of its views. */
function decisionCard(ref: string, defaultView?: DecisionCardView) {
  return function Card() {
    return <div style={{ maxWidth: 640 }}>
      <DecisionCard record={byRef<Decision>(index, ref)} analysis={analysisRoot} index={index}
        defaultView={defaultView} onOpenRecord={() => undefined} />
    </div>;
  };
}

export const DecisionCardRationale = decisionCard('decisions.covariance_source');
export const DecisionCardOptions = decisionCard('decisions.covariance_source', 'options');
export const DecisionCardEvidence = decisionCard('decisions.damping_prior', 'evidence');

export function HoverPreview() {
  return <PreviewPopover label="Decision preview" kind="decision" defaultOpen
    trigger={<InlineReference kind="decision">Method choice</InlineReference>}>
    <DecisionPreview />
  </PreviewPopover>;
}

function sectionExample(section: 'decisions' | 'inputs' | 'findings' | 'papers') {
  return function Section() {
    return <Inventory document={analysisDocument} sections={[section]} showOutline={false}
      showHierarchy={false} renderArtifact={renderArtifact} />;
  };
}

export const Decisions = sectionExample('decisions');
export const Inputs = sectionExample('inputs');
export const Findings = sectionExample('findings');
export const Papers = sectionExample('papers');

const input = byRef<Input>(index, 'inputs.desi_fiducial_cosmology');
const finding = byRef<Insight>(index, 'findings.bao_peak_sharpens_post_recon');
const insight = byRef<Insight>(index, 'prior_insights.fog_decoupled_from_wiggles_fiducial');

function Embedded({ children }: { children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(true);
  return open ? children(() => setOpen(false)) : <button onClick={() => setOpen(true)}>Open details</button>;
}

export const InputExample = () => <Embedded>{close =>
  <InputDialog mode="embedded" record={input} onClose={close} />}
</Embedded>;
export const FindingExample = () => <Embedded>{close =>
  <FindingDialog mode="embedded" record={finding} evidence={findingEvidence(index, finding)} renderArtifact={renderArtifact} onClose={close} />}
</Embedded>;
export const InsightExample = () => <Embedded>{close =>
  <InsightDialog mode="embedded" record={insight} decisions={informedDecisions(analysisDocument, insight)} onClose={close} />}
</Embedded>;

export function ModalRecord() {
  const [open, setOpen] = useState(true);
  return open
    ? <RecordDialog entry={{ kind: 'record', ref: input.ref, analysisKey: analysisRoot.key }}
        document={analysisDocument} index={index} onClose={() => setOpen(false)} />
    : <button onClick={() => setOpen(true)}>Open input</button>;
}
