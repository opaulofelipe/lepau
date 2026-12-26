// Giro! • Regras compartilhadas pelo treino e pela sala.
export const seats = ['a','b','c','d','e','f'];
export const labels = {ano:'Em que ano?',lugar:'Onde fica?',ordem:'Acerte a ordem',bio:'Biologia',filme:'Qual é o filme?',musica:'Quem canta?'};
export const topics = Object.keys(labels);
export const version = 2;
export const kinds = topics.flatMap(k=>[k,k]);
const durations = {ano:40,lugar:90,ordem:60,bio:30,filme:45,musica:30};
export const times = kinds.map(k=>durations[k]);
// As salas anteriores e as regras antigas usam um único desafio nos três primeiros temas.
const legacy = ['ano','lugar','ordem','bio','bio','filme','filme','musica','musica'];
export const roundsFor = v=>v===1?legacy:kinds;
export const secondsFor = (n,v)=>v===1?durations[legacy[n]]:times[n];
export const maxPoints = v=>roundsFor(v).reduce((sum,k)=>sum+(['ano','lugar','ordem'].includes(k)?100:50),0);
export const lead = 3000;
export const phaseKey = t => t.deck.id+'-'+t.state.n;
export const deadline = s => s.since + (s.ttl??lead+times[s.n]*1000);
export const roster = t => seats.filter(s=>t.players[s]);
export function shuffle(a){
  const b=Array.from(a);
  for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
  return b;
}
export const yearName = x => Math.abs(x)+(x<0?' a.C.':' d.C.');
const axis = x=>x<0?x+1:x; // sem ano zero, como no Linha do Tempo
export const gap = (x,y)=>Math.abs(axis(x)-axis(y));
export const kmText = km=>Math.round(km).toLocaleString('pt-BR')+' km';
const rad=x=>x*Math.PI/180;
export function distance(a,b){
  const x=Math.sin(rad(b.lat-a.lat)/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(rad(b.lng-a.lng)/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,Math.max(0,x))));
}
export function coords(s){
  if(typeof s!=='string'||!/^[-]?\d{1,2}(\.\d{1,5})?,[-]?\d{1,3}(\.\d{1,5})?$/.test(s))return null;
  const [lat,lng]=s.split(',').map(Number);
  return Math.abs(lat)<=90&&Math.abs(lng)<=180?{lat,lng}:null;
}
// Partidas iniciadas na versão anterior ainda usam os índices das quatro opções.
export const typedMovie=card=>card.kind==='filme'&&!card.options;
export function valid(k,v,options){
  if(typeof v!=='string')return false;
  if(k==='ano')return /^-?[1-9]\d{0,8}$/.test(v);
  if(k==='lugar')return !!coords(v);
  if(k==='ordem')return /^[0-4]{5}$/.test(v)&&new Set(v).size===5;
  if(k==='filme'&&!options)return v==='0'||v==='1';
  return /^[0-3]$/.test(v);
}
export function score(card,players,slips={}){
  const k=card.kind;
  const lines=players.map(id=>{
    const v=slips[id],row={id,points:0,guess:'Sem resposta',detail:'',v:null};
    if(!valid(k,v,card.options))return row;
    row.v=v;
    if(k==='ano'){
      row.delta=gap(+v,card.year);
      row.guess=yearName(+v);
      row.detail=!row.delta?'Na mosca!':row.delta.toLocaleString('pt-BR')+(row.delta===1?' ano':' anos')+' de diferença';
    }else if(k==='lugar'){
      row.loc=coords(v);
      row.delta=distance(row.loc,card);
      row.guess=kmText(row.delta);
      row.points=Math.max(0,Math.min(100,Math.round(100*(3000-row.delta)/2700)));
    }else if(k==='ordem'){
      const count=Array.from(v).filter((x,i)=>Number(x)===i).length;
      row.guess=count+' de 5 posições';
      row.points=count*20;
      row.order=Array.from(v).map(i=>card.items[i][0]);
    }else if(typedMovie(card)){
      row.guess=v==='1'?'Acertou':'Errou';
      row.points=v==='1'?50:0;
    }else{
      row.guess=card.options[+v];
      row.points=+v===card.correct?50:0;
    }
    return row;
  });
  const active=lines.filter(r=>r.v!=null);
  const best=Math.min(...active.map(r=>r.delta));
  if(k==='ano'){
    const winners=active.filter(r=>r.delta===best);
    for(const row of winners)row.points=players.length===1?Math.max(0,100-row.delta):winners.length===1?100:50;
  }
  if(k==='lugar'&&active.length>1&&active.every(r=>!r.points)){
    for(const row of active)if(row.delta===best){row.points=30;row.detail='Bônus de proximidade'}
  }
  return lines;
}

const base='https://opaulofelipe.github.io/';
const shared={ano:['linhadotempo','eventos.json'],lugar:['geogame','locations.json'],ordem:['ordene','respostas.json'],filme:['CinemaBattle','filmes.csv']};
export async function readFile(path,ms=9000){
  if(window.GIRO_LOCAL?.[path]!==undefined)return window.GIRO_LOCAL[path];
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);
  try{
    const res=await fetch(path,{cache:'no-cache',signal:ctrl.signal});
    if(!res.ok)throw Error(path+' (HTTP '+res.status+')');
    return await res.text();
  }finally{clearTimeout(timer)}
}
// Lê aspas escapadas, acentos, campos com vírgulas e quebras de linha no CSV do CinemaBattle.
export function csv(text){
  const rows=[];let row=[],v='',quoted=false;
  text=text.replace(/^\uFEFF/,'')+'\n';
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'&&quoted&&text[i+1]==='"'){v+='"';i++}
    else if(c==='"')quoted=!quoted;
    else if(!quoted&&(c===','||c==='\n'||c==='\r')){
      row.push(v.trim());v='';
      if(c!==','){if(row.some(Boolean))rows.push(row);row=[]}
    }else v+=c;
  }
  return rows;
}
const genres={Action:'Ação',Adventure:'Aventura',Animation:'Animação',Comedy:'Comédia',Crime:'Crime',Documentary:'Documentário',Drama:'Drama',Family:'Família',Fantasy:'Fantasia',History:'História',Horror:'Terror',Music:'Música',Mystery:'Mistério',Romance:'Romance','Science Fiction':'Ficção científica',Thriller:'Suspense',War:'Guerra',Western:'Faroeste','TV Movie':'Telefilme'};
export function movieList(text,pt){
  const [h,...rows]=csv(text),col=(...keys)=>h.findIndex(v=>keys.includes(v.toLowerCase()));
  const title=col('título do filme','título','title','filme'),year=col('ano','year'),director=col('diretor','director'),genre=col('gênero','genre'),story=col('overview','sinopse'),plot=col('plotwords'),poster=col('poster_path'),keys=col('keywords');
  return rows.flatMap(r=>{
    if(!r[title]||!r[year])return [];
    const id=r[title]+'|'+r[year],local=pt[id];
    let clue=local?.pista||(r[story]||r[plot]||'').replace(/^"+|"+$/g,'').trim();
    if(!clue||clue==='nan'||clue==='N/A')clue=(r[keys]||'').split(',').slice(0,4).join(' · ');
    if(!clue||clue==='nan')clue='A pista está no gênero, no ano e na direção.';
    return [{id,pt:!!local,title:local?.titulo||r[title],original:r[title],year:r[year],director:r[director]||'',genre:(r[genre]||'').split(/,\s*/).slice(0,2).map(g=>genres[g]||g).join(' · '),clue:clue.slice(0,420),poster:r[poster]||''}];
  });
}
const textOK=x=>typeof x==='string'&&x.trim().length>0;
export function prepare(k,raw,pt={}){
  const rows=k==='filme'?movieList(raw,pt):JSON.parse(raw);
  if(!Array.isArray(rows)||!rows.length)throw Error('Banco vazio');
  const ids=new Set();
  return rows.map((r,i)=>{
    let o;
    switch(k){
      case 'ano':
        if(!textOK(r.evento)||!Number.isInteger(r.ano)||r.ano<1||r.ano>999999999)break;
        o={id:r.id||r.evento,title:r.evento,year:r.ac?-r.ano:r.ano,category:r.categoria||'História',note:r.nota||'',approx:!!r.aproximado};break;
      case 'lugar':
        if(!textOK(r.nome)||!Number.isFinite(r.lat)||!Number.isFinite(r.lng)||Math.abs(r.lat)>90||Math.abs(r.lng)>180)break;
        o={id:r.id||r.nome,title:r.nome,clue:r.pista||'',period:r.periodo||'',answer:r.resposta||r.nome,country:r.pais||'',note:r.revelacao||'',lat:r.lat,lng:r.lng,file:r.imagemArquivo||'',alt:r.imagemAlt||'Foto da pista'};break;
      case 'ordem':
        if(!r.id||!r.title||!r.prompt||!Array.isArray(r.items)||r.items.length!==5||r.items.some(x=>!Array.isArray(x)||x.length!==2||!textOK(x[0])))break;
        o=r;break;
      case 'filme':o=r;break;
      default:
        if(!r.id||!(k==='bio'?textOK(r.pergunta):textOK(r.trecho)&&textOK(r.musica))||!Array.isArray(r.alternativas)||r.alternativas.length!==3||![r.resposta,...r.alternativas].every(textOK)||new Set([r.resposta,...r.alternativas]).size!==4)break;
        o=r;
    }
    if(!o||ids.has(o.id)&&k!=='filme')throw Error('Confira o item '+(i+1)+' do banco de '+labels[k]+'.');
    if(ids.has(o.id))return null;
    ids.add(o.id);return o;
  }).filter(Boolean);
}
async function load(name){
  try{return await readFile('bancos/'+name)}
  catch{throw Error('Não consegui abrir bancos/'+name+'. Confira os arquivos e a conexão.')}
}
async function sharedBank(k){
  const [repo,path]=shared[k];
  const pt=k==='filme'?JSON.parse(await load('cinema-pt.json')):{};
  if(!window.GIRO_LOCAL){
    try{return prepare(k,await readFile(base+repo+'/'+path,5200),pt)}
    catch(e){console.info('Giro: usando a cópia local de '+path,e.message)}
  }
  return prepare(k,await load(path),pt);
}
// Os convidados só precisam do catálogo de cinema para completar os títulos.
let movies;
export function movieBank(){
  return movies??=sharedBank('filme').catch(e=>{movies=null;throw e});
}
export async function banks(){
  const pairs=await Promise.all(topics.map(async k=>{
    if(k==='filme')return [k,await movieBank()];
    if(shared[k])return [k,await sharedBank(k)];
    const path=k==='bio'?'biologia.json':'musicas.json';
    try{return [k,prepare(k,await load(path))]}catch(e){throw Error('Confira '+path+'. '+e.message)}
  }));
  return Object.fromEntries(pairs);
}
// O anfitrião embaralha uma vez. Cada jogador recebe os mesmos itens nas mesmas posições.
export function deal(db,history={},full=false,v=version){
  const used={...history},cards=[];
  const films=full?db.filme:db.filme.filter(x=>x.pt);
  for(const k of topics){
    const count=roundsFor(v).filter(t=>t===k).length;
    const list=k==='filme'&&films.length>=count?films:db[k];
    if(list.length<count)throw Error('Poucos itens em '+labels[k]);
    const key=k==='filme'&&full?'filmeEN':k;
    let past=new Set(used[key]||[]);
    const chosen=[];
    for(let i=0;i<count;i++){
      let pool=list.filter(x=>!past.has(x.id)&&!chosen.includes(x));
      if(!pool.length){past=new Set();pool=list.filter(x=>!chosen.includes(x))}
      const pick=pool[Math.floor(Math.random()*pool.length)];
      chosen.push(pick);past.add(pick.id);
    }
    used[key]=Array.from(past);
    for(const x of chosen){
      let c={...x,kind:k};
      if(k==='ordem'){
        do{c.start=shuffle('01234').join('')}while(c.start==='01234');
      }else if(k==='bio'||k==='musica'){
        c.options=shuffle([x.resposta,...x.alternativas]);c.correct=c.options.indexOf(x.resposta);
        delete c.resposta;delete c.alternativas;
      }
      cards.push(c);
    }
  }
  return {cards,used};
}
export function unpack(deck,v=version){
  const cards=JSON.parse(deck.pack),expected=roundsFor(v);
  if(!Array.isArray(cards)||cards.length!==expected.length||cards.some((c,i)=>c?.kind!==expected[i]||
    (c.kind==='filme'&&![c.original,c.title,c.year,c.clue].every(textOK))||
    (['bio','filme','musica'].includes(c.kind)&&!typedMovie(c)&&(!Array.isArray(c.options)||c.options.length!==4||!c.options.every(textOK)||!Number.isInteger(c.correct)||c.correct<0||c.correct>3))||
    (c.kind==='ordem'&&(!valid('ordem',c.start)||c.items?.length!==5))))throw Error('Partida inválida. Volte ao início e crie outra sala.');
  return cards;
}
