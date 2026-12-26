import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {banks,deal,deadline,kinds,maxPoints,roundsFor,score,times,topics,unpack} from '../js/engine.js';
import {enter,state} from '../js/online.js';
import {movieVote} from '../js/movies.js';

const files=['eventos.json','locations.json','respostas.json','biologia.json','filmes.csv','cinema-pt.json','musicas.json'];
globalThis.window={GIRO_LOCAL:Object.fromEntries(files.map(name=>{
  const path='bancos/'+name;
  return [path,readFileSync(new URL('../'+path,import.meta.url),'utf8')];
}))};
const db=await banks();

function right(c){
  switch(c.kind){
    case 'ano':return String(c.year);
    case 'lugar':return c.lat.toFixed(5)+','+c.lng.toFixed(5);
    case 'ordem':return '01234';
    case 'filme':return movieVote(c,c.original);
    default:return String(c.correct);
  }
}

test('dois desafios distintos por tema, 12 cronômetros e 900 pontos',()=>{
  assert.deepEqual(kinds,['ano','ano','lugar','lugar','ordem','ordem','bio','bio','filme','filme','musica','musica']);
  assert.deepEqual(times,[40,40,90,90,60,60,30,30,45,45,30,30]);
  const {cards,used}=deal(db);
  const pack=JSON.stringify(cards);
  assert.ok(pack.length<=32000);
  assert.deepEqual(unpack({pack}).map(c=>c.kind),kinds);
  const again=deal(db,used).cards;
  for(const k of topics){
    const ids=[...cards,...again].filter(c=>c.kind===k).map(c=>c.id);
    assert.equal(new Set(ids).size,4);
  }
  const points=cards.map((c,n)=>{
    assert.equal(deadline(state('play',n,1000)),4000+times[n]*1000);
    return score(c,['a'],{a:right(c)})[0].points;
  });
  assert.deepEqual(points,[100,100,100,100,100,100,50,50,50,50,50,50]);
  assert.equal(points.reduce((a,b)=>a+b),maxPoints());
  assert.equal(maxPoints(),900);
  for(const n of [4,5]){
    const invalid=structuredClone(cards);
    invalid[n].start='11111';
    assert.throws(()=>unpack({pack:JSON.stringify(invalid)}),/Partida inválida/);
  }
});

// Simula a leitura e a gravação do Realtime Database sem conectar ao projeto.
function memory(version){
  const data={};
  const read=path=>path.split('/').reduce((obj,k)=>obj?.[k],data);
  function write(path,value){
    const parts=path.split('/'),key=parts.pop();
    const node=parts.reduce((obj,k)=>obj[k]??={},data);
    if(value===null)delete node[key];
    else node[key]=structuredClone(value);
  }
  const D={
    ref:(_,p)=>p,serverTimestamp:()=>1000,
    get:async path=>({val:()=>structuredClone(read(path))}),
    set:async(path,value)=>{
      if(path.endsWith('/table')&&value.version>version)throw Error('PERMISSION_DENIED');
      write(path,value);
    },
    update:async(path,values)=>{for(const [k,v] of Object.entries(values))write(path+'/'+k,v)}
  };
  return {D,read};
}

for(const v of [2,1])test('sala de '+roundsFor(v).length+' desafios, salvamento de ordem, retomada e revanche',async()=>{
  const {D,read}=memory(v);
  const host=await enter({D,uid:'1'},'Ana','');
  const guest=await enter({D,uid:'2'},'Bia',host.code);
  const table=()=>structuredClone(read('giro/'+host.code+'/table'));
  assert.equal(table().version,v);
  const deck={id:'a'.repeat(24),pack:JSON.stringify(deal(db,{},false,v).cards)};
  await host.start(deck);
  const cards=unpack(table().deck,v);
  assert.equal(cards.length,v===2?12:9);
  const saved=[];
  let total=0;
  for(const [n,c] of cards.entries()){
    if(n)await host.change('play',n);
    const t=table();
    assert.equal(t.state.ttl,3000+1000*(v===2?times:[40,90,60,30,30,45,45,30,30])[n]);
    if(c.kind==='ordem'){
      const draft=saved.length?'10324':'43210';
      await guest.order(t,draft);saved.push([n,draft]);
    }
    await host.submit(t,right(c));
    assert.equal(table().players.a.ok,deck.id+'-'+n);
    await host.change('reveal',n);
    const answers=await guest.answers(deck.id,n);
    total+=score(c,['a','b'],answers)[0].points;
  }
  const resumed=await enter({D,uid:'2'},'Bia',host.code,true);
  for(const [n,value] of saved)assert.equal((await resumed.answers(deck.id,n)).b,value);
  assert.equal(total,v===2?900:600);
  await host.change('end',cards.length-1);
  await host.reset();
  assert.equal(table().state.phase,'lobby');
  assert.equal(table().deck,undefined);
  assert.equal(read('giro/'+host.code+'/slips'),undefined);
});
