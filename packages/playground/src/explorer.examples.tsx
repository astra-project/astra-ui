import { AnalysisTree } from '@astra-spec/ui/blocks';
import { DetailDialog } from '@astra-spec/ui/primitives';
import { Inventory } from '@astra-spec/ui/views';
import { useState } from 'react';
import { analysisDocument, paperMetadata, renderArtifact, statusReport, loadPdfJs } from './host';


const noop = () => undefined;

export const Root = () => (
  <Inventory
    document={analysisDocument}
    renderArtifact={renderArtifact}
    statusReport={statusReport}
    loadPdfJs={loadPdfJs}
    paperMetadata={paperMetadata}
    onFetchPaper={noop}
  />
);

/** A host that owns the selected analysis, as the theme and the editors do. */
function ControlledInventory({ initialPath }: { initialPath: string }) {
  const [path, setPath] = useState(initialPath);
  return (
    <Inventory document={analysisDocument} analysisKey={path} onSelectAnalysis={setPath} renderArtifact={renderArtifact} />
  );
}

export const Clustering = () => <ControlledInventory initialPath="clustering" />;

export const Reconstruction = () => <ControlledInventory initialPath="reconstruction" />;

export const EmbeddedDetail = () => (
  <Inventory
    document={analysisDocument}
    detailMode="embedded"
    renderArtifact={renderArtifact}
    paperMetadata={paperMetadata}
  />
);

/** A host that opens the inventory over its own page, as the publication theme does. */
export function InDialog() {
  const [open, setOpen] = useState(true);
  return open ? (
    <DetailDialog layout="page" kindLabel="Inventory" title="DESI DR1 BAO analysis" onClose={() => setOpen(false)}>
      <Inventory document={analysisDocument} showHierarchy={false} renderArtifact={renderArtifact} paperMetadata={paperMetadata} />
    </DetailDialog>
  ) : <button onClick={() => setOpen(true)}>Open inventory</button>;
}

export const Tree = () => {
  const [path, setPath] = useState('clustering');
  return (
    <div className="playground-frame">
      <AnalysisTree document={analysisDocument} analysisKey={path} onSelectAnalysis={setPath} />
    </div>
  );
};
