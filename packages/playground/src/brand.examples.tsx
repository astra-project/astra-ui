import { AstraMark, Badge } from '@astra-spec/ui/primitives';

/** The brand's compact mark at the sizes it is made for, in the text colour and a muted one. */
export const Mark = () => (
  <div className="playground-stack">
    {['var(--astra-color-text)', 'var(--astra-color-text-muted)'].map((color) => (
      <div key={color} className="playground-row" style={{ color, alignItems: 'end' }}>
        {[16, 24, 32, 48].map((size) => (
          <AstraMark key={size} width={size} height={size} />
        ))}
        <span style={{ fontFamily: 'var(--astra-font-ui)' }}>
          <AstraMark style={{ verticalAlign: '-0.125em', marginInlineEnd: '0.4em' }} />
          ASTRA Inventory
        </span>
      </div>
    ))}
  </div>
);

export const Badges = () => (
  <div className="playground-row">
    <Badge>Neutral</Badge>
    <Badge kind="input">Input</Badge>
    <Badge kind="decision">Decision</Badge>
    <Badge kind="output">Output</Badge>
    <Badge kind="finding">Finding</Badge>
    <Badge kind="prior_insight">Insight</Badge>
    <Badge status="ready">ready</Badge>
    <Badge status="stale">stale</Badge>
    <Badge tone="universe">baseline</Badge>
  </div>
);
