# astra-ui token contract

Generated from `styles/tokens.css` by `scripts/tokens-doc.mjs`; do not edit by hand.

Every token is declared on the document root at zero specificity in the `astra.tokens` layer, so every `.astra-ui` island and portal inherits it, and overrides a host sets on `:root` reach them all. The bundled values are the ASTRA brand: its colours and typefaces come from `@astra-spec/brand`, whose `--astra-brand-*` primitives tokens.css imports into the same layer, so the package is usable on its own. Hosts with another brand map their primitives onto these semantic roles. Override tokens on `:root` with a later or unlayered rule, or on an `.astra-ui` root or a descendant for a narrower scope; normal cascade and inheritance rules apply. The dark palette applies to the page when the root has the `dark` class, the convention of class-based theme switchers, or `data-astra-color-scheme="dark"`. Set `data-astra-color-scheme="light"` or `"dark"` on an `.astra-ui` root to give that island its own palette, whatever the page uses; such an island redeclares every token, so values derived from other tokens follow its palette, and overrides meant for it belong on the island. The package inspects no other theme state: integrations whose host marks its theme differently map their host theme to this attribute and update it when that theme changes.

## Surfaces

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-color-canvas` | `var(--astra-brand-light-ground)` | `var(--astra-brand-dark-ground)` |
| `--astra-color-surface` | `#ffffff` | `color-mix(in srgb, var(--astra-brand-dark-ink) 4%, var(--astra-brand-dark-ground))` |
| `--astra-color-surface-raised` | `#ffffff` | `color-mix(in srgb, var(--astra-brand-dark-ink) 7%, var(--astra-brand-dark-ground))` |
| `--astra-color-surface-muted` | `#f1efe9` | `color-mix(in srgb, var(--astra-brand-dark-ink) 10%, var(--astra-brand-dark-ground))` |
| `--astra-color-header` | `var(--astra-brand-light-ground)` | `color-mix(in srgb, var(--astra-brand-dark-ink) 10%, var(--astra-brand-dark-ground))` |
| `--astra-color-artifact-paper` | `#ffffff` | `var(--astra-brand-light-ground)` |
| `--astra-color-artifact-ink` | `var(--astra-brand-light-ink)` | `var(--astra-brand-light-ink)` |
| `--astra-color-surface-inset` | `color-mix(in srgb, var(--astra-color-text) 4%, var(--astra-color-surface-muted))` | — |

## Text

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-color-text` | `var(--astra-brand-light-ink)` | `var(--astra-brand-dark-ink)` |
| `--astra-color-text-muted` | `var(--astra-brand-light-link)` | `var(--astra-brand-dark-link)` |
| `--astra-color-text-subtle` | `#796d61` | `#a39b90` |
| `--astra-color-text-faint` | `#b8b0a8` | `#777168` |
| `--astra-color-eyebrow` | `#3f7280` | `#86adb7` |

## Borders

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-color-border-subtle` | `color-mix(in srgb, #8b7d70 10%, var(--astra-brand-light-ground))` | `color-mix(in srgb, var(--astra-brand-dark-ink) 10%, var(--astra-brand-dark-ground))` |
| `--astra-color-border` | `color-mix(in srgb, #8b7d70 18%, var(--astra-brand-light-ground))` | `color-mix(in srgb, var(--astra-brand-dark-ink) 14%, var(--astra-brand-dark-ground))` |
| `--astra-color-border-strong` | `var(--astra-brand-light-rule)` | `var(--astra-brand-dark-rule)` |

## Interaction

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-color-accent` | `var(--astra-brand-light-link)` | `var(--astra-brand-dark-link)` |
| `--astra-color-accent-contrast` | `#ffffff` | `var(--astra-brand-dark-ground)` |
| `--astra-color-link` | `var(--astra-color-accent)` | — |
| `--astra-color-focus` | `#3f7280` | `#86adb7` |
| `--astra-color-danger` | `#a45a43` | `#d6927d` |
| `--astra-color-danger-soft` | `rgb(164 90 67 / 0.09)` | `rgb(214 146 125 / 0.13)` |
| `--astra-color-accent-soft` | `color-mix(in srgb, var(--astra-color-accent) 12%, transparent)` | — |

## Brand mark

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-color-mark-accent` | `var(--astra-brand-light-gold)` | `var(--astra-brand-dark-gold)` |

## Record kinds

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-color-kind-input` | `var(--astra-brand-light-link)` | `var(--astra-brand-dark-link)` |
| `--astra-color-kind-analysis` | `#3f7280` | `#86adb7` |
| `--astra-color-kind-output` | `#3b7a73` | `#79b6ae` |
| `--astra-color-kind-decision` | `var(--astra-brand-light-gold)` | `var(--astra-brand-dark-gold)` |
| `--astra-color-kind-decision-ink` | `#765a2f` | `var(--astra-brand-dark-gold)` |
| `--astra-color-kind-finding` | `#a45a43` | `#d6927d` |
| `--astra-color-kind-insight` | `#8b7d70` | `#c2b5a9` |
| `--astra-color-kind-insight-ink` | `var(--astra-brand-light-link)` | `#c2b5a9` |
| `--astra-color-kind-input-soft` | `color-mix(in srgb, var(--astra-color-kind-input) 10%, transparent)` | `color-mix(in srgb, var(--astra-color-kind-input) 15%, transparent)` |
| `--astra-color-kind-analysis-soft` | `color-mix(in srgb, var(--astra-color-kind-analysis) 10%, transparent)` | `color-mix(in srgb, var(--astra-color-kind-analysis) 15%, transparent)` |
| `--astra-color-kind-output-soft` | `color-mix(in srgb, var(--astra-color-kind-output) 10%, transparent)` | `color-mix(in srgb, var(--astra-color-kind-output) 14%, transparent)` |
| `--astra-color-kind-decision-soft` | `color-mix(in srgb, var(--astra-color-kind-decision) 11%, transparent)` | `color-mix(in srgb, var(--astra-color-kind-decision) 14%, transparent)` |
| `--astra-color-kind-finding-soft` | `color-mix(in srgb, var(--astra-color-kind-finding) 10%, transparent)` | `color-mix(in srgb, var(--astra-color-kind-finding) 15%, transparent)` |
| `--astra-color-kind-insight-soft` | `color-mix(in srgb, var(--astra-color-kind-insight) 11%, transparent)` | `color-mix(in srgb, var(--astra-color-kind-insight) 15%, transparent)` |
| `--astra-color-kind-value` | `var(--astra-color-kind-analysis)` | — |

## Kind indirection

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-kind` | `var(--astra-color-accent)` | — |

## Typography

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-font-ui` | `var(--astra-brand-font-label)` | — |
| `--astra-font-body` | `var(--astra-brand-font-body)` | — |
| `--astra-font-heading` | `var(--astra-brand-font-heading)` | — |
| `--astra-font-mono` | `var(--astra-brand-font-mono)` | — |
| `--astra-font-size-2xs` | `11px` | — |
| `--astra-font-size-xs` | `12px` | — |
| `--astra-font-size-sm` | `13px` | — |
| `--astra-font-size` | `14px` | — |
| `--astra-font-size-title` | `20px` | — |
| `--astra-font-size-claim` | `19px` | — |

## Geometry

| Token | Light default | Dark default |
| --- | --- | --- |
| `--astra-radius-control` | `0` | — |
| `--astra-radius-preview` | `3px` | — |
| `--astra-shadow-raised` | `none` | `0 5px 18px rgb(0 0 0 / 0.38)` |
| `--astra-shadow-preview` | `0 6px 18px rgb(34 31 32 / 0.1)` | `0 6px 18px rgb(0 0 0 / 0.45)` |
| `--astra-width-preview` | `440px` | — |
| `--astra-space-2` | `8px` | — |
| `--astra-space-3` | `12px` | — |
| `--astra-z-dialog` | `1000` | — |
| `--astra-z-preview` | `1100` | — |
| `--astra-z-fullscreen` | `10000` | — |

