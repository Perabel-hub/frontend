import { loadRoomClient } from './helpers/room-client.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
const { createGameClient } = loadRoomClient({}, { 'socket.io-client': {} });
const tick = () => new Promise(resolve => setImmediate(resolve));
test('lobby receives deltas and only retries on explicit slot redirects', async () => {
  const events = new Map();
  const room = {id:'room',roomCode:'ABCDEF',name:'one',hostId:'me',players:['me'],maxPlayer:2,status:'watting'};
  let joins = 0, opens = 0;
  const socket = {
    io:{opts:{}}, connected:false, id:'me', active:true,
    on:(name,callback)=>events.set(name,callback),
    connect(){ opens++; this.connected=true; events.get('connect')(); },
    disconnect(){ this.connected=false; events.get('disconnect')(); },
    timeout(){return this;},
    async emitWithAck(event,payload){
      if(event==='room:recover') return {success:true,room:null};
      if(event==='room:list') return [];
      if(event==='room:join'){
        assert.equal(payload.password,'private');
        if(++joins===1) return {success:false,owner:'a'};
        return {success:true,room};
      }
    }
  };
  const client=createGameClient(socket);
  client.start(); await tick();
  events.get('room:delta')({upsert:[room],remove:[]});
  assert.equal(client.getSnapshot().rooms.length,1);
  events.get('room:delta')({upsert:[],remove:['ABCDEF']});
  assert.equal(client.getSnapshot().rooms.length,0);
  await client.join('ABCDEF','private');
  assert.equal(socket.io.opts.query.owner,'a');
  assert.equal(joins,2);
  assert.equal(client.getSnapshot().pending,false);
  events.get('release:lobby')();
  assert.equal(opens,2);
  assert.equal(client.getSnapshot().room.roomCode,'ABCDEF');
  events.get('room:update')(room,1);
  events.get('room:patch')({id:'room',number:2,changed:{name:'two'},remove:[]});
  assert.equal(client.getSnapshot().room.name,'two');
  events.get('room:patch')({id:'room',number:4,changed:{name:'invalid'},remove:[]});
  await tick();
  assert.equal(client.getSnapshot().room.name,'two');
  client.stop();
});
