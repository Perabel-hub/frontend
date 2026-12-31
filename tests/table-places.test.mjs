import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const read = path => readFileSync(new URL(`../features/perabel/${path}`, import.meta.url), 'utf8');
const css = read('games/table/places.css');
function load(path, dependencies = {}, globals = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText,
    { exports, require: name => dependencies[name], ...globals });
  return exports;
}
const placeList = load('games/table/places.ts'), levels = load('games/table/graphics.ts');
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

test('the bare table has a name and nothing around it', () => {
  assert.equal(placeList.placeNames.plain, '테이블');
  assert.match(read('games/table/stage/places/plain.ts'), /count: 0,[^}]*\}, steam: \[\]/);
});

test('a page without a table keeps the usual colours', () => {
  const usual = read('styles/wood-theme.css');
  for (const [name, value] of Object.entries(registered)) assert.ok(usual.includes(`--${name}: ${value};`), name);
});

function store(saved = {}, small = false) {
  const listeners = [];
  const react = { useState: value => [value, () => {}], useSyncExternalStore: (_, get) => get() };
  const localStorage = { getItem: name => saved[name] ?? null, setItem: (name, value) => { saved[name] = value; } };
  const { useView3D, ...levelsOfLight } = load('shared/use-view-3d.ts', { react, '@/features/perabel/games/table/places': placeList, '@/features/perabel/games/table/graphics': levels },
    { localStorage, matchMedia: () => ({ matches: small }), Event: class {}, window: { dispatchEvent: event => listeners.push(event) } });
  return { useView3D, ...levelsOfLight, saved, listeners };
}

test('the chosen place is kept on this device, and an unknown one falls back to the first', () => {
  const s = store();
  assert.equal(s.useView3D().place, 'cafe');
  s.useView3D().moveTo('tavern');
  assert.equal(s.useView3D().place, 'tavern'); assert.equal(s.saved['perabel:3d-place'], 'tavern'); assert.equal(s.listeners.length, 1);
  assert.equal(s.useView3D().unavailable, false);
  assert.equal(store({ 'perabel:3d-place': 'hanok' }).useView3D().place, 'hanok');
  assert.equal(store({ 'perabel:3d-place': 'moon' }).useView3D().place, 'cafe');
});

test('the graphics level follows the device until the player chooses one', () => {
  assert.equal(store().useView3D().quality, 'high');
  const phone = store({}, true);
  assert.equal(phone.useView3D().quality, 'low');
  phone.useView3D().draw('medium');
  assert.equal(phone.useView3D().quality, 'medium'); assert.equal(phone.saved['perabel:3d-quality'], 'medium'); assert.equal(phone.listeners.length, 1);
  assert.equal(store({ 'perabel:3d-quality': 'high' }, true).useView3D().quality, 'high');
  assert.equal(store({ 'perabel:3d-quality': 'ultra' }).useView3D().quality, 'high');
});

test('a higher level never takes an effect away, and the lowest one has none', () => {
  const [low, medium, high] = levels.qualities.map(quality => levels.graphics[quality]);
  for (const name of Object.keys(high)) {
    assert.ok(Number(low[name]) <= Number(medium[name]) && Number(medium[name]) <= Number(high[name]), name);
    if (typeof high[name] === 'boolean') assert.deepEqual([low[name], high[name]], [false, true], name);
  }
});

test('brightness is shown as 0 to 100 per cent, and what was saved before looks the same', () => {
  const { shownBrightness, realBrightness, useView3D, brightness } = store({ 'perabel:brightness': '60' });
  assert.equal(useView3D().bright, 60);
  assert.deepEqual([brightness.least, brightness.usual, brightness.most].map(shownBrightness), [0, 80, 100]);
  assert.deepEqual([0, 80, 100].map(realBrightness), [40, 100, 115]);
  for (let shown = 0; shown <= 100; shown++) assert.equal(shownBrightness(realBrightness(shown)), shown);
});
