import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
function load(file){const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:()=>({})});return exports}
const {resolveLocale,resolveBrowserLocale}=load('../features/i18n/locale.ts');
const {translate}=load('../features/i18n/messages.ts');
test('saved selection overrides browser language; weighted preferences choose supported locale',()=>{
 assert.equal(resolveLocale('ja','en-US'), 'ja');
 assert.equal(resolveLocale(null,'fr-FR,ja;q=0.8,en;q=0.2'),'ja');
 assert.equal(resolveLocale(null,'en-US,ko;q=0.5'),'en');
 assert.equal(resolveLocale(null,'fr;q=1,ja;q=0'),'en');
 assert.equal(resolveLocale(null,''),'ko');
});
test('browser locale restores the exact saved cookie then falls back to browser preferences',()=>{
 assert.equal(resolveBrowserLocale('theme=dark; perabel_locale=ja; other=1',['en-US']),'ja');
 assert.equal(resolveBrowserLocale('other_perabel_locale=ja; perabel_locale=invalid',['en-US','ko-KR']),'en');
 assert.equal(resolveBrowserLocale('',['fr-FR','ja-JP']),'ja');
 assert.equal(resolveBrowserLocale('',['de-DE']),'en');
 assert.equal(resolveBrowserLocale('',[]),'ko');
});
test('the root layout is static and leaves browser locale detection to its provider',()=>{
 const layout=readFileSync(new URL('../app/layout.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(layout,/next\/headers|\b(?:headers|cookies)\s*\(/);
 assert.match(layout,/<html lang="ko"/);
 assert.match(layout,/<LanguageProvider>/);
});
test('translations preserve Korean fallback and translate core menu and game names',()=>{
 assert.equal(translate('en','방 만들기'),'Create room');
 assert.equal(translate('ja','체스'),'チェス');
 assert.equal(translate('ko','체스'),'체스');
 assert.equal(translate('ko','초 단위'),'초');
 assert.equal(translate('en','toString'),'toString');
});
test('only the addresses of other languages decide the language',()=>{
 const {addressLocale,homeAddress}=load('../features/i18n/locale.ts');
 assert.equal(addressLocale(homeAddress.en),'en');
 assert.equal(addressLocale(homeAddress.ja),'ja');
 for(const path of ['/','/solo','/enter','/en/solo','/rooms/ABC123']) assert.equal(addressLocale(path),undefined,path);
});
