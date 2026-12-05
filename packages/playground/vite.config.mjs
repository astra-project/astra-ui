import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const source = fileURLToPath(new URL('../react/src/', import.meta.url));

export default defineConfig(({ command, isPreview }) => ({
  base: './',
  publicDir: 'assets',
  // Watch workspace source during authoring. The deployed build resolves the
  // public package exports just like a consumer.
  resolve: {
    alias: command === 'serve' && !isPreview
      ? [{ find: /^@astra-spec\/ui\/(primitives|components|blocks|views|model|lib)$/, replacement: source + '$1/index.ts' }]
      : [],
  },
}));
