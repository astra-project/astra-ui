import type { Output, Result } from '@astra-spec/sdk/reports';
import { forwardRef, type HTMLAttributes } from 'react';
import type { Status } from '@astra-spec/sdk/reports';
import { OutputStatusIndicator } from './output-status.js';
import { recordTitle, recordId } from '../model/records.js';
import { cn } from '../lib/cn.js';
import { ArtifactPreview, type ArtifactRenderer } from './artifact-preview.js';

export interface OutputCardProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'children'> {
  output: Output;
  result?: Result | undefined;
  universeRef?: string | undefined;
  status?: Status | undefined;
  renderArtifact?: ArtifactRenderer | undefined;
  onOpen: () => void;
}

/**
 * A gallery card: compact preview and title, with a type label for non-figures.
 * A host renderer that returns nothing for an output leaves the card its title
 * alone, rather than an empty frame.
 */
export const OutputCard = forwardRef<HTMLButtonElement, OutputCardProps>(function OutputCard(
  {
    output,
    result,
    universeRef,
    status,
    renderArtifact,
    onOpen,
    className,
    onClick,
    'aria-label': hostLabel,
    ...props
  },
  ref,
) {
  const title = recordTitle(output);
  const preview = renderArtifact
    ? renderArtifact(output, { compact: true, result, status, universeRef })
    : <ArtifactPreview output={output} result={result} status={status} compact />;
  return (
    <button
      data-slot="output-card"
      {...props}
      ref={ref}
      type="button"
      className={cn('astra-output-card', className)}
      aria-label={hostLabel ?? `Open ${output.type}: ${title}`}
      onClick={(event) => { onClick?.(event); onOpen(); }}
    >
      <OutputStatusIndicator status={status} />
      {preview != null && preview !== false ? (
        <span className="astra-output-card__preview">
          {preview}
          <span className="astra-output-card__open" aria-hidden="true">
            Open ↗
          </span>
        </span>
      ) : null}
      <span className="astra-output-card__body">
        {output.type !== 'figure' ? <span className="astra-output-card__kind">{output.type}</span> : null}
        <strong>{title}</strong>
        {output.label ? <code>{recordId(output)}</code> : null}
      </span>
    </button>
  );
});
