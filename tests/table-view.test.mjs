import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import * as jsx from 'react/jsx-runtime';
import ts from 'typescript';

function harness() {
  const view3d = { unavailable: false, place: 'cafe', bright: 100, markUnavailable: () => { view3d.unavailable = true; } };
  const slots = [], told = [], pageStyle = {}, pageMarks = new Set(), page = { dataset: {}, style: { setProperty: (name, value) => { pageStyle[name] = value; } }, toggleAttribute: (name, on) => { pageMarks[on ? 'add' : 'delete'](name); }, removeAttribute: name => { pageMarks.delete(name); } };
  const effects = [];
  const box = { closest: () => page };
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
    '@/features/perabel/room/room-entrance': { useEntrance: () => ({ phase: null, onReady: done => { told.push(done); } }) },
    '@/features/perabel/games/table/table.css': {},
    '@/features/perabel/games/table/table-unavailable': { TableUnavailable: 'unavailable' },
    '@/features/perabel/games/table/table-loading': { TableLoading: 'loading' },
    '@/features/perabel/games/board/lazy-board-3d': { Board3D: 'board-3d' },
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
    do { cursor = 0; layout = 0; again = false; tree = TableView(BoardView({ view3d, scene: { game: 'go', width: 19, height: 19, desk } }).props); } while (again);
    const [table, loading] = tree.props.children;
    return { unavailable: table.type === 'unavailable', loading: loading.props, scene: table.type === 'board-3d' ? table.props : null, box: tree.props };
  }
  return { view3d, told, page, pageStyle, pageMarks, render };
}

test('without WebGL the page says so, and nobody waits for that player', () => {
  const h = harness();
  assert.equal(h.render().unavailable, false); assert.equal(h.told.at(-1), false);
  h.render().scene.onUnavailable();
  const { unavailable, scene, loading } = h.render();
  assert.equal(unavailable, true); assert.equal(scene, null);
  assert.equal(loading.done, true); assert.equal(h.told.at(-1), true);
});

test('the room page wears the colours of the chosen place', () => {
  const h = harness();
  h.render(); assert.equal(h.page.dataset.place, 'cafe');
  h.view3d.place = 'study';
  assert.equal(h.render().scene.place, 'study'); assert.equal(h.page.dataset.place, 'study');
});

test('a shade makes the page darker, and only the table gets brighter than usual', () => {
  const h = harness(), marks = () => [...h.pageMarks].join();
  h.render(); assert.equal(marks(), '');
  h.view3d.bright = 60; h.render(); assert.equal(marks(), 'data-shaded'); assert.equal(h.pageStyle['--shade'], '0.4');
  h.view3d.bright = 110; h.render(); assert.equal(marks(), 'data-shining'); assert.equal(h.pageStyle['--shine'], '1.1');
});

test('a table is covered until its first picture is complete', () => {
  const h = harness();
  assert.equal(h.render().loading.done, false);
  h.render().scene.onReady();
  assert.equal(h.render().loading.done, true); assert.equal(h.told.at(-1), true);
});

test('a board hands its proportions and its scene to the shared table', () => {
  const { box, scene } = harness().render();
  assert.equal(box['data-game'], 'go');
  assert.equal(box.style['--across'], 20); assert.equal(box.style['--down'], 20);
  assert.equal(scene.width, 19);
});
