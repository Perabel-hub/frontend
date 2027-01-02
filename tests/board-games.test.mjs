import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as jsx from 'react/jsx-runtime';
import {catalog} from './helpers/game-catalog.mjs';

function load(file,deps={}) {
  const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:name=>{if(name==="@/features/i18n/language-provider")return {useTranslation:()=>key=>key};if(name in deps)return deps[name];throw new Error(name);}});return exports;
}
const types=load('../features/perabel/shared/types.ts');
function state(type='othello') {
  const width=type==='janggi'?9:type==='go'?19:8,height=type==='janggi'?10:width;
  return {id:'game',type,phase:'playing',players:['a','b'],width,height,board:Array(width*height).fill(''),moves:[],legalMoves:[{to:19}],turnId:'a',winnerId:null,result:'',startedAt:1,finishedAt:null,passes:0,captures:[0,0]};
}
function harness(g=state(),viewerId='a') {
  let cursor=0,tree;const states=[],calls=[],stub=()=>null;
  const connection={now:0,refused:0,viewerId,status:'connected',pending:false,client:{boardMove:async(...args)=>calls.push(args),boardResign:async()=>{},returnToRoom:async()=>{}}};
  const room={id:'room',roomCode:'ABC123',name:'test',hostId:'a',players:['a','b'],spectatorIds:['watcher'],status:'playing',maxPlayer:8,gameType:g.type,boardGame:g};
  const view3d={unavailable: false};
  const deps={'@/features/perabel/games/table/desk':load('../features/perabel/games/table/desk.ts'),'@/features/perabel/shared/bottom-bar':{BottomBar:'bottom-bar'},'@/features/perabel/games/go/go-match-overview':{GoMatchOverview:'overview'},'@/features/perabel/games/board/board-view':{BoardView:'board-view'},'@/features/perabel/shared/use-view-3d':{useView3D:()=>view3d},'@/features/perabel/shared/use-touch-device':{useTouchDevice:()=>!!connection.touch},'@/features/perabel/games/gomoku/use-gomoku-clock':{useGomokuNow:()=>Date.now()},react:{useState:initial=>{const i=cursor++;if(!(i in states))states[i]=typeof initial==='function'?initial():initial;return [states[i],value=>states[i]=value];},useRef:initial=>{const i=cursor++;return states[i]??={current:initial};},useMemo:make=>make(),useSyncExternalStore:(watch,read,server)=>server(),useEffect(){}},'react/jsx-runtime':jsx,'lucide-react':new Proxy({},{get:()=>stub}),'@/features/perabel/shared/types':types,'@/features/perabel/shared/game-catalog':catalog,'@/features/perabel/shared/room-provider':{useGameClient:()=>connection},'@/features/perabel/room/room-chat':{RoomChat:stub},'@/features/perabel/shared/game-dialog':{GameDialog:'dialog'}};
  deps['@/features/perabel/shared/game-result-dialog']={GameResultDialog:'result-dialog'};
  deps['@/features/perabel/games/gomoku/gomoku-clock']=load('../features/perabel/games/gomoku/gomoku-clock.ts');
  deps['@/features/perabel/shared/match-room-shell']={MatchRoomShell:'match-room-shell'};
  const base='../features/perabel/games/';
  if(g.type==='chess')deps['@/features/perabel/games/chess/chess.css']={};
  // The show itself is covered by board-show.test.mjs; here nothing is called out.
  deps['@/features/perabel/games/board/board-show']={BoardCallShow:stub,BoardNotice:'notice',Layer:'layer'};
  const go='@/features/perabel/games/go/';
  deps[go+'go-ambience-setting']={GoAmbienceSetting:stub};deps[go+'go-count-show']={GoCountShow:stub,useEndSound(){}};deps[go+'go-table']={GoTable:'board-view'};
  deps[go+'sound/use-go-sound']={useGoSound:()=>({refuse:()=>connection.refused++,press(){}})};deps[go+'use-go-clock']={useGoClock(){}};
  deps[go+'go-events']=load('../features/perabel/games/go/go-events.ts');deps[go+'go-timing']=load('../features/perabel/games/go/go-timing.ts');
  const othello='@/features/perabel/games/othello/';
  deps['motion/react']={useReducedMotion:()=>false};deps['@/features/perabel/shared/match-players']={matchStatus:()=>'내 차례'};deps[othello+'othello.css']={};
  deps[othello+'othello-table']={OthelloTable:'board-view'};deps[othello+'sound/use-othello-sound']={useOthelloSound:()=>({})};
  deps[othello+'use-othello-shows']={othelloEnding:g=>g.phase==='finished'?'count':undefined,useOthelloShows:g=>connection.shows??{passed:null,waiting:false,overview:g,settled:true}};
  deps['@/features/perabel/shared/effects/clock']={clock:{now:()=>connection.now}};
  deps['@/features/perabel/games/board/use-board-call']={useBoardCall:()=>connection.called??{threat:null,call:null,step:0,skip(){}}};
  deps['@/features/perabel/games/go/use-go-count']={runOf:g=>String(g.startedAt),useGoCount:()=>connection.count??{tally:null,step:-1,showing:false,ending:null,skip(){},scene:{step:-1,winner:null}}};
  deps['@/features/perabel/games/board/board-match']=load(base+'board/board-match.tsx',deps);
  deps['@/features/perabel/games/board/use-board-match']=load(base+'board/use-board-match.ts',deps);
  deps['@/features/perabel/games/board/use-piece-moves']=load(base+'board/use-piece-moves.ts',deps);
  deps['@/features/perabel/games/chess/chess-piece']={ChessPiece:'chess-piece'};
  const janggi='@/features/perabel/games/janggi/';
  deps[janggi+'janggi-setup.css']={};deps[janggi+'sound/use-janggi-sound']={useJanggiSound:()=>({}),currentJanggiSound:()=>null};
  deps[janggi+'janggi-config']=load(base+'janggi/janggi-config.ts');deps[janggi+'use-janggi-low']={useJanggiLow:()=>false};
  deps[janggi+'janggi-settings']={useJanggiSettings:()=>({shows:'fancy',shake:true,fast:false,check:true}),useCalm:()=>!!connection.calm};
  deps['@/features/perabel/games/chess/chess-moves']=load(base+'chess/chess-moves.ts');deps[janggi+'janggi-moves']=load(base+'janggi/janggi-moves.ts',deps);deps['@/features/perabel/games/board/threats']=load(base+'board/threats.ts',deps);deps[janggi+'janggi-state']=load(base+'janggi/janggi-state.ts',deps);deps[janggi+'janggi-table']={JanggiTable:'board-view'};
  const chess='@/features/perabel/games/chess/';
  deps['motion/react']={useReducedMotion:()=>false};
  deps[chess+'chess-config']=load(base+'chess/chess-config.ts',deps);deps[chess+'chess-settings']={useChessSettings:()=>({motion:true,speed:'usual'})};
  deps[chess+'chess-table']={ChessTable:'board-view'};deps[chess+'use-chess-show']={useChessSound:()=>({}),useChessShow:()=>({call:null,waiting:false}),useChessClock(){}};
  const {JanggiSetup}=deps['@/features/perabel/games/janggi/janggi-setup']=load(base+'janggi/janggi-setup.tsx',deps);
  const games=load(base+g.type+'/'+g.type+'-game.tsx',deps);
  const Game=games[g.type[0].toUpperCase()+g.type.slice(1)+'Game'];
  function all(node,predicate) { if(!node||typeof node!=='object')return [];return [...(predicate(node)?[node]:[]),...[node.props?.children].flat(Infinity).flatMap(child=>all(child,predicate))]; }
  const render=()=>{cursor=0;const match=Game({room,game:g});tree=match.type(match.props); if(match.props.dialog?.type===JanggiSetup) tree=match.type({...match.props,dialog:JanggiSetup(match.props.dialog.props)});};render();
  const table=()=>all(tree,n=>n.type==='board-view')[0].props.scene;
  return {calls,room,g,connection,view3d,render,table,all:p=>all(tree,p),pick:to=>table().onPick(to)};
}
test('every new game validates at the room boundary and remains limited to two players',()=>{
  for(const type of ['chess','janggi','go','othello']) {
    const g=state(type);assert.equal(types.isBoardView(g),true);
    const input=types.validateRoomInput({name:'test',maxPlayers:16,gameType:type});assert.equal(input.gameType,type);
    const h=harness(g);assert.equal(types.isGameRoom(h.room),true);
    assert.equal(types.isGameRoom({...h.room,players:['a','b','c']}),false);
    assert.equal(types.isGameRoom({...h.room,gameType:'gomoku'}),false);
    assert.equal(types.isBoardView({...g,board:['bad']}),false);
    assert.equal(types.isBoardView({...g,legalMoves:[{to:-1}]}),false);
  }
});
test('othello sends only a legal destination with the current match and move number',async()=>{
  const h=harness();h.pick(0);assert.equal(h.calls.length,0);
  h.pick(19);await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{to:19}]]);
});
test('a player who was passed over is told of for a moment, and the last move may still be played when a match of othello is over',()=>{
  const h=harness();h.connection.shows={passed:{side:1,moves:1},waiting:false,overview:h.g,settled:true};h.render();
  assert.equal(h.all(n=>n.type==='match-room-shell')[0].props.overview.props.turnNote,'둘 곳이 없어 패스');
  assert.equal(h.table().state.canPlace,true,'the turn does not wait for the word');
  const end=harness(Object.assign(state(),{phase:'finished',turnId:'',winnerId:'a',score:[40,24],legalMoves:[]})),shown=()=>end.all(n=>n.type==='result-dialog')[0].props.finished;
  assert.equal(end.table().state.winner,0);assert.equal(shown(),true);
  end.connection.shows={passed:null,waiting:true,overview:end.g,settled:false};end.render();
  assert.equal(end.table().state.winner,null);assert.equal(shown(),false);
});
test('spectators, the opponent turn and reconnect pauses block placement',()=>{
  for(const mode of ['spectator','opponent','paused','pending']) {
    const h=harness(state(),mode==='spectator'?'watcher':'a');
    if(mode==='opponent')h.g.turnId='b';if(mode==='paused')h.room.disconnected={b:123};if(mode==='pending')h.connection.pending=true;h.render();
    assert.equal(h.table().state.canPlace,false);h.pick(19);assert.equal(h.calls.length,0);
  }
});
test('chess asks for promotion and sends the selected underpromotion',async()=>{
  const g=state('chess');g.board[8]='P';g.legalMoves=['q','r','b','n'].map(promotion=>({from:8,to:0,promotion}));
  const h=harness(g);h.pick(8);h.render();h.pick(0);h.render();assert.equal(h.calls.length,0);
  const dialog=h.all(n=>n.type==='dialog')[0];assert.equal(dialog.props.title,'승격할 기물 선택');
  const buttons=h.all(n=>n.type==='button'&&n.props['aria-label']==='나이트로 승격');buttons[0].props.onClick();await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{from:8,to:0,promotion:'n'}]]);
});
test('go scoring lets either participant mark dead stones and agree without a turn restriction',async()=>{
  const g=state('go');g.phase='scoring';g.board[0]='b';g.turnId='b';g.legalMoves=[];
  const h=harness(g);h.pick(0);await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls[0])),['game',0,{action:'dead',to:0}]);
  h.all(n=>n.type==='button'&&[n.props.children].flat().includes('계가 동의'))[0].props.onClick();await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls[1])),['game',0,{action:'approve'}]);
});

test('janggi flips the second seat and sends original board indices', async () => {
  const g = state('janggi');
  g.turnId = 'b';
  g.board[0] = 'r';
  g.legalMoves = [{ from: 0, to: 9 }];
  const h = harness(g, 'b');
  assert.equal(h.table().describe(0), 'A10 한 차');
  h.pick(0);
  h.render();
  h.pick(9);
  await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)), [['game', 0, { from: 0, to: 9 }]]);
});

test('chess discards the promotion prompt when the server advances the move', () => {
  const g = state('chess');
  g.board[8] = 'P';
  g.legalMoves = [{ from: 8, to: 0, promotion: 'q' }];
  const h = harness(g);
  h.pick(8);
  h.render();
  h.pick(0);
  h.render();
  assert.equal(h.all(n => n.type === 'dialog').length, 1);
  g.moves.push(g.legalMoves[0]);
  h.render();
  assert.equal(h.all(n => n.type === 'dialog').length, 0);
  assert.equal(h.calls.length, 0);
});

test('go hides legal location hints but sends valid placement and pass', async () => {
  const g = state('go');
  g.legalMoves = [{to:19},{pass:true}];
  const h = harness(g);
  assert.deepEqual([...h.table().state.hints],[]);
  h.pick(19);
  await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{to:19}]]);
  assert.equal(types.isBoardView({...g,turnSeconds:60,endsAt:1000,canUndo:true}),true);
});

test('formation selection counts down and stops while a player is disconnected', () => {
  const g=state('janggi');Object.assign(g,{phase:'setup',setupReady:[],legalMoves:[],serverNow:Date.now(),endsAt:Date.now()+42_500});
  assert.equal(types.isBoardView(g),true);
  const seconds = () => {
    const node=harness(g).all(n=>n.type?.name==='SetupCountdown')[0];
    return node.type(node.props).props.children.props.children[0];
  };
  assert.ok([42,43].includes(seconds()));
  g.pausedAt=g.endsAt-30_000;
  assert.equal(seconds(),30);
});
test('a rejected or unanswered draw offer stays locked for its player until another turn', () => {
  for (const type of ['chess','go']) {
    const g=state(type);g.drawLocked=['a'];
    assert.equal(types.isBoardView(g),true);
    assert.equal(types.isBoardView({...g,drawLocked:['stranger']}),false);
    assert.equal(types.isBoardView({...g,drawRequest:{playerId:'a',moveNumber:0,requestId:'r'}}),true);
    const button = viewer => harness(g,viewer).all(n=>n.type==='match-room-shell')[0].props.actions.find(action=>action.kind==='draw');
    assert.equal(button('a').disabled,true);
    assert.equal(button('b').disabled,false);
  }
});
test('only Go offers to stop and count, and only once a stone was played', () => {
  const offers = (g,viewer='a') => harness(g,viewer).all(n=>n.type==='match-room-shell')[0].props.actions;
  assert.equal(offers(state('chess')).some(action=>action.kind==='score'),false);
  const g=state('go');
  assert.equal(offers(g).find(action=>action.kind==='score').disabled,true);
  assert.equal(offers(g,'watcher').length,0);
  const asked={playerId:'a',moveNumber:0,requestId:'r',kind:'score'};
  assert.equal(types.isBoardView({...g,drawRequest:asked}),true);
  assert.equal(types.isBoardView({...g,drawRequest:{...asked,kind:'other'}}),false);
  assert.equal(types.isBoardView({...state('chess'),drawRequest:asked}),false);
  g.drawRequest=asked;
  const waiting=offers(g);
  assert.equal(waiting.find(action=>action.kind==='score').asked,true);
  assert.equal(waiting.find(action=>action.kind==='draw').asked,false);
  assert.equal(harness(g,'b').all(n=>n.type==='dialog')[0].props.title,'계가 요청');
});
test('janggi setup disables moves and submits the selected formation', async () => {
  const g=state('janggi');g.phase='setup';g.setupReady=[];g.legalMoves=[];
  const h=harness(g);
  assert.equal(types.isBoardView(g),true);
  assert.equal(h.table().state.canPlace,false);
  const button = label => h.all(n=>n.type==='button'&&[n.props.children].flat().includes(label))[0];
  assert.equal(h.all(n=>n.type==='dialog')[0].props.title,'마·상 포진 선택');
  const choices = () => h.all(n => n.props?.className === 'formation-choice');
  const pictures = view => view.all(n => n.type?.name === 'FormationPairs');
  const glyphs = picture => picture.type(picture.props).props.children.flatMap(pair => pair.props.children.map(piece => piece.props.sign)).join('');
  const board = view => { const node = view.all(n => n.type?.name === 'FormationBoard')[0], faces = [node.type(node.props).props.children].flat(Infinity).filter(n => n.props?.sign && n.props.row); return faces.sort((a, b) => a.props.x - b.props.x).map(n => n.props.sign).join(''); };
  assert.deepEqual(choices().map(n => n.props['aria-pressed']), [true,false,false,false]);
  assert.deepEqual(pictures(h).map(glyphs), ['馬象象馬','象馬馬象','馬象馬象','象馬象馬']);
  // The strip above them shows the whole back rank with the chosen order.
  assert.equal(board(h), '車馬象士士象馬車');
  assert.equal(h.all(n => n.type === 'p').length, 0);
  assert.equal(h.all(n => n.type === 'dialog')[0].props.dismissible, false);
  choices()[1].props.onClick(); h.render();
  assert.deepEqual(choices().map(n => n.props['aria-pressed']), [false,true,false,false]);
  assert.equal(board(h), '車象馬士士馬象車');
  assert.equal(h.calls.length,0);
  button('포진 확정').props.onClick(); await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{action:'setup',formation:0}]]);
  g.setupReady=['a'];h.render();
  assert.equal(h.all(n=>n.type==='dialog')[0].props.title,'상대방의 포진 선택을 기다리는 중');
  assert.equal(harness(g,'watcher').all(n=>n.type==='dialog')[0].props.dismissible,false);
  const han=harness(g,'b');
  assert.ok(pictures(han).every(n=>n.props.han));
  han.room.disconnected={a:1};han.render();
  assert.ok(han.all(n=>n.props?.className==='primary-button formation-confirm')[0].props.disabled);
});
test('draw agreement blocks board moves and can be accepted by its recipient',async()=>{
  const g=state('chess');g.drawRequest={playerId:'b',moveNumber:0,requestId:'request'};
  const h=harness(g);
  assert.equal(h.table().state.canPlace,false);
  const button=h.all(n=>n.type==='button'&&n.props.children==='수락')[0];
  button.props.onClick();await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{action:'drawAccept',requestId:'request'}]]);
});

test('touch Go previews, repositions and confirms a single legal point, invalidating stale selections', async () => {
  const g = state('go');
  g.legalMoves = [{ to: 19 }, { to: 20 }];
  const h = harness(g);
  h.connection.touch = true;
  h.render();
  const confirm = () => h.all(n => n.type === 'match-room-shell')[0].props.actions.find(action => action.kind === 'place');
  h.pick(19); h.render();
  assert.equal(h.table().state.selected, 19);
  h.pick(20); h.render();
  assert.equal(h.calls.length, 0);
  assert.equal(h.table().state.selected, 20);
  assert.equal(confirm().disabled, false);
  confirm().onPress(); await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)), [['game', 0, { to: 20 }]]);
  h.pick(19); g.moves.push({to: 20}); h.render();
  assert.equal(confirm().disabled, true);
});

test('chess marks the last destination and the attacked king, and keeps capture hints', () => {
  const g = state('chess');
  g.board[60] = 'K'; g.board[52] = 'r'; g.check = true;
  g.moves = [{from: 4, to: 52}]; g.legalMoves = [{from: 60, to: 52}];
  const h = harness(g);
  assert.equal(h.table().state.last, 52);
  assert.deepEqual(JSON.parse(JSON.stringify(h.table().state.check)), {king: 60, attackers: [52]});
  h.pick(60); h.render();
  assert.deepEqual([...h.table().state.ways[60]], [52]);
  assert.match(h.table().describe(52), /잡을 수 있는 기물$/);
  h.pick(60); h.render();
  assert.equal(h.table().state.selected, null);
});

test('the table follows the rules of the server', async () => {
  const g=state('go');g.legalMoves=[{to:19}];
  const h=harness(g);
  assert.equal(h.all(n=>n.type==='board-view')[0].props.view3d,h.all(n=>n.type==='match-room-shell')[0].props.view3d);
  h.pick(0);assert.equal(h.calls.length,0);
  h.pick(19);await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{to:19}]]);
  h.g.turnId='b';h.render();h.pick(19);assert.equal(h.calls.length,1);
});
test('every board game shows the server state on the table', () => {
  for(const type of ['chess','janggi','othello','go']) {
    const h=harness(state(type)),{game,width,height,state:shown}=h.table();
    // Chess and Janggi have tables of their own, which know their size.
    if(type!=='chess'&&type!=='janggi')assert.deepEqual([game,width,height],[type,h.g.width,h.g.height]);
    assert.equal(shown.board,h.g.board);assert.equal(shown.canPlace,true);assert.equal(shown.own,0);
  }
});
test('picking a piece on the table shows only its legal moves, and the second player sees the board turned', async () => {
  const g=state('chess');g.board[52]='P';g.board[51]='P';
  g.legalMoves=[{from:52,to:44},{from:52,to:36},{from:51,to:43}];
  const h=harness(g),{table}=h;
  assert.equal(table().state.selected,null);assert.equal(table().flipped,false);
  table().onPick(52);h.render();
  assert.equal(table().state.selected,52);assert.deepEqual([...table().state.ways[52]],[44,36]);
  table().onPick(44);await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{from:52,to:44}]]);
  assert.equal(harness(state('chess'),'b').table().flipped,true);
});

test('the notebook on the table shows the last move the way the player sees the board', () => {
  const now=Date.now(),g=state('chess');Object.assign(g,{serverNow:now,turnSeconds:60,endsAt:now+44500,moves:[{from:52,to:36}],turnId:'b'});g.board[36]='P';
  const put=flipped=>{
    let written;
    const {GoMatchOverview}=load('../features/perabel/games/go/go-match-overview.tsx',{
      react:{useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useEffect:run=>run()},'react/jsx-runtime':jsx,'lucide-react':{Target:'icon'},
      '@/features/perabel/games/chess/chess-config':load('../features/perabel/games/chess/chess-config.ts'),'@/features/perabel/games/gomoku/gomoku-desk':{timeTone:()=>'usual'},
      '@/features/perabel/shared/types':types,'@/features/perabel/games/gomoku/use-gomoku-clock':{useGomokuNow:()=>now},
      '@/features/perabel/games/gomoku/gomoku-clock':load('../features/perabel/games/gomoku/gomoku-clock.ts'),'@/features/perabel/games/gomoku/gomoku-format':load('../features/perabel/games/gomoku/gomoku-format.ts'),
      '@/features/perabel/shared/match-players':{MatchPlayers:'players',matchTurn:()=>({id:'b',text:'상대 차례'}),playerTally:()=>''},'@/features/perabel/room/room-profile':{useRoomProfile:()=>({profile:{name:'me',photo:''}})},
    });
    const clock=GoMatchOverview({game:g,room:{name:'room',players:['a','b'],memberProfiles:{}},viewerId:'a',connected:true,labels:['백','흑'],flipped,desk:{put:next=>{written=next;}}});
    clock.type(clock.props);return JSON.parse(JSON.stringify(written));
  };
  const seen=put(false),turned=put(true);
  assert.deepEqual([seen.note.board.from,seen.note.board.at,seen.note.board.tone],[[4,6],[4,4],'w']);
  assert.deepEqual([turned.note.board.from,turned.note.board.at],[[3,1],[3,3]]);
  assert.deepEqual(seen.players.map(p=>[p.value,p.active]),[['',false],['',true]]);
  assert.deepEqual([seen.turn.text,seen.turn.time,seen.turn.left,seen.turn.mine,seen.turn.urgent],['상대 차례','0:45',.75,false,false]);
  assert.equal(seen.counter.text,'1');
});

test('the pass button of Go stays usable on the turn of the opponent, but only passes on the own turn', async () => {
  const g=state('go');g.legalMoves=[{to:19},{pass:true}];g.turnId='b';
  const h=harness(g),pass=()=>h.all(n=>n.type==='match-room-shell')[0].props.actions.find(action=>action.kind==='pass');
  assert.equal(pass().disabled,false);
  pass().onPress();h.render();
  assert.equal(h.calls.length,0);assert.equal(h.all(n=>n.type==='notice').length,1);
  g.turnId='a';h.render();pass().onPress();await new Promise(setImmediate);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),[['game',0,{pass:true}]]);
  g.phase='finished';h.render();assert.equal(pass().disabled,true);
});
test('Reversi has no draw to ask for', () => {
  const kinds=type=>harness(state(type)).all(n=>n.type==='match-room-shell')[0].props.actions.map(action=>action.kind);
  assert.ok(!kinds('othello').includes('draw'));
  for(const type of ['chess','janggi','go']) assert.ok(kinds(type).includes('draw'));
});
test('the result waits until a mate was explained or the points were counted', () => {
  const over={phase:'finished',turnId:'',winnerId:'a',result:'외통 · 승리',legalMoves:[]},finished=h=>h.all(n=>n.type==='result-dialog')[0].props.finished;
  // A match that was over when it was opened shows its result at once.
  assert.equal(finished(harness(Object.assign(state('janggi'),over))),true);
  // An end that was seen is told first, and can be skipped.
  const seen=harness(state('janggi'));Object.assign(seen.g,over);seen.render();
  assert.equal(finished(seen),false);
  seen.all(n=>n.type==='button'&&[n.props.children].flat().includes('결과 보기'))[0].props.onClick();seen.render();
  assert.equal(finished(seen),true);
  const counted=harness(Object.assign(state('go'),{phase:'finished',turnId:'',winnerId:'a',legalMoves:[]})),result=()=>counted.all(n=>n.type==='result-dialog')[0].props;
  counted.connection.count={showing:true,ending:'count',scene:{}};counted.render();assert.equal(result().finished,false);
  counted.connection.count={showing:false,ending:'count',scene:{}};counted.render();assert.equal(result().finished,true);assert.equal(result().ending,'count');
});
test('a point of ko is refused on this device, and trying again at once stays quiet',()=>{
  const g=state('go');
  // Black would take back at 20 what White has just taken there.
  for(const [i,code] of [[1,'w'],[19,'w'],[39,'w'],[2,'b'],[22,'b'],[40,'b'],[21,'w']])g.board[i]=code;
  g.legalMoves=g.board.flatMap((code,to)=>code||to===20?[]:[{to}]);
  const h=harness(g),notices=()=>h.all(n=>n.type==='notice').length;h.connection.now=1000;
  assert.deepEqual([...h.table().state.ko],[20]);assert.equal(notices(),0);
  h.pick(20);h.render();assert.equal(h.calls.length,0);assert.equal(h.connection.refused,1);assert.equal(notices(),1);assert.equal(h.table().state.refused.at,20);
  h.connection.now=1300;h.pick(20);assert.equal(h.connection.refused,1);
  h.connection.now=1700;h.pick(20);assert.equal(h.connection.refused,2);
});
