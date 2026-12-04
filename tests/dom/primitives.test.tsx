import { analysisAt } from '../helpers.js';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ResolvedAnalysis, Insight } from '@astra-spec/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AstraMark, Button } from '../../packages/react/src/primitives/index.js';
import { AnalysisTree } from '../../packages/react/src/blocks/index.js';
import { InsightTrigger } from '../../packages/react/src/components/index.js';
import { fixtureDocument as untypedFixture } from '../fixture.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const fixtureDocument = untypedFixture as unknown as ResolvedAnalysis;

afterEach(cleanup);

describe('Slot', () => {
  it('forwards both the slot ref and the child ref (development build)', () => {
    const slotRef = { current: null as HTMLButtonElement | null };
    const childRef = { current: null as HTMLAnchorElement | null };
    render(<Button asChild ref={slotRef}><a ref={childRef} href="/x">Link</a></Button>);
    const link = screen.getByRole('link', { name: 'Link' });
    expect(slotRef.current).toBe(link);
    expect(childRef.current).toBe(link);
  });
});

describe('host attributes merge instead of being overwritten', () => {
  it('lets a host aria-label name the analysis tree', () => {
    render(<AnalysisTree document={fixtureDocument} onSelectAnalysis={() => undefined} aria-label="Project map" />);
    expect(screen.getByRole('navigation', { name: 'Project map' })).toBeTruthy();
  });

  it('names the analysis tree by its heading when the host gives no label', () => {
    render(<AnalysisTree document={fixtureDocument} onSelectAnalysis={() => undefined} />);
    const heading = screen.getByRole('heading');
    expect(screen.getByRole('navigation', { name: heading.textContent ?? '' })).toBeTruthy();
  });

  it('runs the host onKeyDown first on the claim trigger and honours preventDefault', () => {
    const insight = analysisAt(fixtureDocument, 0).prior_insights[0] as Insight;
    const onOpen = vi.fn();
    const onKeyDown = vi.fn((event: { key: string; preventDefault: () => void }) => { if (event.key === ' ') event.preventDefault(); });
    render(<InsightTrigger insight={insight} variant="claim" onOpen={onOpen} onKeyDown={onKeyDown as never} />);
    const trigger = screen.getByRole('button');
    fireEvent.keyDown(trigger, { key: ' ' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onKeyDown).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});

describe('AstraMark', () => {
  const markIn = (container: HTMLElement) => {
    const mark = container.querySelector('svg');
    if (!mark) throw new Error('AstraMark rendered no svg');
    return mark;
  };
  // The geometry of every path, in drawing order, as an SVG declares it.
  const geometry = (svg: Element) => [...svg.querySelectorAll('path')].map((path) => [
    path.getAttribute('d'),
    path.getAttribute('stroke-width'),
  ]);

  it('draws the compact mark @astra-spec/brand ships', () => {
    // jsdom gives import.meta an http URL; vitest runs from the repository root.
    const require = createRequire(resolve('packages/react/package.json'));
    const source = readFileSync(require.resolve('@astra-spec/brand/logo/astra-compact-mono.svg'), 'utf8');
    const brand = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    const mark = markIn(render(<AstraMark />).container);
    expect(mark.getAttribute('viewBox')).toBe(brand.getAttribute('viewBox'));
    expect(geometry(mark)).toEqual(geometry(brand));
  });

  it('draws the letter in the current colour and the star in the mark token', () => {
    const paths = [...markIn(render(<AstraMark />).container).querySelectorAll('path')];
    expect(paths.map((path) => path.closest('g')?.getAttribute('stroke') ?? null))
      .toEqual(['currentColor', 'currentColor', null, null]);
    expect(paths.map((path) => [path.style.stroke, path.style.fill])).toEqual([
      ['', ''],
      ['', ''],
      ['var(--astra-color-mark-accent)', ''],
      ['', 'var(--astra-color-mark-accent)'],
    ]);
  });

  it('is decorative unless it has a title', () => {
    const { container, rerender } = render(<AstraMark className="host" />);
    expect(markIn(container).getAttribute('aria-hidden')).toBe('true');
    expect(markIn(container).getAttribute('class')).toBe('astra-mark host');
    rerender(<AstraMark title="ASTRA" />);
    expect(screen.getByRole('img', { name: 'ASTRA' })).toBe(markIn(container));
  });
});
