import {$,el} from '../ui.mjs';
import {prettyDate,event,validRange,selectRows,dateOK} from './radio.mjs?v=cw2';
import {player} from './player.mjs?v=cw2';
const CLUB='Sponsored club', EVENT='Special event', size=25;
const format=n=>n.toLocaleString('en-CA');
const describe=r=>event(r)
  ? (validRange(r)?prettyDate(r[5])+' – '+prettyDate(r[6]):'Conflicting ISED dates · '+r[5]+' to '+r[6])
  : [r[3],r[4]].filter(Boolean).join(', ')||'Club location unavailable';

async function start(){
  const response=await fetch(new URL('./records.json',import.meta.url));
  if(!response.ok)throw new Error('Source capture unavailable');
  const data=await response.json(),query=$('query'),facet=$('facet'),on=$('on'),audio=player();
  // One ISED city contains an incomplete HTML apostrophe escape. Leave the extract intact.
  for (const r of data.rows) r[3]=r[3].replace(/&#x27;?\s+(?=s\b)/gi,"'");
  const params=new URLSearchParams(location.search);
  let found=[],page=0, current=null;
  facet.add(new Option('Sponsored clubs',CLUB));
  facet.add(new Option('Special events',EVENT));
  $('events').textContent='Events on '+prettyDate(data.checked);
  $('headings').replaceChildren(...['Call sign or prefix','Club or event','City or event dates'].map(s=>el('th',s)));
  $('filters').hidden=$('quick').hidden=false;
  function setCard(r){
    current=r;
    $('station').hidden=!r;
    if(!r){audio.stop();return;}
    $('call').textContent=r[0];
    $('kind').textContent=event(r)?'Special event · Call or prefix':'Sponsored club';
    $('name').textContent=r[2];
    $('beacon').hidden=!(r[0]==='VE7SAR'&&r[1]===CLUB&&r[3].toUpperCase()==='SURREY'&&r[4]==='BC');
    $('place').textContent=describe(r);
    $('near').hidden=!r[3]||event(r);
    $('near').textContent='Clubs in '+r[3];
    $('near').onclick=()=>reset([r[3],r[4]].join(' '),CLUB);
    const link=new URLSearchParams({q:r[0],facet:r[1]});
    if(event(r) && validRange(r))link.set('on',r[5]);
    $('permalink').href='?'+link+'#station';
    audio.select(r[0]);
  }
  function draw(){
    const body=$('rows');body.replaceChildren();
    for(const r of found.slice(page*size,(page+1)*size)){
      const tr=el('tr'), button=el('button',r[0]), first=el('td'), name=el('td',r[2]),place=el('td',describe(r));
      button.type='button';
      button.setAttribute('aria-label','Show '+r[0]+' in Morse code');
      if(r===current)tr.className='picked';
      button.onclick=()=>{
        setCard(r);
        for(const other of body.rows)other.classList.toggle('picked',other===tr);
        $('station').scrollIntoView({block:'nearest'});
        ($('sound-controls').hidden?$('call'):$('listen')).focus({preventScroll:true});
      };
      first.append(button,el('small',event(r)?'Event':'Club'));
      tr.append(first,name,place);body.append(tr);
    }
    $('status').textContent=found.length
      ?format(found.length)+(found.length===1?' match':' matches · '+(page*size+1)+'–'+Math.min((page+1)*size,found.length))+' · Choose a call to see its Morse code.'
      :'No matches. Try a shorter name or clear your filters. Personal calls are excluded.';
    $('prev').disabled=(page===0);$('next').disabled=((page+1)*size>=found.length);
    $('prev').parentElement.hidden=found.length<=size;
    body.closest('table').hidden=!found.length;
  }
  function search(){
    const q=query.value.trim();
    $('when').hidden=facet.value!==EVENT;
    if(facet.value!==EVENT)on.value='';
    found=selectRows(data.rows,q,facet.value,on.value);
    page=0;
    const example=!q&&!facet.value&&found.find(r=>r[0]==='VE7SAR');
    setCard(example||found[0]);
    draw();
    if(example)$('kind').textContent='Try this club · Surrey, BC';
  }
  function reset(q='',type='',date=''){
    query.value=q;
    facet.value=type;
    on.value=date;
    changed();
  }
  function pageBy(delta){
    page+=delta;setCard(found[page*size]);draw();
    $('status').scrollIntoView({block:'start'});
    $('rows').querySelector('button')?.focus({preventScroll:true});
  }
  $('filters').onsubmit=e=>{
    e.preventDefault();search();
    const request=new URLSearchParams();
    if(query.value.trim())request.set('q',query.value.trim());
    if(facet.value)request.set('facet',facet.value);
    if(on.value)request.set('on',on.value);
    history.replaceState(null,'',location.pathname+(request.size?'?'+request:''));
  };
  function changed(){
    if(location.search||location.hash==='#station')history.replaceState(null,'',location.pathname);
    search();
  }
  query.oninput=facet.onchange=on.onchange=changed;
  $('clear').onclick=()=>{reset();query.focus();};
  $('example').onclick=()=>reset('VE7SAR',CLUB);
  $('surrey').onclick=()=>reset('Surrey BC',CLUB);
  $('events').onclick=()=>reset('',EVENT,data.checked);
  $('surprise').onclick=()=>{
    const row=data.rows[Math.floor(Math.random()*data.rows.length)];
    reset(row[0],row[1],validRange(row)?row[5]:'');
    setCard(row);draw();
  };
  $('prev').onclick=()=>pageBy(-1);$('next').onclick=()=>pageBy(1);
  const kind=params.get('facet')||'',date=params.get('on')||'';
  if((kind && ![CLUB,EVENT].includes(kind)) || (date&&(!dateOK(date)||kind===CLUB))){
    $('status').textContent='This link has an unknown record type or date. Clear filters to start over.';
    $('rows').replaceChildren();
    return;
  }
  query.value=params.get('q')||'';
  facet.value=date?EVENT:kind;
  on.value=date;
  search();
  // A fragment can be resolved before the records arrive and reveal this card.
  if(location.hash==='#station'&&current)$('station').scrollIntoView();
}
start().catch(()=>{$('status').textContent='Could not load the index. Showing a saved example. Reload or check the ISED downloads below.';});
