import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const exports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../../features/perabel/shared/game-catalog.ts', import.meta.url), 'utf8'), {
  compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
}).outputText, {exports,require:name=>{if(name==='lucide-react') return new Proxy({},{get:()=>()=>null});throw new Error(name);}});
export const catalog=exports;
