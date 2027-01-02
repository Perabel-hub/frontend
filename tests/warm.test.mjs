import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function load(file, globals) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../features/perabel/shared/${file}.ts`, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, require: () => ({ useEffect() {} }), ...globals });
  return exports;
}
const settled = () => new Promise(done => setImmediate(done));

function page({ connection, readyState = 'complete' } = {}) {
  const asked = [], idle = [], listeners = {};
  class Image {
    set src(url) { this.url = url; asked.push(this); }
    decode() { return new Promise((resolve, reject) => { this.arrive = resolve; this.fail = reject; }); }
  }
  const { warm } = load('warm', {
    Image, document: { readyState }, navigator: { connection },
    requestIdleCallback: then => idle.push(then), cancelIdleCallback: id => { idle[id - 1] = () => {}; },
    addEventListener: (name, then) => { listeners[name] = then; }, removeEventListener: name => { delete listeners[name]; },
  });
  return { warm, asked, listeners, rest: () => idle.splice(0).forEach(then => then()) };
}

test('pictures are fetched ahead only when the page rests, a few at a time and in order', async () => {
  const h = page({ readyState: 'loading' });
  h.warm(['a', 'b', 'c', 'd', 'e']);
  h.rest();
  assert.equal(h.asked.length, 0);
  h.listeners.load();
  assert.equal(h.asked.length, 0);
  h.rest();
  assert.deepEqual(h.asked.map(({ url }) => url), ['a', 'b', 'c']);
  assert.ok(h.asked.every(({ fetchPriority }) => fetchPriority === 'low'));
  h.asked[1].arrive();
  // One that is missing does not hold up the rest.
  h.asked[0].fail(new Error());
  await settled();
  assert.deepEqual(h.asked.map(({ url }) => url), ['a', 'b', 'c', 'd', 'e']);
});

test('leaving a screen stops its queue and lets go of everything, also of what comes late', async () => {
  const h = page(), released = [];
  let finish;
  const stop = h.warm([async () => () => released.push('early'), () => new Promise(done => { finish = () => done(() => released.push('late')); }), 'a', 'b', 'c']);
  h.rest();
  await settled();
  const before = h.asked.length;
  stop();
  assert.deepEqual(released, ['early']);
  finish();
  for (const { arrive } of h.asked) arrive?.();
  await settled();
  assert.deepEqual(released, ['early', 'late']);
  assert.equal(h.asked.length, before);
});

test('nothing is fetched ahead for somebody who saves data', () => {
  for (const connection of [{ saveData: true }, { effectiveType: '2g' }]) {
    const h = page({ connection });
    h.warm(['a']);
    h.rest();
    assert.equal(h.asked.length, 0);
  }
});

test('what is shared is cleaned up once nobody has held it for a while', () => {
  let cleaned = 0, timers = new Map(), id = 0;
  const { keeper } = load('keeper', { setTimeout: then => { timers.set(++id, then); return id; }, clearTimeout: gone => timers.delete(gone) });
  const pass = () => { const due = [...timers.values()]; timers.clear(); due.forEach(then => then()); };
  const hold = keeper(() => cleaned++), first = hold(), second = hold();
  first(); first(); pass();
  assert.equal(cleaned, 0);
  second();
  // Somebody comes back in time.
  const third = hold(); pass();
  assert.equal(cleaned, 0);
  third(); pass();
  assert.equal(cleaned, 1);
});
