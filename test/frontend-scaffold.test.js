import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'frontend');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('Next frontend candidate has isolated scripts and required configuration', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.private, true);
  assert.match(manifest.scripts.dev, /3100/);
  for (const dependency of ['next', 'react', 'react-dom', '@vanilla-extract/css']) assert.ok(manifest.dependencies[dependency], dependency);
  assert.ok(manifest.devDependencies['@vanilla-extract/next-plugin']);
  assert.match(read('next.config.mjs'), /createVanillaExtractPlugin/);
  assert.ok(existsSync(resolve(root, 'app', 'styles.css.ts')));
});

test('frontend provides accessible navigation and API-backed catalog', () => {
  const layout = read('app/layout.tsx');
  assert.match(layout, /Skip to main content/);
  assert.match(layout, /id="main-content"/);
  assert.match(layout, /aria-label="Primary"/);
  assert.match(read('app/page.tsx'), /sample listings only/);
  assert.match(read('app/page.tsx'), /role="search"/);
  assert.match(read('app/explore/page.tsx'), /\/catalog\?/);
  assert.match(read('app/explore/page.tsx'), /role="search"/);
  assert.match(read('app/explore/page.tsx'), /encodeURIComponent\(item.id\)/);
  assert.match(read('app/explore/\[id\]/page.tsx'), /notFound\(\)/);
  assert.match(read('app/explore/\[id\]/page.tsx'), /\/catalog\//);
});
