import { Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AstraMark } from '@astra-spec/ui/primitives';
import '@astra-spec/ui/styles.css';
import './playground.css';
import { catalog, composedExamples, examples } from './catalog';
import { Badges, Mark } from './brand.examples';
import { InlineReferences } from './inline-references.examples';

const params = new URLSearchParams(location.search);
const scheme = params.get('theme') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.astraColorScheme = scheme;
const selected = examples.find(example => example.id === params.get('example'));

function href(id?: string, isolated = false, theme = scheme) {
  const query = new URLSearchParams();
  if (id) query.set('example', id);
  if (isolated) query.set('view', 'isolated');
  if (theme === 'dark') query.set('theme', theme);
  return query.size ? '?' + query.toString() : location.pathname;
}

const featured = [
  { id: 'AstraMark/sizes', name: 'AstraMark', Sample: Mark },
  { id: 'Badge/variants', name: 'Badge', Sample: Badges },
  { id: 'InlineReference/kinds', name: 'InlineReference', Sample: InlineReferences },
];

function Overview() {
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(query);
  const groups = Object.entries(catalog).map(([group, entries]) => ({
    group,
    entries: entries.filter(entry => matches(entry.name)),
    composed: Object.entries(composedExamples[group] ?? {}).filter(([name]) => matches(name)),
  })).filter(group => group.entries.length || group.composed.length);

  return <>
    <h1>Component catalog</h1>
    <div className="specimens">
      {featured.map(({ id, name, Sample }) =>
        <section key={id}>
          <h2><a href={href(id)}>{name} ↗</a></h2>
          <div className="astra-ui"><Sample /></div>
        </section>)}
    </div>

    <label className="filter">Find a component
      <input type="search" value={filter} onChange={event => setFilter(event.target.value)} />
    </label>
    {groups.length === 0 && <p role="status">No components match “{filter}”.</p>}
    <div className="index">
      {groups.map(({ group, entries, composed }) =>
        <section key={group}>
          <h2>{group}</h2>
          <ul>{entries.map(({ name }) => <li key={name}>
            <a href={href(examples.find(item => item.name === name)?.id)}>{name}</a>
          </li>)}</ul>
          {composed.length > 0 && <details open={query ? true : undefined}>
            <summary>Composed elements</summary>
            <ul>{composed.map(([name, id]) => <li key={name}><a href={href(id)}>{name}</a></li>)}</ul>
          </details>}
        </section>)}
    </div>
  </>;
}

const included = Object.values(composedExamples).flatMap(Object.entries)
  .filter(([, id]) => id === selected?.id).map(([name]) => name);

function App() {
  if (params.has('example') && !selected) return <main><h1>Example unavailable</h1><a href={href()}>Browse the catalog</a></main>;
  if (selected && params.get('view') === 'isolated') {
    const Sample = selected.render;
    return <Suspense fallback={<p role="status">Loading example…</p>}>
      <main className="astra-ui playground-root"><Sample /></main>
    </Suspense>;
  }
  return <>
    <header className="mast"><a href={href()}><AstraMark /> ASTRA UI</a>
      <a href={href(selected?.id, false, scheme === 'light' ? 'dark' : 'light')}>{scheme === 'light' ? 'Dark' : 'Light'} mode</a></header>
    <main className="catalog">{selected ? <>
      <a className="back" href={href()}>← Catalog</a><h1>{selected.name}</h1>
      <div className="toolbar"><nav aria-label="Example states">{examples.filter(item => item.name === selected.name).map(item =>
        <a key={item.id} aria-current={item === selected ? 'page' : undefined} href={href(item.id)}>{item.state}</a>)}</nav>
        <a href={href(selected.id, true)}>Open example ↗</a></div>
      {included.length > 0 && <p className="composition">Includes {included.join(', ')}</p>}
      <iframe title={selected.name + ' · ' + selected.state} src={href(selected.id, true)} />
    </> : <Overview />}</main>
  </>;
}

if (selected) document.title = selected.name + ' · ' + selected.state + ' · ASTRA UI';
const root = document.getElementById('root');
if (!root) throw new Error('Missing catalog root');
createRoot(root).render(<App />);
