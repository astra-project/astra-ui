# `@astra-spec/ui`

[![CI](https://github.com/astra-project/astra-ui/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/astra-project/astra-ui/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/%40astra-spec%2Fui?logo=npm&label=npm)](https://www.npmjs.com/package/@astra-spec/ui)

Composable, themable React components for resolved
[ASTRA](https://astra-spec.org/) analyses.

`@astra-spec/ui` turns the resolved data model from
[`@astra-spec/sdk`](https://github.com/astra-project/astra-typescript) into
accessible inventory views, record details, hover/focus record previews,
dialogs, artifact previews, and
lower-level building blocks. The library stays presentation-only: applications
retain control of loading, files, network requests, routing, and state.

> [!IMPORTANT]
> **Project status: early alpha.** The library is ready for evaluation and early
> integrations, but its public APIs and styling contract may still change before
> 1.0.

**[Read the complete package and component guide →](packages/react/README.md)**

[Token reference](packages/react/TOKENS.md) ·
[ASTRA specification](https://astra-spec.org/) ·
[TypeScript SDK](https://github.com/astra-project/astra-typescript)

## Highlights

- **Composable by design.** Use the complete `Inventory` view, individual
  inventory blocks, record dialogs, compact previews and detail bodies, or
  generic primitives.
- **Host-controlled integration.** Render callbacks and events connect artifact
  decoding, paper content, navigation, and application state without hiding I/O
  inside the component library.
- **Branded by default, themeable without lock-in.** The defaults are the
  ASTRA brand from [`@astra-spec/brand`](https://www.npmjs.com/package/@astra-spec/brand).
  Role-based `--astra-*` tokens, light and dark defaults, cascade layers, and
  stable `data-*` hooks let hosts apply another brand without coupling it to the
  components.
- **Typed and tested.** ESM subpath exports include TypeScript declarations and
  are checked with React 18 and React 19 typings, SSR tests, DOM interaction
  tests, and package contract tests.

## Quick start

Build this checkout against SDK rc2. From the `astra-ui` repository root:

```bash
npm ci
npm pack --workspace @astra-spec/ui
```

In the consuming application, install the resulting tarball and the matching SDK:

```bash
npm install /path/to/astra-ui/astra-spec-ui-0.0.7.tgz @astra-spec/sdk@0.2.0-rc2 react@18 react-dom@18
```

```tsx
import type { ResolvedAnalysis } from '@astra-spec/sdk';
import { Inventory } from '@astra-spec/ui/views';
import '@astra-spec/ui/styles.css';

export function AnalysisView({ document }: { document: ResolvedAnalysis }) {
  return (
    <div className="astra-ui">
      <Inventory document={document} />
    </div>
  );
}
```

The document must already be resolved by `@astra-spec/sdk`. See the
[package guide](packages/react/README.md) for resolution examples, every public
component, host extension points, stylesheet choices, theming, and platform
support.

## Architecture

| Layer | Responsibility |
| --- | --- |
| `@astra-spec/sdk` | Validation, resolution, canonical paths, provenance, result places, and indexes |
| `@astra-spec/ui` | Primitives, record and paper details, dialogs, inventory blocks and views, and the token contract |
| Host application | Project reading, loading and refresh, artifact bytes and URLs, paper fetching, routing, and state |

The public API is layered and has no root JavaScript export:

```text
primitives + model → components → blocks → views
```

Import the layer you need, for example `@astra-spec/ui/components` or
`@astra-spec/ui/views`. Individual files are also available as subpaths.

## Repository

| Path | Purpose |
| --- | --- |
| [`packages/react`](packages/react) | Published `@astra-spec/ui` package, source, styles, and package documentation |
| [`packages/playground`](packages/playground) | Standalone React and Vite component catalog with checked-in examples |
| [`tests`](tests) | SSR, package-contract, model, attribute-forwarding, and DOM interaction tests |
| [`scripts`](scripts) | Consumer checks, token documentation, and project utilities |

## Development

The workspace pins the published `@astra-spec/sdk@0.2.0-rc2` for astra-spec
0.1.0rc3.

Requires Node.js 20 or newer. The playground loads the package stylesheet and
nothing else, so it shows the package as a host gets it. Its theme switch sets
`data-astra-color-scheme` on the page root.

```bash
npm install
npm run playground
```

The playground opens at <http://localhost:61000> and exercises the package over
a committed resolved ASTRA project.

| Command | Purpose |
| --- | --- |
| `npm run check` | Run the complete CI gate: lint, builds, type checks, React 19 checks, SSR/contract tests, and DOM tests |
| `npm run build` | Build the React package into `packages/react/dist` |
| `npm test` | Build and run the Node and Vitest suites |
| `npm run preview` or `npm run playground` | Start the component catalog on port 61000 |
| `npm run preview:build` | Build the static catalog into `packages/playground/dist` |
| `npm run screenshots` | Build and capture all examples in light and dark |
| `npm run preview:screenshots` | Capture the existing static build |
| `npm run test:rendering` | Check rendering in Chromium with the shared stylesheet and locally available host stylesheets. Pass `-- /path/to/sibling-repos` to require all three integrations. |
| `npm run check:consumers` | Type-check sibling consumers against the local package build |

Screenshot capture requires Playwright Chromium (`npx playwright install chromium`).

The [preview workflow](.github/workflows/preview.yml) builds the catalog on code PRs.
With deployment credentials it posts the branch preview link. Without credentials
the build is available as the `preview-site` artifact. See the [preview guide](packages/playground/README.md).

## Releases

The root workspace is private; only `packages/react` is published. A `v*` Git
tag triggers the [publish workflow](.github/workflows/publish.yml), which derives
the package version from the tag, runs the release checks, and publishes through
npm trusted publishing. Package versions are not edited by hand.

## License

BSD-3-Clause. See [LICENSE](LICENSE).

### Rendering consistently across applications

`@astra-spec/ui` owns component structure, type roles, geometry and the canonical
kind marks. `InlineReference` and `KindGlyph` are the same primitives used by
record previews and inventory/detail relations. Inline references inherit their
surrounding prose size; kind glyphs use the shared body-size token and upright
body font in every context. A glyph's own kind selects its symbol and colour,
including when it is nested inside a record of another kind. Compact labels
and detail titles use their own UI roles.

The default appearance is the ASTRA brand: `tokens.css` imports the colours and
typefaces of `@astra-spec/brand` into the tokens layer, and the role tokens
build on them, so the bundled stylesheet needs nothing else. An application
restyles by overriding role tokens; it should not reproduce component rules. Geometry uses CSS pixels so an application's root
font size cannot silently rescale a component; browser zoom remains available.

When an application has global element rules, also import
`@astra-spec/ui/isolate.css` and add `astra-isolate` to each owned `.astra-ui`
root, including portal roots. This opt-in boundary restores the component layers
for the native elements the components are built from (text, controls, figures,
images and dialogs), and for the box model and borders, which a reset on every
element (the `*` rule of Tailwind's preflight, for one) would otherwise replace.
Import it after such a reset; application content inside an isolated root then
no longer starts from that reset. Put application chrome in a named layer
declared after `astra.views`; keep intentional custom renderers outside the
reset or give them layered styles. The stylesheet does not isolate arbitrary CSS
or replace an application's responsibility for portal mounting and colour-scheme
attributes.

`node scripts/check-rendering.mjs /path/to/sibling/checkouts` compares representative
records under the shared, article, JupyterLab and VS Code stylesheets in Chromium,
in both colour schemes and with 16px/20px document roots. It writes screenshots
and computed styles to ignored `rendering-artifacts/`. It compares every glyph
with its inline counterpart and checks its kind colour. This checks CSS integration;
full application interaction tests remain in each consumer.
