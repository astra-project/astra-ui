import {
  indexResolvedAnalysis,
  type ResolvedAnalysis,
  type Analysis,
  type ResolvedAnalysisIndex,
} from '@astra-spec/sdk/reports';
import { forwardRef, useId, useMemo, type HTMLAttributes } from 'react';
import { analysisTitle } from '../model/records.js';
import { declaringParents } from '../model/declarations.js';
import { cn } from '../lib/cn.js';
import { useLabels } from '../lib/labels.js';

export interface AnalysisTreeProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  document: ResolvedAnalysis;
  /** The host's or Inventory's index of `document`; one is derived when omitted. */
  index?: ResolvedAnalysisIndex | undefined;
  /** The selected analysis key; the root is the empty string. */
  analysisKey?: string | undefined;
  onSelectAnalysis: (key: string) => void;
  showHeading?: boolean | undefined;
}

function AnalysisNode({
  analysis,
  index,
  selectedPath,
  onSelectAnalysis,
  parents,
  expand,
}: {
  analysis: Analysis;
  index: ResolvedAnalysisIndex;
  selectedPath: string;
  onSelectAnalysis: (key: string) => void;
  parents: ReadonlyMap<string, string>;
  expand: boolean;
}) {
  const children = expand
    ? [...new Set(Object.values(analysis.declares))].flatMap((key) => {
        const child = index.analysisByKey.get(key);
        return child ? [child] : [];
      })
    : [];
  return (
    <li>
      <button
        type="button"
        className="astra-analysis-tree__select"
        aria-current={expand && analysis.key === selectedPath ? 'page' : undefined}
        onClick={() => {
          onSelectAnalysis(analysis.key);
        }}
      >
        <span>{analysisTitle(analysis)}</span>
      </button>
      {children.length ? (
        <ul>
          {children.map((child) => (
            <AnalysisNode
              key={child.key}
              analysis={child}
              index={index}
              selectedPath={selectedPath}
              onSelectAnalysis={onSelectAnalysis}
              parents={parents}
              expand={parents.get(child.key) === analysis.key}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
/** Expand each analysis once. Other declarations of it remain selectable links. */
export const AnalysisTree = forwardRef<HTMLElement, AnalysisTreeProps>(function AnalysisTree(
  { document, index: providedIndex, analysisKey = '', onSelectAnalysis, showHeading = true, className, 'aria-label': hostLabel, ...props },
  ref,
) {
  const labels = useLabels();
  const headingId = useId();
  const { index, parents } = useMemo(() => {
    const index = providedIndex ?? indexResolvedAnalysis(document);
    return { index, parents: declaringParents(index) };
  }, [document, providedIndex]);
  const root = index.analysisByKey.get('');
  return (
    <nav
      data-slot="analysis-tree"
      {...props}
      ref={ref}
      className={cn('astra-analysis-tree', className)}
      aria-labelledby={showHeading && !hostLabel ? headingId : undefined}
      aria-label={hostLabel ?? (showHeading ? undefined : labels.analysisTree)}
    >
      {showHeading ? <h2 id={headingId}>{labels.analysisTree}</h2> : null}
      <ul>
        {root ? (
          <AnalysisNode
            analysis={root}
            index={index}
            selectedPath={analysisKey}
            onSelectAnalysis={onSelectAnalysis}
            parents={parents}
            expand
          />
        ) : null}
      </ul>
    </nav>
  );
});
