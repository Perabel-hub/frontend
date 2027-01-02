import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {readdirSync,readFileSync} from 'node:fs';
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
test('the script before the first paint hides the served Korean from those who read another language',()=>{
 const locale=load('../features/i18n/locale.ts'),exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/i18n/first-paint.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:()=>locale});
 const run=(cookie,languages,pathname='/',userAgent='Chrome')=>{
  const html={lang:'ko',pending:false,setAttribute(){this.pending=true},removeAttribute(){this.pending=false}};
  vm.runInNewContext(exports.firstPaintScript,{document:{documentElement:html,cookie},navigator:{languages,language:languages[0],userAgent},location:{pathname},setTimeout(){}});
  return [html.lang,html.pending];
 };
 for(const cookie of ['','perabel_locale=ko','a=1; perabel_locale=en','perabel_locale=ja; b=2','perabel_locale=xx','other_perabel_locale=ja'])
  for(const languages of [['ko-KR','en-US'],['en-US','ko'],['ja'],['fr-FR','ja-JP'],['de-DE'],[]]){
   const expected=resolveBrowserLocale(cookie,languages);
   assert.deepEqual(run(cookie,languages,'/solo'),[expected,expected!=='ko'],`${cookie} ${languages}`);
  }
 assert.deepEqual(run('perabel_locale=ko',['ko'],'/en'),['en',false]); // Served in English already.
 assert.deepEqual(run('',['en-US'],'/','Googlebot/2.1'),['ko',false]);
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
const i18n=name=>load(`../features/i18n/${name}.ts`);
const messages=(()=>{const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/i18n/messages.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>i18n(name.split('/').at(-1))});return exports})();
test('numbers, times and what the server joins are translated as well',()=>{
 const en=text=>messages.translate('en',text),ja=text=>messages.translate('ja',text),ko=text=>messages.translate('ko',text);
 assert.equal(en('60초'),'60s');
 assert.equal(ja('1분 30초'),'1分30秒');
 assert.equal(en('중급 봇 2'),'Medium bot 2');
 assert.equal(en('2번 (자리)'),'Seat 2');
 assert.equal(ko('2번 (자리)'),'2번');
 assert.equal(en('2인 · 4인'),'2 players · 4 players');
 assert.equal(en('이 게임은 2, 4명일 때 시작할 수 있어요.'),'This game starts with 2, 4 players.');
 assert.equal(en('흑 시간 초과 · 백 승리'),'Black ran out of time · White wins');
 assert.equal(en('계가 완료 · 흑 45 / 백 43.5 (덤 6.5집)'),'Counted · Black 45 / White 43.5 (komi 6.5)');
 assert.equal(en('3 apples'),'3 apples');
});
test('no Korean is written past the translations',()=>{
 // The dashboard, the list of shows and their players belong to administrators, and the policies and the guides hold their own translations.
 const skip=/^features\/(admin|legal|i18n)\/|\/guide\/games\/|-effects\.ts$/;
 const root=new URL('../',import.meta.url),files=[];
 const walk=dir=>{for(const entry of readdirSync(new URL(dir,root),{withFileTypes:true})){const path=dir+entry.name;if(entry.isDirectory())walk(path+'/');else if(path.endsWith('.tsx')&&!skip.test(path))files.push(path)}};
 ['features/','app/','components/'].forEach(walk);
 const korean=/[가-힣]/,wrong=[];
 const report=(source,node,text)=>wrong.push(`${source.fileName}:${source.getLineAndCharacterOfPosition(node.getStart()).line+1} ${text.trim()}`);
 const known=text=>!korean.test(messages.translate('en',text))&&!korean.test(messages.translate('ja',text));
 for(const path of files){
  const source=ts.createSourceFile(path,readFileSync(new URL(path,root),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const spoken=node=>{ // The texts that a translated expression can turn into.
   if(ts.isStringLiteralLike(node))return [node];
   if(ts.isTemplateExpression(node))return [node];
   if(ts.isConditionalExpression(node))return [...spoken(node.whenTrue),...spoken(node.whenFalse)];
   if(ts.isParenthesizedExpression(node))return spoken(node.expression);
   return [];
  };
  const visit=node=>{
   if(ts.isJsxText(node)&&korean.test(node.text))report(source,node,node.text);
   // Other components may translate what they are given.
   if(ts.isJsxAttribute(node)&&/^([a-z]|GameDialog$)/.test(node.parent.parent.tagName.getText())&&/^(aria-label|title|alt|placeholder)$/.test(node.name.getText())&&node.initializer){
    const value=ts.isJsxExpression(node.initializer)?node.initializer.expression:node.initializer;
    if(value)for(const part of spoken(value))if(korean.test(ts.isTemplateExpression(part)?[part.head,...part.templateSpans.map(span=>span.literal)].map(x=>x.text).join(''):part.text))report(source,part,part.getText());
   }
   if(ts.isCallExpression(node)&&node.expression.getText()==='t'&&node.arguments[0])for(const part of spoken(node.arguments[0])){
    const text=ts.isTemplateExpression(part)?part.head.text+part.templateSpans.map(span=>'2'+span.literal.text).join(''):part.text;
    if(korean.test(text)&&!known(text))report(source,part,text);
   }
   ts.forEachChild(node,visit);
  };
  visit(source);
 }
 assert.deepEqual(wrong,[]);
});
test('bots and members without a name are shown in the language of the viewer, chosen names stay',()=>{
 const exports={},types={isBot:id=>id.startsWith('bot:'),roomMembers:room=>room.players,memberName:(room,id)=>room.memberProfiles[id]?.name||`플레이어 ${room.players.indexOf(id)+1}`};
 vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/perabel/shared/localize-room.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:()=>types});
 const room={players:['a','bot:1','c'],memberProfiles:{a:{name:'중급 봇 1',photo:'x'},'bot:1':{name:'고급 봇 1',photo:''}}};
 const en=text=>messages.translate('en',text),shown=exports.localizeRoom(room,en);
 assert.equal(shown.memberProfiles.a.name,'중급 봇 1');
 assert.equal(shown.memberProfiles['bot:1'].name,'Hard bot 1');
 assert.equal(shown.memberProfiles.c.name,'Player 3');
 assert.equal(exports.localizeRoom(room,en),shown);
 assert.equal(exports.localizeRoom(room,text=>messages.translate('ko',text)),room);
});
