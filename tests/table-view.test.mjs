import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import * as jsx from 'react/jsx-runtime';
import ts from 'typescript';

function harness(enabled) {
  const view3d = { enabled, place: 'cafe', bright: 100, markUnavailable() { this.enabled = false; } };
  const slots = [], style = {}, attributes = new Set(), pageStyle = {}, pageMarks = new Set(), page = { dataset: {}, style: { setProperty: (name, value) => { pageStyle[name] = value; } }, toggleAttribute: (name, on) => { pageMarks[on ? 'add' : 'delete'](name); }, removeAttribute: name => { pageMarks.delete(name); } };
  const effects = [];
  const box = { closest: () => page, style: { setProperty: (name, value) => { style[name] = value; } }, toggleAttribute: (name, on) => (on ? attributes.add(name) : attributes.delete(name)) };
  let cursor = 0, layout = 0, again = false, tree;
  const dependencies = {
    react: {
      useRef: () => ({ current: box }),
      useEffect: effect => effect(),
      useLayoutEffect(effect, inputs) {
        const known = effects[layout] ??= {};
        layout++;
        if (String(inputs) === known.inputs) return;
        known.inputs = String(inputs);
        known.leave?.();
        known.leave = effect();
      },
      useState(initial) {
        const i = cursor++;
        if (!(i in slots)) slots[i] = initial;
        return [slots[i], next => { again ||= slots[i] !== next; slots[i] = next; }];
      },
    },
    'react/jsx-runtime': jsx,
    '@/features/perabel/room/room-entrance': { useEntrance: () => ({ phase: null, onReady() {} }) },
    '@/features/perabel/games/table/table.css': {},
    '@/features/perabel/games/table/flat-scene': { FlatScene: 'flat-scene' },
    '@/features/perabel/games/table/table-loading': { TableLoading: 'loading' },
    '@/features/perabel/games/board/lazy-board-3d': { Board3D: 'board-3d' },
    '@/features/perabel/games/board/board-game.css': {},
  };
  function load(path) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../features/perabel/games/${path}`, import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, require: name => dependencies[name] });
    return exports;
  }
  const { TableView } = load('table/table-view.tsx');
  dependencies['@/features/perabel/games/table/table-view'] = { TableView };
  const { BoardView } = load('board/board-view.tsx');
  function render(desk) {
    do { cursor = 0; layout = 0; again = false; tree = TableView(BoardView({ view3d, scene: { game: 'go', width: 19, height: 19, desk }, children: 'flat' }).props); } while (again);
    const [top, flat, scene, loading] = tree.props.children;
    return { top: !!top, flat: !!flat, loading: loading ? loading.props : null, scene: scene ? scene.props : null, box: tree.props };
  }
  const shown = () => { const { flat, scene } = render(); return { flat, scene }; };
  return { view3d, style, attributes, page, pageStyle, pageMarks, render, shown };
}

test('both boards are on the page only while the board is standing up or lying down', () => {
  const h = harness(false);
  assert.deepEqual(h.shown(), { flat: true, scene: null });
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
  assert.deepEqual(h.shown(), { flat: true, scene: null });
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
  assert.deepEqual(h.shown(), { flat: true, scene: null });
  assert.equal(h.style['--flat'], '1');
});

test('the room page wears the colours of the chosen place, and in 2D its table is seen from above', () => {
  const h = harness(false);
  assert.equal(h.render().top, true); assert.equal(h.page.dataset.place, 'cafe');
  h.view3d.enabled = true; h.render().scene.onSettled(true); assert.equal(h.render().top, false); assert.equal(h.page.dataset.place, 'cafe');
  h.view3d.place = 'study';
  assert.equal(h.render().scene.place, 'study'); assert.equal(h.page.dataset.place, 'study');
  h.view3d.enabled = false; assert.equal(h.render().top, true); assert.equal(h.page.dataset.place, 'study');
});

test('a shade makes the page darker, and only the table gets brighter than usual', () => {
  const h = harness(false), marks = () => [...h.pageMarks].join();
  h.render(); assert.equal(marks(), '');
  h.view3d.bright = 60; h.render(); assert.equal(marks(), 'data-shaded'); assert.equal(h.pageStyle['--shade'], '0.4');
  h.view3d.bright = 110; h.render(); assert.equal(marks(), 'data-shining'); assert.equal(h.pageStyle['--shine'], '1.1');
});

test('a table is covered until its first picture is complete, and only when it starts in 3D', () => {
  const h = harness(true);
  assert.equal(h.render({}).loading.done, false);
  h.render({}).scene.onReady();
  assert.equal(h.render({}).loading.done, true);
  const flat = harness(false);
  flat.render({}); flat.view3d.enabled = true;
  assert.equal(flat.render({}).loading, null);
  const broken = harness(true);
  broken.render({}).scene.onUnavailable();
  assert.equal(broken.render({}).loading.done, true);
});

test('a board hands its proportions and its scene to the shared table', () => {
  const { box, scene } = harness(true).render();
  assert.equal(box['data-game'], 'go');
  assert.equal(box.style['--across'], 20); assert.equal(box.style['--down'], 20);
  assert.equal(scene.width, 19);
});
