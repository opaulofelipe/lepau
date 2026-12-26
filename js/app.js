import {seats,kinds,topics,labels,roundsFor,maxPoints,lead,phaseKey,deadline,yearName,coords,kmText,valid,score,banks,movieBank,typedMovie,deal,unpack,roster} from './engine.js';
import {movieVote,bindMovieInput} from './movies.js';
import {connect,state,validCode,newId} from './online.js';
import {atlas,globe} from './globe.js';
import {icon,wheel,colors} from './art.js';

const $=s=>document.querySelector(s);
const app=$('#app'),dialog=$('#modal');
const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const load=(k,alt=null)=>{try{return JSON.parse(localStorage.getItem('giro.1.'+k))??alt}catch{return alt}};
function save(k,v){try{if(v===null)localStorage.removeItem('giro.1.'+k);else localStorage.setItem('giro.1.'+k,JSON.stringify(v))}catch{}}
const badge=(k,size=20)=>'<span class="badge" style="--tone:'+colors[topics.indexOf(k)]+'">'+icon(k,size)+'</span>';
const color=s=>colors[seats.indexOf(s)];
const chip=s=>'<i class="dot" style="--tone:'+color(s)+'"></i>';
const button=(a,label,cls='primary',tail='arrow',attr='')=>'<button type="button" data-do="'+a+'" class="btn '+cls+'" '+attr+'>'+label+(tail?icon(tail):'')+'</button>';
const invited=(new URL(location.href).searchParams.get('sala')||'').toUpperCase();
let audio,muted=load('muted',false),dbPromise=null,toastTimer=0,session=null,world=null,locked=false,renderKey='',cancelDrag=null;
function notice(s){
  clearTimeout(toastTimer);const t=$('#toast');t.textContent=s;t.hidden=!s;
  if(s)toastTimer=setTimeout(()=>{t.hidden=true},4600);
}
function showError(e){
  const errors={'auth/operation-not-allowed':'Ative o login anônimo no Firebase.','auth/network-request-failed':'Não foi possível acessar o Firebase. Confira a conexão.','auth/unauthorized-domain':'Domínio não autorizado no Firebase.','auth/too-many-requests':'Muitas tentativas. Aguarde um instante antes de tentar de novo.'};
  const msg=errors[e.code]||(/permission.denied/i.test(e.message+' '+e.code)?'Ação recusada. Confira a sala e as regras do Realtime Database.':/failed to fetch|module script|importing a module/i.test(e.message)?'Não consegui carregar o jogo online. Confira a internet e tente de novo.':e.message||'Algo deu errado. Tente novamente.');
  notice(msg);
}
function tone(notes=[440],level=.045){
  if(muted||!audio||audio.state!=='running')return;
  notes.forEach((f,i)=>{
    const t=audio.currentTime+i*.105,o=audio.createOscillator(),gain=audio.createGain();
    o.frequency.value=f;o.type='sine';gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.01);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.23);
    o.connect(gain).connect(audio.destination);o.start(t);o.stop(t+.26);
  });
}
function unlock(){
  try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function soundButton(){
  const b=$('#sound');b.innerHTML=icon(muted?'mute':'sound');
  b.title=muted?'Ativar som':'Desativar som';b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',String(!muted));
}
document.addEventListener('pointerdown',()=>{if(!muted)unlock()},{passive:true});
$('#sound').onclick=()=>{muted=!muted;save('muted',muted);soundButton();if(!muted){unlock();tone([480,720])}};
soundButton();
function modal(title,body){
  $('#modal-body').innerHTML='<div class="modal-top"><h2 id="dialog-title">'+esc(title)+'</h2><button type="button" class="tool" data-do="dismiss" aria-label="Fechar">'+icon('close')+'</button></div>'+body;
  if(!dialog.open)dialog.showModal();
}
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
$('#help').innerHTML=icon('help')+'<span>Como jogar</span>';
$('#help').onclick=()=>{
  const v=session?.t?.version;
  const format=v===1?'Esta sala usa a versão anterior.':'São dois desafios por tema.';
  const how=[
    'Digite o ano e escolha a era. O mais próximo ganha 100. Empatados em primeiro recebem 50 cada. No treino, cada ano de diferença tira 1 ponto.',
    'Gire o globo, amplie e toque no local. Até 300 km valem 100. A pontuação cai até zerar a 3.000 km. Se dois ou mais responderem e todos zerarem, o mais próximo ganha 30.',
    'Arraste pelos pontinhos ou use as setas. Cada item na posição certa vale 20. Se o tempo acabar, vale a última ordem enviada automaticamente.',
    'Duas perguntas sobre seres vivos. Cada acerto vale 50.',
    'Digite o título de cada filme ou escolha uma sugestão e confirme. Vale o nome em inglês ou a tradução disponível. O ano e a direção aparecem com o tempo. Cada acerto vale 50.',
    'Leia dois trechos de refrões e escolha o intérprete de cada gravação. Cada acerto vale 50.'
  ];
  modal('Como jogar','<p>De 2 a 6 pessoas jogam ao mesmo tempo. '+format+' A partida tem '+roundsFor(v).length+' desafios e vale até '+maxPoints(v)+' pontos. Você também pode treinar sozinho.</p><div class="rules">'+topics.map((k,i)=>'<div>'+badge(k)+'<div><strong>'+labels[k]+'</strong><p>'+how[i]+'</p></div></div>').join('')+'</div><p>Toque em <b>Confirmar</b> para enviar. Fora das rodadas de ordenação, respostas sem confirmação valem zero. Em caso de empate no total, a vitória é compartilhada.</p>'+button('dismiss','Entendi','primary','check'));
};
$('#leave').innerHTML=icon('leave');
$('#leave').onclick=()=>{
  const s=session;if(!s)return;
  const host=s.me==='a'&&!s.solo;
  const lobby=s.t?.state.phase==='lobby';
  modal(s.solo?'Sair do treino?':host?'Encerrar a sala?':'Sair da sala?',
    '<p>'+(s.solo?'O treino atual será encerrado.':host?'A partida será encerrada para todos os jogadores.':lobby?'Sua vaga ficará disponível para outra pessoa.':'Você pode voltar pelo código '+s.net.code+' neste navegador enquanto a sala existir. O cronômetro continua.')+'</p>'+
    button('exit',host?'Encerrar para todos':'Sair','coral','leave')+button('dismiss','Continuar jogando','plain',''));
};
function page(content,cls='',scroll=true){
  world?.dispose();world=null;
  if(cancelDrag){cancelDrag();cancelDrag=null}
  if(dialog.open)dialog.close();
  app.className=cls;app.innerHTML=content;
  if(scroll){window.scrollTo({top:0,behavior:'instant'});app.focus({preventScroll:true})}
}
function network(){
  const s=session,t=$('#network');
  t.hidden=!s||s.solo;
  if(t.hidden)return;
  t.className=s.online?'':'offline';
  t.textContent=s.online?s.net.code:'Reconectando…';
}
function dataBanks(){
  if(!dbPromise)dbPromise=banks().catch(e=>{dbPromise=null;throw e});
  return dbPromise;
}
function home(code=''){
  $('#leave').hidden=true;network();
  const last=load('room');
  const resume=last&&validCode(last.code)&&(!code||code===last.code);
  page('<section class="splash">'+
    '<div class="hero">'+wheel()+'<div class="intro-meta">6 temas <i></i> '+kinds.length+' desafios <i></i> Até 6 jogadores</div></div>'+
    '<div class="entrance"><div class="paper door"><h1>'+(code?'Entre na sala':'Bora jogar?')+'</h1>'+
    (resume?button('resume','Voltar à sala '+last.code,'lime','refresh'):'')+
    '<label for="name">Seu nome</label><div class="field">'+icon('user')+'<input id="name" maxlength="20" autocomplete="nickname" placeholder="Como te chamam?" value="'+esc(load('name',''))+'"></div>'+
    (code?'':button('create','Criar sala','primary','plus'))+
    '<div class="'+(code?'join-label':'or')+'">'+(code?'Código da sala':'ou entre com um código')+'</div>'+
    '<div class="join"><input id="code" aria-label="Código da sala" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" placeholder="ABC234" value="'+esc(code)+'">'+button('join','Entrar','ink','arrow')+'</div>'+
    (code?button('home','Voltar ao início','plain',''):'')+'</div>'+
    (code?'':'<div class="training"><button type="button" data-do="train">'+icon('play',14)+' Treinar sozinho</button></div>')+'</div></section>','welcome');
  $('#code').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6)};
  $('#name').onkeydown=e=>{if(e.key==='Enter')$('#code').value?$('#code').focus():$('[data-do="create"]')?.click()};
  $('#code').onkeydown=e=>{if(e.key==='Enter')$('[data-do="join"]').click()};
}
function endSession(msg){
  if(session){session.off?.();clearInterval(session.clock)}
  session=null;renderKey='';save('room',null);
  if(location.search)try{history.replaceState(null,'',location.pathname)}catch{}
  home();if(msg)notice(msg);
}
async function enterRoom(action){
  let name=$('#name').value.trim().replace(/\s+/g,' '),code=$('#code').value.trim().toUpperCase();
  const restore=action==='resume',solo=action==='train';
  if(restore){const prev=load('room');code=prev.code;name=prev.name}
  if(!solo&&!name){$('#name').focus();throw Error('Digite seu nome primeiro.')}
  if(action==='join'&&!validCode(code)){$('#code').focus();throw Error('Confira os seis caracteres do código.')}
  if(name)save('name',name);
  if(!name)name='Você';
  let net=null;
  if(!solo){
    try{net=await connect(name,action==='create'?'':code,restore)}
    catch(e){
      if(restore&&/não encontrada|vaga não/.test(e.message)){save('room',null);home()}
      throw e;
    }
    save('room',{code:net.code,name});
  }
  const s=session={solo,net,t:null,me:net?.me||'a',offset:0,online:solo,clock:0,history:new Map(),cards:[],packId:'',inFlight:false,stageBusy:false,rendering:0};
  $('#leave').hidden=false;
  network();renderKey='';
  page('<section class="fallback"><p>Entrando…</p></section>');
  atlas().catch(()=>{});
  if(solo||s.me==='a')dataBanks().catch(()=>{});
  else movieBank().catch(()=>{});
  s.clock=setInterval(tick,200);
  if(solo)syncTable(s,{players:{a:{name,uid:'local'}},state:state('lobby',0,Date.now())});
  else s.off=net.watch(t=>syncTable(s,t),v=>{if(s===session){s.online=v;network();updateControls();tick();if(v&&s.t?.state.phase==='play'&&s.cards[s.t.state.n]?.kind==='ordem')queueOrder(s)}},ms=>{s.offset=ms},e=>{if(s===session){endSession();showError(e)}});
}
const now=s=>Date.now()+s.offset;
function inviteURL(s){
  const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('sala',s.net.code);
  return u.href;
}
async function copyInvite(s){
  try{await navigator.clipboard.writeText(inviteURL(s));notice('Link do convite copiado.')}
  catch{modal('Convite da sala','<p>Copie o link ou envie o código <b>'+s.net.code+'</b>.</p><input readonly value="'+esc(inviteURL(s))+'" aria-label="Link de convite">');$('#modal input').select()}
}
function avatar(s,id){
  const name=s.t.players[id].name;
  return '<span class="avatar" style="--tone:'+color(id)+'">'+esc(Array.from(name)[0].toLocaleUpperCase('pt-BR'))+'</span>';
}
function lobby(s){
  const ids=roster(s.t),host=s.me==='a';
  const options=host?'<label class="select-line"><span>Cinema</span><select id="catalog" aria-label="Catálogo de cinema"><option value="pt">Pistas em português</option><option value="full" '+(load('full',false)?'selected':'')+'>Catálogo completo · inclui inglês</option></select></label>':'';
  const players=ids.map(id=>'<li>'+avatar(s,id)+'<strong>'+esc(s.t.players[id].name)+(id===s.me?'<small>Você</small>':'')+'</strong>'+(id==='a'?'<span class="crown" title="Anfitrião">'+icon('crown')+'</span>':host?'<button class="tool" data-do="drop" data-id="'+id+'" aria-label="Remover '+esc(s.t.players[id].name)+'">'+icon('close',16)+'</button>':'')+'</li>').join('');
  const list=topics.map(k=>'<li>'+badge(k,21)+'<span>'+labels[k]+'</span><small>2 desafios</small></li>').join('');
  const info=s.t.version===1?'Esta sala usa a versão anterior, com 9 desafios.'+
    (host?' Para jogar 12, <a href="firebase/Combinar-regras.html" target="_blank" rel="noopener">atualize as regras do Giro</a> e crie outra sala.':''):
    '12 desafios · 2 por tema';
  page('<section class="box lobby"><div class="paper">'+
    (s.solo?'<p class="kicker">Modo individual</p><h1>Treino</h1><ul class="lineup">'+list+'</ul>':
    '<div class="room-title"><div><div class="kicker">Código da sala</div><h1 class="code">'+s.net.code+'</h1></div>'+button('copy','Convidar','small light','copy')+'</div>'+
    '<div class="list-title">Jogadores <b>'+ids.length+'/6</b></div><ul class="players">'+players+'</ul><p class="hint room-info">'+info+'</p>')+
    options+
    (host?button('start',s.solo?'Começar treino':ids.length<2?'Aguardando alguém…':'Iniciar partida','primary','arrow',!s.solo&&ids.length<2?'disabled':''):'<p class="hint">O anfitrião vai iniciar a partida.</p>')+'</div></section>','',false);
  if($('#catalog'))$('#catalog').onchange=e=>save('full',e.target.value==='full');
  updateControls();
}
async function start(s){
  if(s.me!=='a'||s.t.state.phase!=='lobby'||(!s.solo&&(!s.online||roster(s.t).length<2)))return;
  const db=await dataBanks();
  if(session!==s||s.t.state.phase!=='lobby')return;
  const {cards,used}=deal(db,load('used',{}),load('full',false),s.t.version);
  const deck={id:newId(),pack:JSON.stringify(cards)};
  if(s.solo){s.slips={};syncTable(s,{...s.t,deck,state:state('play',0,Date.now())})}
  else await s.net.start(deck);
  save('used',used);
}
function syncTable(s,t){
  if(s!==session)return;
  if(!t||!t.players?.[s.me]||(!s.solo&&t.players[s.me].uid!==s.net.uid)){
    endSession(!t?'Sala encerrada.':'Você saiu da sala.');return;
  }
  s.t=t;
  const {phase,n}=t.state;
  if(phase==='lobby'){
    s.rendering++;s.packId='';s.history.clear();s.cards=[];renderKey='';s.roundKey='';s.nextTry=0;
    lobby(s);return;
  }
  if(s.packId!==t.deck?.id){
    try{s.cards=unpack(t.deck,t.version)}catch(e){endSession(e.message);return}
    s.packId=t.deck.id;s.history.clear();
  }
  const k=phaseKey(t);
  if(s.roundKey!==k){
    s.roundKey=k;s.lastSecond=-1;s.started=false;s.nextTry=0;s.allSince=0;s.inFlight=false;
    s.draft=load('draft.'+s.me,{});
    if(s.draft?.key!==k)s.draft={key:k};
    s.autofail=false;
  }
  const key=k+phase;
  if(renderKey===key){updateControls();tick();return}
  renderKey=key;
  const run=++s.rendering;
  if(phase==='play')play(s);
  else page('<div class="fallback"><p>Conferindo respostas…</p></div>');
  const through=phase==='play'?n-1:n;
  if(through>=0)results(s,run,through,phase);
  tick();
}
async function results(s,run,last,phase){
  const id=s.packId;
  try{
    await Promise.all(Array.from({length:last+1},async(_,n)=>{
      if(s.history.has(n))return;
      let answers;
      for(let i=0;i<4;i++){
        if(s!==session||s.rendering!==run)return;
        try{answers=s.solo?s.slips[n]:await s.net.answers(id,n);break}
        catch(e){if(i===3)throw e;await new Promise(r=>setTimeout(r,250*(i+1)))}
      }
      if(s===session&&s.rendering===run)s.history.set(n,score(s.cards[n],roster(s.t),answers||{}));
    }));
    if(s!==session||s.rendering!==run)return;
    if(phase==='reveal')reveal(s);
    else if(phase==='end')final(s);
    else if($('#score'))$('#score').textContent=totals(s)[s.me]+' pts';
  }catch(e){
    if(s!==session||s.rendering!==run)return;
    if(phase!=='play')page('<div class="box paper"><p>Não foi possível conferir os palpites.</p>'+button('retry','Tentar novamente','primary','refresh')+'</div>');
    showError(e);
  }
}
function totals(s){
  const sums=Object.fromEntries(roster(s.t).map(id=>[id,0]));
  for(const rows of s.history.values())for(const row of rows)sums[row.id]+=row.points;
  return sums;
}
const sorted=(s,sums)=>roster(s.t).sort((a,b)=>sums[b]-sums[a]);
const submitted=(s,id=s.me)=>s.t.players[id]?.ok===s.roundKey;
function updateControls(){
  const s=session;if(!s)return;
  const t=s.t;if(!t)return;
  const begin=$('[data-do="start"]');
  if(begin&&!begin.dataset.pending)begin.disabled=!s.online||!s.solo&&roster(t).length<2;
  if(t.state.phase!=='play'||!$('#send'))return;
  const ids=roster(t),count=ids.filter(x=>submitted(s,x)).length,done=submitted(s);
  const stop=done||s.inFlight||now(s)>=deadline(t.state)||!s.started;
  const controls=$('#controls');controls.inert=stop;controls.classList.toggle('frozen',stop);
  const card=s.cards[t.state.n];
  $('#send').disabled=stop||!s.online||!valid(card.kind,currentGuess(s),card.options);
  $('#send').classList.toggle('done',done);
  const label=done?'Resposta enviada':s.inFlight?'Enviando…':!s.online?'Reconectando…':now(s)>=deadline(t.state)?'Tempo esgotado':'Confirmar';
  if($('#send').dataset.status!==label){
    $('#send').dataset.status=label;$('#send').innerHTML=label+icon(done?'check':'arrow');
  }
  $('#status').textContent=s.solo?'':count+' de '+ids.length+' responderam';
  $('#status').title=ids.filter(id=>submitted(s,id)).map(id=>t.players[id].name).join(', ');
}
function currentGuess(s){
  const c=s.cards[s.t.state.n],d=s.draft;
  if(c.kind==='ano')return d.year?(d.bc?'-':'')+d.year.replace(/^0+/,''):'';
  if(c.kind==='ordem')return d.order||c.start;
  if(typedMovie(c))return movieVote(c,d.movie);
  return d.guess;
}
function saveDraft(s){
  save('draft.'+s.me,s.draft);updateControls();
  if(s.cards[s.t.state.n].kind==='ordem')queueOrder(s);
}
// Durante a ordenação, somente o autor pode atualizar a própria sequência.
// Ao confirmar, a mesma escrita bloqueia a sequência e registra que o jogador terminou.
function queueOrder(s){
  clearTimeout(s.orderTimer);
  const t=s.t,key=s.roundKey,order=s.draft.order;
  if(!order||!valid('ordem',order)||!s.started||s.inFlight||submitted(s)||!s.online)return;
  if(s.solo){s.slips[t.state.n]={a:order};return}
  s.orderTimer=setTimeout(async()=>{
    if(s!==session||key!==s.roundKey||s.t.state.phase!=='play'||s.inFlight||submitted(s)||!s.online||now(s)>=deadline(t.state))return;
    try{await s.net.order(t,order)}
    catch{if(s===session&&s.roundKey===key&&s.t.state.phase==='play'&&!submitted(s)&&now(s)<deadline(t.state)-500)notice('A ordem não foi salva. Toque em Confirmar.')}
  },100);
}
async function submit(s){
  const t=s.t,n=t.state.n,val=currentGuess(s),key=s.roundKey;
  if(t.state.phase!=='play'||!s.started||submitted(s)||s.inFlight||!s.online||now(s)>=deadline(t.state)||!valid(s.cards[n].kind,val,s.cards[n].options))return;
  clearTimeout(s.orderTimer);s.inFlight=true;updateControls();
  try{
    if(s.solo){
      s.slips[n]={a:val};
      s.t.players.a.ok=key;
      tick();
    }else await s.net.submit(t,val);
    tone([540,680]);
  }catch(e){if(s===session&&s.roundKey===key&&s.t.state.phase==='play'&&now(s)<deadline(t.state))showError(e)}
  finally{if(s===session&&s.roundKey===key){s.inFlight=false;updateControls()}}
}
async function advance(s,phase,n,automatic=false){
  if(s!==session||s.stageBusy||!s.online)return;
  const from=renderKey;s.stageBusy=true;
  try{
    if(s.solo)syncTable(s,{...s.t,state:state(phase,n,Date.now())});
    else await s.net.change(phase,n);
  }catch(e){
    if(s===session&&renderKey===from){
      s.nextTry=Date.now()+1200;
      if(!automatic||!s.autofail){s.autofail=true;showError(e)}
    }
  }finally{s.stageBusy=false}
}
function tick(){
  const s=session;if(!s?.t)return;
  const state=s.t.state,{phase,n}=state,ms=now(s);
  if(phase==='reveal'){
    if(s.me!=='a'&&$('#nextWait')&&ms-state.since>=20000){
      $('#nextWait').outerHTML=nextButton(s);
    }
    return;
  }
  if(phase!=='play')return;
  const before=state.since+lead-ms,left=deadline(state)-ms,sec=Math.ceil(Math.max(left,0)/1000);
  if(before>0&&!s.started){
    if($('#count'))$('#count').textContent=Math.ceil(before/1000);
    return;
  }
  if(!s.started){
    s.started=true;
    $('#go')?.remove();
    if($('#board'))$('#board').hidden=false;
    if(!submitted(s)&&left>0)tone([620,850]);
    if(s.cards[n].kind==='ordem'&&s.draft.order)queueOrder(s);
    updateControls();
  }
  if($('#timer')&&s.lastSecond!==sec){
    s.lastSecond=sec;
    $('#timer').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    $('#clock').classList.toggle('urgent',sec<=8);
    if(!submitted(s)&&sec>0&&sec<=5&&document.visibilityState==='visible')tone([420],.022);
    if($('#movieYear'))$('#movieYear').hidden=sec>30;
    if($('#movieDir'))$('#movieDir').hidden=sec>15;
    if(sec===0)updateControls();
  }
  if($('#progress'))$('#progress').style.transform='scaleX('+Math.max(0,Math.min(1,left/(state.ttl-lead)))+')';
  const everyone=roster(s.t).every(id=>submitted(s,id));
  if(left<=0||everyone){
    if(!s.allSince)s.allSince=Date.now();
    if(s.online&&Date.now()>=(s.nextTry||0)&&(s.me==='a'||Date.now()-s.allSince>=1750))advance(s,'reveal',n,true);
  }else s.allSince=0;
}
function mapMarkup(result=false){
  return '<div class="mapbox"><canvas tabindex="0" aria-label="Globo. Gire com o dedo ou as setas. '+(result?'':'Toque para marcar ou tecle Enter para escolher o centro.')+'"></canvas><small class="map-info">Abrindo o globo…</small>'+
    '<div class="zoom"><button data-map="in" aria-label="Ampliar">'+icon('plus')+'</button><button data-map="out" aria-label="Reduzir">'+icon('minus')+'</button><button data-map="home" aria-label="Centralizar">'+icon('home')+'</button></div><button data-map="view">Mapa</button><span class="center-mark"></span></div>';
}
function photoURL(card){return 'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(card.file)+'?width=960'}
function photo(card){
  const b=$('#photo');if(!b)return;
  const img=b.querySelector('img');
  img.alt=card.alt;
  img.onerror=()=>{b.hidden=true};img.src=photoURL(card);
}
function orderMarkup(c,order){
  return Array.from(order,(v,i)=>'<li data-v="'+v+'"><b class="position">'+(i+1)+'</b><span>'+esc(c.items[v][0])+'</span>'+
    '<button class="drag" aria-label="Arrastar '+esc(c.items[v][0])+'">'+icon('grip',25)+'</button><div class="stepper">'+[-1,1].map(d=>'<button data-d="'+d+'" aria-label="'+(d<0?'Subir':'Descer')+' '+esc(c.items[v][0])+'" '+(i+d<0||i+d>4?'disabled':'')+'>'+icon(d<0?'up':'down',17)+'</button>').join('')+'</div></li>').join('');
}
function sortEvents(s,c){
  const list=$('#sort');let drag;
  function store(){
    s.draft.order=Array.from(list.children,x=>x.dataset.v).join('');
    list.innerHTML=orderMarkup(c,s.draft.order);saveDraft(s);
  }
  list.onclick=e=>{
    const b=e.target.closest('[data-d]');if(!b||drag||b.disabled)return;
    const row=b.closest('li'),v=row.dataset.v,dir=+b.dataset.d;
    if(dir<0)row.previousElementSibling?.before(row);
    else row.nextElementSibling?.after(row);
    store();
    const buttons=list.querySelector('li[data-v="'+v+'"] .stepper');
    (buttons.querySelector('[data-d="'+dir+'"]:enabled')||buttons.querySelector(':enabled'))?.focus({preventScroll:true});
  };
  list.onpointerdown=e=>{
    if(drag||e.button!==0||!e.isPrimary||!e.target.closest('.drag'))return;
    e.preventDefault();
    const row=e.target.closest('li');drag={id:e.pointerId,row,y:e.clientY,off:e.clientY-row.getBoundingClientRect().top};
    list.setPointerCapture(e.pointerId);row.classList.add('held');
    function frame(){
      if(!drag)return;
      const {row,y,off}=drag;
      if(y<60)window.scrollBy(0,-7);else if(y>window.innerHeight-65)window.scrollBy(0,7);
      const others=Array.from(list.children).filter(x=>x!==row);
      const next=others.find(x=>{const r=x.getBoundingClientRect();return y<r.top+r.height*.5});
      if(row.nextElementSibling!==(next||null))list.insertBefore(row,next||null);
      row.style.transform='none';row.style.transform='translateY('+(y-off-row.getBoundingClientRect().top)+'px) rotate(-1deg)';
      Array.from(list.children).forEach((li,i)=>li.firstElementChild.textContent=i+1);
      drag.frame=requestAnimationFrame(frame);
    }
    frame();
  };
  list.onpointermove=e=>{if(drag?.id===e.pointerId)drag.y=e.clientY};
  function stop(e){
    if(!drag||e&&e.pointerId!==drag.id)return;
    cancelAnimationFrame(drag.frame);drag=null;
    if(e?.type==='pointerup')store();else list.innerHTML=orderMarkup(c,currentGuess(s));
  }
  cancelDrag=()=>stop();
  list.onlostpointercapture=list.onpointercancel=list.onpointerup=stop;
}
function challenge(s,c){
  const d=s.draft;
  if(c.kind==='ano'){
    return '<div class="year"><p class="kicker">'+esc(c.category)+'</p><h1>'+esc(c.title)+'</h1>'+
      '<div class="year-input"><input aria-label="Ano" inputmode="numeric" maxlength="9" autocomplete="off" id="year" placeholder="Ano" value="'+esc(d.year||'')+'">'+
      '<div class="eras">'+['a.C.','d.C.'].map((label,i)=>'<button type="button" data-era="'+i+'" aria-pressed="'+(i===0?!!d.bc:!d.bc)+'">'+label+'</button>').join('')+'</div></div>'+
      '<p class="hint">'+(s.solo?'Tente acertar o ano exato.':'Vence quem chegar mais perto.')+'</p></div>';
  }
  if(c.kind==='lugar'){
    return '<div class="place"><div class="photo-line"><button id="photo" type="button" data-do="photo" aria-label="Ampliar imagem"><img referrerpolicy="no-referrer" alt="">'+icon('zoom',18)+'</button>'+
      '<div><h1>'+esc(c.title)+'</h1><p>'+esc(c.clue)+'</p></div></div>'+mapMarkup()+'<div class="hint" id="coord">Gire o globo e toque para marcar.</div></div>';
  }
  if(c.kind==='ordem')return '<h1>'+esc(c.title)+'</h1><p class="prompt">'+esc(c.prompt)+'</p><div class="guide">↓ '+esc(c.first)+'</div><ol id="sort">'+orderMarkup(c,currentGuess(s))+'</ol><div class="guide">↓ '+esc(c.last)+'</div><p class="auto-note">Ao fim do tempo, vale a última ordem salva.</p>';
  const question=c.kind==='bio'?'<p class="kicker">'+esc(c.tema)+'</p><h1>'+esc(c.pergunta)+'</h1>':c.kind==='filme'?
    '<div class="film-guide"><span>'+esc(c.genre)+'</span><span id="movieYear" hidden>'+esc(c.year)+'</span><span id="movieDir" hidden>'+esc(c.director)+'</span></div><h1 class="synopsis">'+esc(c.clue)+'</h1>':
    '<div class="wave" aria-hidden="true">'+[5,9,19,12,27,18,35,16,8,22,32,15,21,9,5].map(h=>'<i style="height:'+h+'px"></i>').join('')+'</div><h1 class="lyric">“'+esc(c.trecho)+'”</h1>';
  if(typedMovie(c))return question+
    '<div class="movie-search"><label for="movieTitle">Título do filme</label>'+
    '<input id="movieTitle" type="search" role="combobox" aria-autocomplete="list" aria-controls="movieList" aria-expanded="false" aria-describedby="movieHint" '+
    'autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="120" placeholder="Digite o nome do filme" value="'+esc(d.movie||'')+'">'+
    '<ul id="movieList" role="listbox" aria-label="Sugestões de filmes" hidden></ul><p id="movieHint" role="status"></p></div>';
  return question+'<div class="options">'+c.options.map((v,i)=>'<button type="button" data-choice="'+i+'" aria-pressed="'+(d.guess===String(i))+'"><b>'+'ABCD'[i]+'</b><span>'+esc(v)+'</span>'+icon('check',19)+'</button>').join('')+'</div>';
}
function play(s){
  const n=s.t.state.n,c=s.cards[n],k=c.kind,m=topics.indexOf(k);
  s.started=false;s.lastSecond=-1;
  const count=s.cards.filter(x=>x.kind===k).length;
  const subtitle=count>1?' · '+(n-s.cards.findIndex(x=>x.kind===k)+1)+'/'+count:'';
  page('<section class="board" style="--tone:'+colors[m]+'">'+
    '<div class="top-status"><span class="kicker">Desafio '+(n+1)+' de '+s.cards.length+'</span><div class="track">'+s.cards.map(({kind:x},i)=>'<i class="'+(i===n?'on':i<n?'past':'')+'" style="--c:'+colors[topics.indexOf(x)]+'"></i>').join('')+'</div><b id="score">'+totals(s)[s.me]+' pts</b></div>'+
    '<div id="go"><div class="count-art">'+badge(k,55)+'</div><h1>'+labels[k]+subtitle+'</h1><span id="count" role="status">3</span></div>'+
    '<div id="board" class="paper task '+k+'" hidden><div class="task-head">'+badge(k)+'<strong>'+labels[k]+subtitle+'</strong><div id="clock">'+icon('timer',18)+'<span id="timer">—</span></div></div>'+
    '<div class="timebar"><i id="progress"></i></div><div id="controls">'+challenge(s,c)+'</div>'+
    '<button id="send" type="button" class="btn ink" data-do="send" disabled>Confirmar</button><div id="status" role="status" class="hint"></div></div></section>');
  if(k==='ano'){
    const input=$('#year');
    input.oninput=()=>{s.draft.year=input.value=input.value.replace(/[^0-9]/g,'').slice(0,9);saveDraft(s)};
    input.onkeydown=e=>{if(e.key==='Enter'){input.blur();submit(s)}};
    for(const b of app.querySelectorAll('[data-era]'))b.onclick=()=>{
      s.draft.bc=b.dataset.era==='0';
      for(const el of app.querySelectorAll('[data-era]'))el.setAttribute('aria-pressed',String(el===b));saveDraft(s);
    };
  }else if(typedMovie(c)){
    bindMovieInput($('#movieTitle'),movieBank(),value=>{s.draft.movie=value;saveDraft(s)});
  }else if(k==='ordem')sortEvents(s,c);
  else if(k==='lugar'){
    photo(c);
    const before=coords(s.draft.guess);
    const display=p=>{$('#coord').textContent=Math.abs(p.lat).toFixed(2)+'° '+(p.lat<0?'S':'N')+'  ·  '+Math.abs(p.lng).toFixed(2)+'° '+(p.lng<0?'O':'L')+'  ·  Toque para mudar'};
    if(before)display(before);
    world=globe($('.mapbox'),{initial:before,center:before||undefined,onPick:p=>{
      display(p);s.draft.guess=p.lat.toFixed(5)+','+p.lng.toFixed(5);saveDraft(s);
    }});
  }else for(const b of app.querySelectorAll('[data-choice]'))b.onclick=()=>{
    s.draft.guess=b.dataset.choice;
    for(const other of app.querySelectorAll('[data-choice]'))other.setAttribute('aria-pressed',String(other===b));
    saveDraft(s);
  };
}
function solution(c){
  if(c.kind==='ano')return '<h1>'+(c.approx?'c. ':'')+yearName(c.year)+'</h1><h3>'+esc(c.title)+'</h3><p>'+esc(c.note)+'</p>';
  if(c.kind==='lugar')return '<h1>'+esc(c.answer)+'</h1><h3>'+esc(c.country)+'</h3><p>'+esc(c.note)+'</p>'+mapMarkup(true)+
    '<div class="geo-legend"><span>● Resposta</span> Toque em um palpite para localizá-lo.</div><a href="https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(c.file)+'" rel="noopener noreferrer" target="_blank" class="credit">Foto no Wikimedia Commons ↗</a>';
  if(c.kind==='ordem')return '<h1>'+esc(c.title)+'</h1><ol class="solution">'+c.items.map(([v,z],i)=>'<li><b>'+(i+1)+'</b><span>'+esc(v)+'</span><small>'+esc(z)+'</small></li>').join('')+'</ol>'+
    (/^https?:\/\//i.test(c.url)?'<a class="credit" target="_blank" rel="noopener noreferrer" href="'+esc(c.url)+'">'+esc(c.source)+' ↗</a>':'');
  const right=esc(c.kind==='filme'?c.title:c.options[c.correct]);
  if(c.kind==='filme')return '<div class="movie-answer">'+(/^\/[\w-]+\.jpg$/.test(c.poster)?'<img id="poster" alt="" width="80" src="https://image.tmdb.org/t/p/w185'+esc(c.poster)+'">':'')+'<div><h1>'+right+'</h1>'+(c.original!==c.title?'<em>'+esc(c.original)+'</em>':'')+'<p>'+esc(c.year)+' · '+esc(c.director)+'</p></div></div>';
  if(c.kind==='musica')return '<h1>'+right+'</h1><h3>'+esc(c.musica)+'</h3><p>“'+esc(c.trecho)+'”</p>';
  return '<h1>'+right+'</h1><p>'+esc(c.explicacao)+'</p>';
}
function nextButton(s){return button('next',s.t.state.n===s.cards.length-1?'Ver resultado final':'Próximo desafio','ink')}
function reveal(s){
  const n=s.t.state.n,c=s.cards[n],rows=s.history.get(n),mine=rows.find(r=>r.id===s.me),sums=totals(s);
  const lines=sorted(s,sums).map(id=>{
    const row=rows.find(r=>r.id===id);
    const ownMovie=id===s.me&&typedMovie(c)&&row.v!==null&&row.v===currentGuess(s);
    const guess=ownMovie?s.draft.movie.trim():row.guess;
    let info='<span class="who"><strong>'+esc(s.t.players[id].name)+(id===s.me?' · você':'')+'</strong><small>'+esc(guess)+(row.detail?' · '+esc(row.detail):'')+'</small></span>';
    if(row.order)info='<details><summary>'+info+'</summary><ol>'+row.order.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ol></details>';
    if(row.loc)info='<button class="who-btn" data-do="focus" data-id="'+id+'">'+info+icon('home',16)+'</button>';
    return '<li>'+chip(id)+info+'<span class="gain">+'+row.points+'</span><strong>'+sums[id]+'</strong></li>';
  }).join('');
  const title=c.kind==='ordem'?'Ordem correta':c.kind==='ano'?'Ano de referência':c.kind==='lugar'?'Local correto':'Resposta correta';
  page('<section class="board result" style="--tone:'+colors[topics.indexOf(c.kind)]+'">'+
    '<div class="top-status"><span class="kicker">Desafio '+(n+1)+' de '+s.cards.length+'</span><b class="earned">+'+mine.points+' pts</b></div>'+
    '<div class="paper"><div class="answer-header">'+badge(c.kind)+'<span class="kicker">'+title+'</span></div>'+
    solution(c)+'<div class="score-heading"><strong>'+(s.solo?'Seu palpite':'Classificação')+'</strong><small>Agora</small><small>Total</small></div><ol class="scores">'+lines+'</ol>'+
    (s.me==='a'?nextButton(s):'<p class="hint" id="nextWait">Aguardando o anfitrião…</p>')+'</div></section>');
  if($('#poster')){$('#poster').onerror=e=>e.target.remove();if($('#poster').complete&&!$('#poster').naturalWidth)$('#poster').remove()}
  if(c.kind==='lugar')world=globe($('.mapbox'),{center:c,markers:[c,...rows.filter(r=>r.loc).map(r=>({...r.loc,color:color(r.id)}))]});
  tone(mine.points>0?[494,622,740]:[294,247]);
  tick();
}
function final(s){
  const sums=totals(s),ids=sorted(s,sums),winners=ids.filter(id=>sums[id]===sums[ids[0]]);
  const names=winners.map(id=>s.t.players[id].name);
  const title=s.solo?'Treino completo!':names.length===1?names[0]+' venceu!':'Vitória compartilhada!';
  const ranks=ids.map(id=>{
    const place=ids.findIndex(v=>sums[v]===sums[id])+1;
    const detail=topics.map(k=>{
      const total=s.cards.reduce((v,card,i)=>v+(card.kind===k?s.history.get(i).find(r=>r.id===id).points:0),0);
      return '<span title="'+labels[k]+'">'+badge(k,17)+'<small>'+total+'</small></span>';
    }).join('');
    return '<div class="rank '+(place===1?'first':'')+'"><div><b>'+place+'º</b>'+chip(id)+'<strong>'+esc(s.t.players[id].name)+'</strong><b>'+sums[id]+' pts</b></div><div class="breakdown">'+detail+'</div></div>';
  }).join('');
  page('<section class="box finish"><div class="paper"><div class="prize">'+icon('crown',49)+'</div><p class="kicker">Resultado final</p><h1>'+esc(title)+'</h1>'+
    (winners.length>1?'<p>'+esc(names.join(' · '))+'</p>':'')+'<div class="ranks">'+ranks+'</div>'+
    (s.me==='a'?button('again',s.solo?'Treinar de novo':'Revanche','primary','refresh'):'<p class="hint">O anfitrião pode chamar para a revanche.</p>')+
    button('out',s.solo?'Voltar ao início':s.me==='a'?'Encerrar sala':'Sair','plain','')+'</div></section>');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(let i=0;i<42;i++){
    const piece=document.createElement('i');piece.className='confetti';
    piece.style.cssText='left:'+Math.random()*99+'%;background:'+colors[i%6]+';animation-delay:'+Math.random()*.75+'s;animation-duration:'+(1.3+Math.random()*1.4)+'s';
    piece.onanimationend=()=>piece.remove();app.append(piece);
  }
  tone([392,494,587,784,988]);
}
function removePlayer(s,id){
  if(s.me!=='a'||s.t.state.phase!=='lobby'||!s.t.players[id]||id==='a')return;
  modal('Remover jogador?','<p>'+esc(s.t.players[id].name)+' vai sair da sala.</p>'+button('kick','Remover','coral','close','data-id="'+id+'"')+button('dismiss','Cancelar','plain',''));
}
async function action(a,b,s){
  if(a==='home'){endSession();return}
  if(['join','create','train','resume'].includes(a))return enterRoom(a);
  if(!s)return;
  switch(a){
    case 'start':return start(s);
    case 'copy':return copyInvite(s);
    case 'drop':return removePlayer(s,b.dataset.id);
    case 'kick':dialog.close();return s.net.drop(b.dataset.id);
    case 'out':if(!s.solo&&s.me==='a')$('#leave').click();else endSession();return;
    case 'exit':{
      dialog.close();
      if(!s.solo&&s.me==='a')await s.net.close();
      else if(!s.solo&&s.t.state.phase==='lobby')await s.net.drop(s.me);
      if(session===s)endSession();
      return;
    }
    case 'photo':{
      const c=s.cards[s.t.state.n];
      return modal(c.title,'<img class="large-photo" referrerpolicy="no-referrer" alt="'+esc(c.alt)+'" src="'+photoURL(c)+'"><p>'+esc(c.clue)+'</p>');
    }
    case 'focus':world?.focus(s.history.get(s.t.state.n).find(r=>r.id===b.dataset.id).loc);return;
    case 'send':return submit(s);
    case 'retry':renderKey='';syncTable(s,s.t);return;
    case 'next':{
      const {phase,n}=s.t.state;
      if(phase!=='reveal'||!s.online)return;
      return n===s.cards.length-1?advance(s,'end',n):advance(s,'play',n+1);
    }
    case 'again':
      if(s.solo){syncTable(s,{players:s.t.players,state:state('lobby',0,Date.now())});return start(s)}
      return s.net.reset();
  }
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
  const a=b.dataset.do;
  if(a==='dismiss'){dialog.close();return}
  if(locked)return;
  const wait=['start','create','join','resume','again'].includes(a),old=b.innerHTML;
  if(wait){locked=true;b.disabled=true;b.dataset.pending='1';b.textContent=a==='start'?'Preparando…':'Conectando…'}
  try{await action(a,b,session)}catch(error){showError(error)}
  finally{
    if(wait){locked=false;if(b.isConnected){delete b.dataset.pending;b.innerHTML=old;b.disabled=false;updateControls()}}
  }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
home(validCode(invited)?invited:'');
