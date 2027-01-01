import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('ads.txt: authorized seller record matches AdSense account and ad loader', () => {
  const content = read('../public/ads.txt');
  assert.match(content, /^google\.com, pub-4357486190909790, DIRECT, f08c47fec0942fa0\r?\n$/);
  const publisher = content.split(',')[1].trim();
  assert.ok(read('../app/layout.tsx').includes(`"google-adsense-account": "ca-${publisher}"`));
  assert.ok(read('../features/ads/lobby-ads.tsx').includes(`adsbygoogle.js?client=ca-${publisher}`));
});

test('ads.txt: standalone Docker runtime includes the public directory', () => {
  assert.match(read('../Dockerfile'), /COPY --from=builder --chown=node:node \/app\/public \.\/public/);
});
