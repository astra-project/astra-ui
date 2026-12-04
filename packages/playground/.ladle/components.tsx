/// <reference types="vite/client" />
import type { GlobalProvider } from '@ladle/react';
import { useLayoutEffect } from 'react';
import '@astra-spec/ui/styles.css';
import './playground.css';

// The playground shows the package as a host gets it: the bundled ASTRA brand,
// with Ladle's theme switch mapped to the page-level scheme attribute so
// portals and nested islands follow it too.
export const Provider: GlobalProvider = ({ children, globalState }) => {
  const scheme = globalState.theme === 'dark' ? 'dark' : 'light';
  useLayoutEffect(() => {
    document.documentElement.dataset.astraColorScheme = scheme;
  }, [scheme]);
  return <div className="astra-ui playground-root">{children}</div>;
};
