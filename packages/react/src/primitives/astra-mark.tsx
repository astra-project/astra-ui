import { forwardRef, useId, type SVGProps } from 'react';
import { cn } from '../lib/cn.js';

/** The token the mark's gold is drawn in: the result star and the stroke leading to it. */
const ACCENT_TOKEN = '--astra-color-mark-accent';
const ACCENT = `var(${ACCENT_TOKEN})`;

export interface AstraMarkProps extends Omit<SVGProps<SVGSVGElement>, 'ref' | 'children'> {
  /** Names the mark for assistive technology; without it the mark is decorative. */
  title?: string;
}

/**
 * The ASTRA compact mark from @astra-spec/brand (`logo/astra-compact-mono.svg`),
 * which the brand prescribes from 16 to 48 px: an A under a four-pointed star.
 * The letter takes the current colour, so it follows the text it sits in; the
 * star and the stroke up to it take `--astra-color-mark-accent`, the brand's
 * gold. Both are set on the SVG itself, so the mark keeps its colours outside
 * an `.astra-ui` root, in a host's own chrome.
 */
export const AstraMark = forwardRef<SVGSVGElement, AstraMarkProps>(function AstraMark(
  { title, className, ...props },
  ref,
) {
  const titleId = useId();
  const label = title
    ? { role: 'img', 'aria-labelledby': titleId }
    : { 'aria-hidden': true, focusable: 'false' as const };
  return (
    <svg
      data-slot="astra-mark"
      viewBox="0 0 32 32"
      width="1em"
      height="1em"
      {...label}
      {...props}
      ref={ref}
      className={cn('astra-mark', className)}
    >
      {title ? <title id={titleId}>{title}</title> : null}
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 28.3L13.45 11.53M23.1 19.6L28 28.3" strokeWidth="3.6" />
        <path d="M6.99 23L23.1 19.6" strokeWidth="2.7" />
      </g>
      <path d="M23.1 19.6L18.55 11.53" fill="none" strokeLinecap="round" strokeWidth="3.6" style={{ stroke: ACCENT }} />
      <path d="M16 1.1Q16.52 6.35 20.7 7Q16.52 7.65 16 12.9Q15.48 7.65 11.3 7Q15.48 6.35 16 1.1Z" style={{ fill: ACCENT }} />
    </svg>
  );
});
