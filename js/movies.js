// Busca e correção ignoram caixa, acentos, espaços e pontuação.
const key=text=>text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function parseTitle(value){
  const text=value.trim(),dated=text.match(/^(.+?)\s+\((\d{4})\)$/);
  return {name:key(dated?dated[1]:text),year:dated?.[2]};
}

// A sala já aceita um dígito por palpite. O título digitado fica no rascunho local.
export function movieVote(card,value){
  if(typeof value!=='string'||value.length>120)return '';
  const {name,year}=parseTitle(value);
  if(!name)return '';
  const match=name===key(card.original)||name===key(card.title);
  return match&&(!year||year===card.year)?'1':'0';
}

export function movieSearch(films){
  const counts=new Map();
  const entries=films.map(({original,title,year})=>{
    const en=key(original),pt=key(title);
    counts.set(en,(counts.get(en)||0)+1);
    return {original,title,year,en,pt};
  });
  // Mostra o ano no campo apenas quando há remakes ou outros homônimos.
  for(const film of entries){
    film.value=counts.get(film.en)>1?film.original+' ('+film.year+')':film.original;
  }
  entries.sort((a,b)=>a.original.localeCompare(b.original,'en')||a.year.localeCompare(b.year));
  return value=>{
    const {name:q,year}=parseTitle(value);
    if(!q)return [];
    const exact=[],prefix=[],other=[];
    for(const film of entries){
      if(year&&film.year!==year)continue;
      const {en,pt}=film;
      if(en===q||pt===q)exact.push(film);
      else if(en.startsWith(q)||pt.startsWith(q))prefix.push(film);
      else if(en.includes(q)||pt.includes(q))other.push(film);
    }
    return [...exact,...prefix,...other].slice(0,8);
  };
}

export function bindMovieInput(input,catalog,onChange){
  const list=document.getElementById(input.getAttribute('aria-controls'));
  const status=document.getElementById('movieHint');
  const send=document.getElementById('send');
  let search,results=[],active=-1;
  function close(){
    active=-1;list.hidden=true;
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
    status.textContent='';
  }
  function show(){
    close();
    if(!input.value.trim())return;
    if(!search){
      status.textContent=search===null?'Sugestões indisponíveis. Você pode digitar o título.':'Buscando filmes…';
      return;
    }
    results=search(input.value);
    if(!results.length){
      status.textContent='Sem sugestões. Você pode confirmar o título digitado.';
      return;
    }
    list.replaceChildren(...results.map((film,i)=>{
      const item=document.createElement('li'),names=document.createElement('span');
      item.id='movieOption'+i;item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      names.textContent=film.original;
      if(film.title!==film.original){
        const alias=document.createElement('small');
        alias.textContent=film.title;names.append(alias);
      }
      const year=document.createElement('small');
      year.textContent=film.year;item.append(names,year);
      item.onclick=()=>choose(i);
      return item;
    }));
    list.hidden=false;list.scrollTop=0;
    input.setAttribute('aria-expanded','true');
  }
  function choose(i){
    input.value=results[i].value;close();onChange(input.value);
    input.blur();
  }
  input.oninput=()=>{onChange(input.value);show()};
  input.onfocus=show;
  // Fechar a lista ao perder o foco deslocaria o botão antes do clique.
  list.onmousedown=send.onmousedown=e=>{if(document.activeElement===input)e.preventDefault()};
  input.onblur=close;
  input.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'&&!list.hidden){e.preventDefault();close();return}
    if(e.key==='Enter'){
      e.preventDefault();
      if(active>=0)choose(active);
      if(!send.disabled)send.focus();
      return;
    }
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    if(list.hidden)show();
    if(list.hidden)return;
    if(active>=0)list.children[active].setAttribute('aria-selected','false');
    const n=results.length;
    active=e.key==='ArrowDown'?(active+1)%n:(active<=0?n:active)-1;
    const item=list.children[active];
    item.setAttribute('aria-selected','true');
    input.setAttribute('aria-activedescendant',item.id);
    item.scrollIntoView({block:'nearest'});
  };
  catalog.then(films=>{
    if(!input.isConnected)return;
    search=movieSearch(films);
  }).catch(()=>{search=null}).finally(()=>{
    if(document.activeElement===input)show();
  });
}
