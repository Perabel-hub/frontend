import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
/** Runs one plain module of the app. Whatever it imports comes from `modules`. */
export function loadModule(file, modules = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'), {
    compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText, {exports,Object,require:name=>{if(name==='lucide-react') return new Proxy({},{get:()=>()=>null});if(name in modules) return modules[name];throw new Error(name);}});
  return exports;
}
export const types = loadModule('features/perabel/shared/types.ts');
export const catalog = loadModule('features/perabel/shared/game-catalog.ts', {'@/features/perabel/shared/types':types});
export const gameOptions = loadModule('features/perabel/shared/game-options.ts', {'@/features/perabel/shared/types':types});
