import assert from 'node:assert/strict';
import { mkdir, rm } from 'node:fs/promises';
import * as primitives from '@astra-spec/ui/primitives';
import * as components from '@astra-spec/ui/components';
import * as blocks from '@astra-spec/ui/blocks';
import * as views from '@astra-spec/ui/views';
import { chromium } from 'playwright';
import { serveBuilt } from './serve-built.mjs';
import { checkRendering } from './check-rendering.mjs';

const output = new URL('../screenshots/catalog/', import.meta.url);
const { base, close } = await serveBuilt();
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== new URL(base).origin) {
      errors.push('External resource: ' + request.url());
    }
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await page.goto(base);
  const componentLinks = page.locator('.index a');
  await componentLinks.first().waitFor();
  const names = new Set(await componentLinks.allTextContents());
  for (const group of [primitives, components, blocks, views]) {
    for (const name of Object.keys(group).filter(name => /^[A-Z][a-z]/.test(name))) {
      assert.ok(names.has(name), name + ' needs a catalog example');
    }
  }
  const componentPages = await page.locator('.index section > ul a').evaluateAll(links => links.map(link => link.href));
  const composed = await page.locator('.index details a').evaluateAll(links => links.map(link => new URL(link.href).searchParams.get('example')));
  const ids = new Set();
  for (const component of componentPages) {
    await page.goto(component);
    const states = page.getByRole('navigation', { name: 'Example states' }).getByRole('link');
    await states.first().waitFor();
    for (const id of await states.evaluateAll(links => links.map(link => new URL(link.href).searchParams.get('example')))) {
      assert.ok(id && !ids.has(id), 'Each catalog state needs a unique URL');
      ids.add(id);
    }
  }
  for (const id of composed) assert.ok(ids.has(id), 'Missing composition example: ' + id);
  for (const theme of ['light', 'dark']) {
    for (const id of [null, ...ids]) {
      const url = new URL(base);
      url.searchParams.set('theme', theme);
      if (id) {
        url.searchParams.set('example', id);
        url.searchParams.set('view', 'isolated');
      }
      await page.goto(url.href, { waitUntil: 'networkidle' });
      await page.locator(id ? '.playground-root > *' : '.index').first().waitFor();
      if (id?.startsWith('PaperPdfViewer/')) await page.locator('[data-page] canvas').first().waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(image => image.decode()));
      });
      await checkRendering(page);
      const filename = (id ?? 'overview').replaceAll('/', '--') + '--' + theme + '.png';
      await page.screenshot({ path: new URL(filename, output).pathname, fullPage: true, animations: 'disabled' });
      assert.deepEqual(errors, [], url.href);
    }
  }
  console.log('Captured the overview and ' + ids.size + ' catalog states in both themes.');
} finally {
  await browser?.close();
  await close();
}
