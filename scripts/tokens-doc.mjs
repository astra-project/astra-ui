// Generates packages/react/TOKENS.md from styles/tokens.css so the token
// contract cannot drift from the stylesheet.
//
//   node scripts/tokens-doc.mjs
//
import { readFileSync, writeFileSync } from 'node:fs';

const css = readFileSync(new URL('../packages/react/styles/tokens.css', import.meta.url), 'utf8');
const ruleBody = (marker) => {
  const selector = css.indexOf(marker);
  if (selector < 0) throw new Error(`Missing token rule: ${marker}`);
  const start = css.indexOf('{', selector) + 1;
  let depth = 1;
  let end = start;
  while (depth && end < css.length) {
    if (css[end] === '{') depth += 1;
    else if (css[end] === '}') depth -= 1;
    end += 1;
  }
  if (depth) throw new Error(`Unclosed token rule: ${marker}`);
  return css.slice(start, end - 1);
};
const parse = (body) => Object.fromEntries([...body.matchAll(/^\s*(--astra-[a-z0-9-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name, value.trim()]));
const light = parse(ruleBody(':where(:root, .astra-ui[data-astra-color-scheme]) {'));
const dark = parse(ruleBody(':where(:root.dark, :root[data-astra-color-scheme="dark"], .astra-ui[data-astra-color-scheme="dark"])'));
const groups = [
  ['Surfaces', /^--astra-color-(canvas|surface|header|artifact)/],
  ['Text', /^--astra-color-(text|eyebrow)/],
  ['Borders', /^--astra-color-border/],
  ['Interaction', /^--astra-color-(accent|link|focus|danger)/],
  ['Brand mark', /^--astra-color-mark/],
  ['Record kinds', /^--astra-color-kind/],
  ['Kind indirection', /^--astra-kind/],
  ['Typography', /^--astra-font/],
  ['Geometry', /^--astra-(radius|shadow|space|width|z)/],
];
let out = '# astra-ui token contract\n\nGenerated from `styles/tokens.css` by `scripts/tokens-doc.mjs`; do not edit by hand.\n\nEvery token is declared on the document root at zero specificity in the `astra.tokens` layer, so every `.astra-ui` island and portal inherits it, and overrides a host sets on `:root` reach them all. The bundled values are the ASTRA brand: its colours and typefaces come from `@astra-spec/brand`, whose `--astra-brand-*` primitives tokens.css imports into the same layer, so the package is usable on its own. Hosts with another brand map their primitives onto these semantic roles. Override tokens on `:root` with a later or unlayered rule, or on an `.astra-ui` root or a descendant for a narrower scope; normal cascade and inheritance rules apply. The dark palette applies to the page when the root has the `dark` class, the convention of class-based theme switchers, or `data-astra-color-scheme="dark"`. Set `data-astra-color-scheme="light"` or `"dark"` on an `.astra-ui` root to give that island its own palette, whatever the page uses; such an island redeclares every token, so values derived from other tokens follow its palette, and overrides meant for it belong on the island. The package inspects no other theme state: integrations whose host marks its theme differently map their host theme to this attribute and update it when that theme changes.\n\n';
for (const [title, pattern] of groups) {
  const names = Object.keys(light).filter((name) => pattern.test(name));
  if (!names.length) continue;
  out += `## ${title}\n\n| Token | Light default | Dark default |\n| --- | --- | --- |\n`;
  for (const name of names) out += `| \`${name}\` | \`${light[name]}\` | ${dark[name] ? `\`${dark[name]}\`` : '—'} |\n`;
  out += '\n';
}
writeFileSync(new URL('../packages/react/TOKENS.md', import.meta.url), out);
console.log(`${Object.keys(light).length} tokens documented`);
