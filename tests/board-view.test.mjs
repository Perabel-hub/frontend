import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import * as jsx from 'react/jsx-runtime';
import ts from 'typescript';

function harness(enabled) {
  const view3d = { enabled, place: 'cafe', markUnavailable() { this.enabled = false; } };
  const slots = [], style = {}, attributes = new Set(), page = { dataset: {} };
  let leave, seen = '';
  const box = { closest: () => page, style: { setProperty: (name, value) => { style[name] = value; } }, toggleAttribute: (name, on) => (on ? attributes.add(name) : attributes.delete(name)) };
  let cursor = 0, again = false, tree;
  const dependencies = {
    react: {
      useRef: () => ({ current: box }),
      useLayoutEffect(effect, inputs) {
        if (String(inputs) === seen) return;
        seen = String(inputs);
        leave?.();
        leave = effect();
      },
      useState(initial) {
        const i = cursor++;
        if (!(i in slots)) slots[i] = initial;
        return [slots[i], next => { again ||= slots[i] !== next; slots[i] = next; }];
      },
    },
    'react/jsx-runtime': jsx,
    '@/features/perabel/games/board/lazy-board-3d': { Board3D: 'board-3d' },
    '@/features/perabel/games/board/board-game.css': {},
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/games/board/board-view.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require: name => dependencies[name] });
  function render() {
    do { cursor = 0; again = false; tree = exports.BoardView({ view3d, scene: { game: 'go', width: 19, height: 19 }, children: 'flat' }); } while (again);
    const [flat, scene] = tree.props.children;
    return { flat: !!flat, scene: scene ? scene.props : null };
  }
  return { view3d, style, attributes, page, render };
}

test('both boards are on the page only while the board is standing up or lying down', () => {
  const h = harness(false);
  assert.deepEqual(h.render(), { flat: true, scene: null });
  h.view3d.enabled = true;
  let shown = h.render();
  assert.equal(shown.flat, true); assert.equal(shown.scene.open, true); assert.equal(shown.scene.raised, false);
  shown.scene.onRise(0); assert.equal(h.style['--flat'], '1'); assert.equal(h.attributes.has('data-raised'), false);
  shown.scene.onRise(1); assert.equal(h.style['--flat'], '0'); assert.equal(h.attributes.has('data-raised'), true);
  shown.scene.onSettled(true);
  shown = h.render();
  assert.equal(shown.flat, false); assert.equal(shown.scene.open, true);
  h.view3d.enabled = false;
  shown = h.render();
  assert.equal(shown.flat, true); assert.equal(shown.scene.open, false);
  shown.scene.onRise(0); shown.scene.onSettled(false);
  assert.deepEqual(h.render(), { flat: true, scene: null });
});

test('turning back halfway keeps the same scene, and a room opened in 3D starts there', () => {
  const h = harness(false);
  h.render(); h.view3d.enabled = true; h.render(); h.view3d.enabled = false;
  const shown = h.render();
  assert.equal(shown.flat, true); assert.equal(shown.scene.open, false);
  const direct = harness(true).render();
  assert.equal(direct.flat, false); assert.equal(direct.scene.raised, true);
});

test('without WebGL the flat board comes back', () => {
  const h = harness(false);
  h.render(); h.view3d.enabled = true;
  h.render().scene.onUnavailable();
  assert.deepEqual(h.render(), { flat: true, scene: null });
  assert.equal(h.style['--flat'], '1');
});

test('the room page wears the colours of the chosen place only in 3D', () => {
  const h = harness(false);
  h.render(); assert.equal('place' in h.page.dataset, false);
  h.view3d.enabled = true; h.render(); assert.equal(h.page.dataset.place, 'cafe');
  h.view3d.place = 'study';
  assert.equal(h.render().scene.place, 'study'); assert.equal(h.page.dataset.place, 'study');
  h.view3d.enabled = false; h.render(); assert.equal('place' in h.page.dataset, false);
});
