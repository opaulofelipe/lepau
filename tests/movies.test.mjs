import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deal,prepare,score,typedMovie,unpack,valid} from '../js/engine.js';
import {movieSearch,movieVote} from '../js/movies.js';

const read=name=>readFileSync(new URL('../bancos/'+name,import.meta.url),'utf8');
const films=prepare('filme',read('filmes.csv'),JSON.parse(read('cinema-pt.json')));
const search=movieSearch(films);

test('é possível encontrar e acertar cada filme com qualquer título cadastrado',()=>{
  assert.deepEqual(search('  '),[]);
  for(const film of films){
    for(const title of new Set([film.original,film.title])){
      const result=search(title).find(m=>m.original===film.original&&m.year===film.year);
      assert.ok(result,film.id);
      assert.equal(movieVote(film,result.value),'1');
      assert.equal(movieVote(film,title),'1');
    }
  }
});

test('a busca aceita trechos e a correção exige o título inteiro',()=>{
  const film=films.find(m=>m.original==='The Godfather');
  assert.equal(search('poderoso chef')[0].original,film.original);
  assert.equal(movieVote(film,' O PODEROSO chefao! '),'1');
  assert.equal(movieVote(film,'the godfather'),'1');
  assert.equal(movieVote(film,'the godfather part II'),'0');
  assert.equal(movieVote(film,'poderoso chef'),'0');
  assert.equal(movieVote(film,'1'),'0');
  assert.equal(movieVote(film,'... '),'');
  assert.equal(movieVote(film,undefined),'');
});

test('a seleção diferencia versões com o mesmo nome',()=>{
  const film=films.find(m=>m.id==='Dune|2021');
  const versions=search('dune').filter(m=>m.original==='Dune');
  assert.ok(versions.length>=2);
  for(const v of versions){
    assert.equal(search(v.value)[0].value,v.value);
    assert.equal(movieVote(film,v.value),v.year==='2021'?'1':'0');
  }
});

test('os dois desafios de cinema aceitam o formato das salas atuais',()=>{
  const db={filme:films};
  for(const [k,name] of Object.entries({ano:'eventos',lugar:'locations',ordem:'respostas',bio:'biologia',musica:'musicas'})){
    db[k]=prepare(k,read(name+'.json'));
  }
  for(const full of [false,true]){
    const {cards}=deal(db,{},full);
    const pack=JSON.stringify(cards);
    assert.ok(pack.length<=32000);
    const round=unpack({pack});
    const movies=round.filter(c=>c.kind==='filme');
    assert.equal(movies.length,2);
    assert.notEqual(movies[0].id,movies[1].id);
    for(const card of movies){
      assert.ok(typedMovie(card));
      assert.ok(full||card.pt);
      const slips={a:movieVote(card,card.original),b:movieVote(card,'palpite incorreto')};
      assert.ok(Object.values(slips).every(v=>valid('filme',v)&&/^[0-3]$/.test(v)));
      assert.deepEqual(score(card,['a','b','c'],slips).map(x=>x.points),[50,0,0]);
    }
    for(const c of round.filter(c=>['bio','musica'].includes(c.kind)))assert.equal(c.options.length,4);
    const old={...movies[0],options:['A','B','C','D'],correct:3};
    assert.equal(score(old,['a'],{a:'3'})[0].points,50);
  }
});
