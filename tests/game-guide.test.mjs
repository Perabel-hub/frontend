import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';

const root = new URL('../', import.meta.url), folder = new URL('features/perabel/guide/games/', root);
const read = path => readFileSync(new URL(path, root), 'utf8');
const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const anything = new Proxy(function () {}, { get: (_, key) => key === Symbol.iterator ? [][Symbol.iterator] : anything, apply: () => anything });
const names = readdirSync(folder).map(file => file.replace('.tsx', ''));

test('every game has a guide', () => {
  const catalog = {};
  vm.runInNewContext(compile(read('features/perabel/shared/game-catalog.ts')), { exports: catalog, require: () => anything });
  const types = catalog.GAME_TYPES;
  assert.ok(types.length >= 12);
  for (const type of [...types, 'petris']) assert.ok(names.includes(type), type);
  const loader = read('features/perabel/guide/game-guide.tsx');
  for (const name of names) assert.ok(loader.includes(`guide/games/${name}"`), name);
});

test('each page has a picture and its words in three languages', () => {
  for (const name of names) {
    const source = readFileSync(new URL(`${name}.tsx`, folder), 'utf8'), exports = {};
    vm.runInNewContext(compile(source), { exports, require: path => path === 'react/jsx-runtime' ? jsx : anything });
    const { pages } = exports.default;
    assert.ok(pages.length >= 4, name);
    for (const page of pages) {
      assert.equal(typeof page.Picture, 'function');
      for (const words of [page.title, page.text]) {
        assert.equal(words.length, 3, name);
        assert.match(words[0], /[가-힣]/);
        for (const other of words.slice(1)) { assert.ok(other, words[0]); assert.doesNotMatch(other, /[가-힣]/, name); }
      }
    }
    for (const [, english, japanese] of source.matchAll(/\["[^"]*[가-힣][^"]*", "([^"]*)", "([^"]*)"\]/g)) assert.doesNotMatch(english + japanese, /[가-힣]/, name);
  }
});

test('the Skull King guide names the source of its signs', () => {
  assert.match(read('features/perabel/guide/games/skullking.tsx'), /game-icons\.net/);
});

test('the effects volume is shared, kept on the device and taken over from Petris once', () => {
  const load = stored => {
    const exports = {}, store = new Map(Object.entries(stored));
    const localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)) };
    vm.runInNewContext(compile(read('features/perabel/shared/use-effects-volume.ts')), {
      exports, localStorage, Event, window: { dispatchEvent() {} },
      require: () => ({ useSyncExternalStore: (_, get) => get() }),
    });
    return { ...exports, store };
  };
  const fresh = load({});
  assert.equal(fresh.useEffectsVolume(), 60);
  const usual = fresh.loudness();
  fresh.setEffectsVolume(0);
  assert.equal(fresh.loudness(), 0);
  assert.equal(load(Object.fromEntries(fresh.store)).useEffectsVolume(), 0);
  fresh.setEffectsVolume(100);
  assert.ok(fresh.loudness() > usual);
  assert.equal(load({ 'perabel:blocks-controls': '{"volume":25}' }).useEffectsVolume(), 25);
  assert.equal(load({ 'perabel:effects-volume': '40', 'perabel:blocks-controls': '{"volume":25}' }).useEffectsVolume(), 40);
});

test('a popup takes presses on a page that lets them through', () => {
  const page = read('features/perabel/solo/blocks/block-game.tsx'), dialog = read('features/perabel/shared/game-dialog.css');
  // The PETRIS page hands every press on to the machine behind it, so its guide must not stand in there.
  assert.ok(page.indexOf('<GuideWindow') > page.indexOf('</main>'));
  assert.match(dialog.match(/^dialog\.game-dialog \{[^}]*\}/m)[0], /pointer-events: auto/);
  assert.match(read('features/perabel/solo/blocks/use-block-game.ts'), /busyElsewhere = [^;]*dialog\[open\]/);
});
