import { fileURLToPath } from 'node:url';
import { preview } from 'vite';

export async function serveBuilt() {
  const server = await preview({
    root: fileURLToPath(new URL('../', import.meta.url)),
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  });
  return { base: server.resolvedUrls.local[0], close: () => server.close() };
}
