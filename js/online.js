import {firebaseConfig} from './firebase-config.js';
import {seats,phaseKey,version,secondsFor,lead} from './engine.js';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>alphabet[v%alphabet.length]).join('');
export const validCode=c=>/^[A-HJ-NP-Z2-9]{6}$/.test(c);
export const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
export function state(phase,n,since,v=version){
  return {phase,n,since,ttl:phase==='play'?secondsFor(n,v)*1000+lead:0};
}
let ready;
async function service(){
  const base='https://www.gstatic.com/firebasejs/12.7.0/firebase-';
  const [F,A,D]=await Promise.all(['app','auth','database'].map(x=>import(base+x+'.js')));
  const app=F.getApps().find(x=>x.name==='giro')||F.initializeApp(firebaseConfig,'giro');
  const auth=A.getAuth(app);
  await auth.authStateReady();
  const user=auth.currentUser||(await A.signInAnonymously(auth)).user;
  return {db:D.getDatabase(app),D,uid:user.uid};
}
export async function connect(name,code,restore=false){
  if(!navigator.onLine)throw Error('Você está sem conexão. Tente novamente quando estiver online.');
  ready??=service().catch(e=>{ready=null;throw e});
  const env=await ready;
  return enter(env,name,code,restore);
}
export async function enter({D,db,uid},name,code,restore=false){
  const creating=!code;
  if(!creating&&!validCode(code))throw Error('O código deve ter seis letras ou números de 2 a 9.');
  const route=(p='')=>D.ref(db,'giro/'+code+(p?'/'+p:''));
  const read=async p=>(await D.get(route(p))).val();
  let me,roomVersion=version;
  const next=(p,n)=>state(p,n,D.serverTimestamp(),roomVersion);
  if(creating){
    me='a';
    for(let i=0;i<5;i++){
      code=makeCode();
      if(await read('table'))continue;
      const create=()=>D.set(route('table'),{version:roomVersion,players:{a:{uid,name}},state:next('lobby',0)});
      try{await create()}
      catch(e){
        // Antes da publicação das novas regras, o banco só aceita salas da versão 1.
        if(!/permission.denied/i.test(e.code+' '+e.message))throw e;
        if(await read('table'))continue;
        roomVersion=1;
        await create();
      }
      break;
    }
    if((await read('table'))?.players?.a?.uid!==uid)throw Error('Não foi possível reservar um código. Tente novamente.');
  }else{
    for(let i=0;i<6;i++){
      const t=await read('table');
      if(!t)throw Error('Sala não encontrada. Confira o código.');
      if(t.version!==version&&t.version!==1)throw Error('Atualize a página para entrar nesta sala.');
      roomVersion=t.version;
      me=seats.find(s=>t.players[s]?.uid===uid);
      if(me)break;
      if(restore)throw Error('Sua vaga não está mais disponível.');
      if(t.state.phase!=='lobby')throw Error('A partida já começou. Aguarde a revanche.');
      if(Object.values(t.players).some(p=>p.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw Error('Esse nome já está em uso. Escolha outro.');
      const free=seats.find(s=>!t.players[s]);
      if(!free)throw Error('Sala cheia. O limite é de seis jogadores.');
      try{await D.set(route('table/players/'+free),{uid,name});me=free;break}
      catch(e){if(!(await read('table'))?.players?.[free])throw e}
    }
    if(!me)throw Error('Não consegui reservar uma vaga. Tente de novo.');
  }
  return {
    code,me,uid,
    watch(change,network,clock,error){
      const unsub=[
        D.onValue(D.ref(db,'.info/serverTimeOffset'),s=>clock(Number(s.val())||0)),
        D.onValue(D.ref(db,'.info/connected'),s=>network(!!s.val())),
        D.onValue(route('table'),s=>change(s.val()),error)
      ];
      return ()=>unsub.forEach(f=>f());
    },
    drop(s){return D.remove(route('table/players/'+s))},
    close(){return D.remove(route())},
    start(deck){return D.update(route('table'),{deck,state:next('play',0)})},
    order(t,v){return D.set(route('slips/'+t.deck.id+'/'+t.state.n+'/'+me),v)},
    submit(t,v){
      return D.update(route(),{
        ['slips/'+t.deck.id+'/'+t.state.n+'/'+me]:v,
        ['table/players/'+me+'/ok']:phaseKey(t)
      });
    },
    answers(id,n){return read('slips/'+id+'/'+n)},
    change(phase,n){return D.set(route('table/state'),next(phase,n))},
    reset(){return D.update(route(),{'table/state':next('lobby',0),'table/deck':null,slips:null})}
  };
}
