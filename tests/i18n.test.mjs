import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
function load(file){const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:()=>({})});return exports}
const {resolveLocale}=load('../features/i18n/locale.ts');
const {translate}=load('../features/i18n/messages.ts');
test('saved selection overrides browser language; weighted preferences choose supported locale',()=>{
 assert.equal(resolveLocale('ja','en-US'), 'ja');
 assert.equal(resolveLocale(null,'fr-FR,ja;q=0.8,en;q=0.2'),'ja');
 assert.equal(resolveLocale(null,'en-US,ko;q=0.5'),'en');
 assert.equal(resolveLocale(null,'fr;q=1,ja;q=0'),'en');
 assert.equal(resolveLocale(null,''),'ko');
});
test('translations preserve Korean fallback and translate core menu and game names',()=>{
 assert.equal(translate('en','방 만들기'),'Create room');
 assert.equal(translate('ja','체스'),'チェス');
 assert.equal(translate('ko','체스'),'체스');
 assert.equal(translate('ko','초 단위'),'초');
 assert.equal(translate('en','toString'),'toString');
});
