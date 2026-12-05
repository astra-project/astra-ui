// Check the actual page being sent to Argos. Resolving the semantic token where
// the glyph is drawn also catches portals that lose the page's tokens.
export async function checkRendering(page) {
  const failures = await page.evaluate(() => {
    const failures = [...document.querySelectorAll('.astra-kind-glyph')].flatMap(glyph => {
      if (!glyph.getClientRects().length) return [];
      const kind = glyph.getAttribute('data-kind');
      const token = kind === 'prior_insight' || kind === 'paper' ? 'insight' : kind;
      if (!getComputedStyle(glyph).getPropertyValue(`--astra-color-kind-${token}`).trim()) {
        return [`Missing ASTRA colour token for ${kind}`];
      }
      const probe = document.createElement('span');
      probe.style.color = `var(--astra-color-kind-${token})`;
      glyph.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      const actual = getComputedStyle(glyph).color;
      const icon = glyph.querySelector('svg');
      if (icon && getComputedStyle(icon).stroke !== actual) return [`${kind} icon does not inherit its glyph colour`];
      return actual === expected ? [] : [`${kind} glyph: ${actual}, expected ${expected}`];
    });
    for (const surface of document.querySelectorAll('.astra-preview-popover__surface')) {
      const header = surface.querySelector(':scope > .astra-preview-popover__scroll > .astra-record-preview > .astra-record-preview__header');
      if (!header || !header.getClientRects().length) continue;
      // The shared card owns its inset, one step of the space scale. Resolving
      // the step where the card is drawn reads the value its own rule gets.
      const probe = document.createElement('span');
      probe.style.paddingLeft = 'var(--astra-space-3)';
      header.append(probe);
      const expected = parseFloat(getComputedStyle(probe).paddingLeft);
      probe.remove();
      if (!expected) {
        failures.push('Missing ASTRA space token for the popover inset');
        continue;
      }
      const outer = surface.getBoundingClientRect();
      const inner = header.getBoundingClientRect();
      const style = getComputedStyle(surface);
      const insets = {
        top: inner.top - outer.top - parseFloat(style.borderTopWidth),
        left: inner.left - outer.left - parseFloat(style.borderLeftWidth),
        right: outer.right - inner.right - parseFloat(style.borderRightWidth),
      };
      // Checking geometry catches padding added by any intervening host wrapper too.
      for (const [side, inset] of Object.entries(insets)) {
        if (Math.abs(inset - expected) > 0.5) failures.push(`Popover ${side} inset: ${inset}px, expected ${expected}px`);
      }
    }
    return failures;
  });
  if (failures.length) throw new Error(`${page.url()}: ${[...new Set(failures)].join('; ')}`);
}
