import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const read = path => readFileSync(new URL(`../features/perabel/${path}`, import.meta.url), 'utf8');
const css = read('games/board/places.css');
function load(path, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { exports, require: name => dependencies[name], ...globals });
  return exports;
}
const placeList = load('games/board/places.ts');
const registered = Object.fromEntries([...css.matchAll(/@property --([\w-]+) \{[^}]*initial-value: (#\w+)/g)].map(([, name, value]) => [name, value]));
const palette = place => Object.fromEntries([...css.match(new RegExp(`\\[data-place="${place}"\\] \\{([^}]*)\\}`))[1].matchAll(/--([\w-]+): (#\w{6});/g)].map(([, name, value]) => [name, value]));
function contrast(a, b) {
  const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test('every place sets every colour that fades, and its text stays readable', () => {
  for (const place of placeList.places) {
    const colors = palette(place);
    assert.deepEqual(Object.keys(colors).filter(name => name !== 'scene').sort(), Object.keys(registered).sort(), place);
    for (const [ink, paper] of [['text', 'surface'], ['text', 'surface-subtle'], ['text-secondary', 'surface-subtle'], ['text-muted', 'surface-subtle'], ['action', 'surface'], ['action', 'action-soft'], ['on-action', 'action'], ['danger', 'danger-soft']]) {
      assert.ok(contrast(colors[ink], colors[paper]) >= 4.5, `${place}: ${ink} on ${paper} is ${contrast(colors[ink], colors[paper]).toFixed(2)}`);
    }
  }
});

test('the flat board keeps the usual colours', () => {
  const usual = read('styles/wood-theme.css');
  for (const [name, value] of Object.entries(registered)) assert.ok(usual.includes(`--${name}: ${value};`), name);
});

function store(saved = {}) {
  const listeners = [];
  const react = { useState: value => [value, () => {}], useSyncExternalStore: (_, get) => get() };
  const localStorage = { getItem: name => saved[name] ?? null, setItem: (name, value) => { saved[name] = value; } };
  const { useView3D } = load('shared/use-view-3d.ts', { react, '@/features/perabel/games/board/places': placeList },
    { localStorage, Event: class {}, window: { dispatchEvent: event => listeners.push(event) } });
  return { useView3D, saved, listeners };
}

test('the chosen place is kept on this device, and an unknown one falls back to the first', () => {
  const s = store();
  assert.equal(s.useView3D().place, 'cafe');
  s.useView3D().moveTo('tavern');
  assert.equal(s.useView3D().place, 'tavern'); assert.equal(s.saved['perabel:3d-place'], 'tavern'); assert.equal(s.listeners.length, 1);
  assert.equal(s.useView3D().enabled, false);
  assert.equal(store({ 'perabel:3d-place': 'hanok' }).useView3D().place, 'hanok');
  assert.equal(store({ 'perabel:3d-place': 'moon' }).useView3D().place, 'cafe');
});
