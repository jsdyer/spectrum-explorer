import {letters,colors,color,rowsFor,local,downloadRows} from './model.mjs';
const $=id=>document.getElementById(id);
const money=v=>'$'+v.toLocaleString('en-CA');
const pct=(a,b)=>(100*a/b).toFixed(2)+'%';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const link=(label,href)=>{const a=el('a',label);a.href=href;return a};
const button=(label,action)=>{const b=el('button',label);b.type='button';b.onclick=action;return b};
const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
const ix={RO:812,TEL:852,VID:5769,COG:11290,SOG:4540,VF:396420,TB:32277,IR:33164};
const national=8911563543;
const canada=[-8,-8,842,720];
function start(data){
 const {bidders,areas,groups}=data;
 const params=new URLSearchParams(location.search);
 const who=$('bidder'),where=$('area'),geo=$('geo');
 who.add(new Option('All companies',''));
 for(const [key,b] of Object.entries(bidders).sort((a,b)=>a[1].short.localeCompare(b[1].short)))who.add(new Option(b.name,key));
 for(const [id,area] of Object.entries(areas).sort((a,b)=>a[1].name.localeCompare(b[1].name)))where.add(new Option(area.name+' · '+id,id));
 who.value=Object.hasOwn(bidders,params.get('bidder'))?params.get('bidder'):'';
 const largest=key=>Object.keys(areas).filter(id=>areas[id].members[key]).sort((a,b)=>areas[b].members[key].clock-areas[a].members[key].clock)[0];
 where.value=Object.hasOwn(areas,params.get('area'))?params.get('area'):largest(who.value)||'4-077';
 let zoom=params.get('zoom')==='1';
 const shapes=new Map(),ring=svg('circle');
 const choose=id=>{where.value=id;draw()};
 for(const id of ['4-077','4-152','4-051','4-136','4-010','4-170']){
  const b=button(areas[id].name,()=>choose(id));b.dataset.id=id;$('picks').append(b);
 }
 for(const [id,a] of Object.entries(areas)){
  const path=svg('path');path.setAttribute('d',a.path);path.setAttribute('fill-rule','evenodd');
  path.dataset.id=id;path.append(svg('title'));
  path.onclick=()=>choose(id);
  path.onpointerenter=()=>{$('hover').textContent=path.firstChild.textContent};
  shapes.set(id,path);geo.append(path);
 }
 geo.append(ring);
 geo.onpointerleave=()=>{$('hover').textContent=shapes.get(where.value).firstChild.textContent};
 ['No listing','$0','Under $1M','$1M–under $10M','$10M–under $100M','$100M+'].forEach((label,i)=>{
  const item=el('span'),swatch=el('i');swatch.style.background=colors[i];item.append(swatch,label);$('legend').append(item);
 });
 function map(id,key){
  $('map-title').textContent=(key?bidders[key].short:'All companies')+' · base price';
  for(const [code,path] of shapes){
   const a=areas[code],v=local(a,key,groups)?.clock??null;
   path.setAttribute('fill',color(v));
   path.firstChild.textContent=a.name+' · '+(v===null?'No listing':money(v)+' base price');
  }
  const path=shapes.get(id),b=path.getBBox(),cx=b.x+b.width/2,cy=b.y+b.height/2;
  const size=Math.min(800,Math.max(54,Math.max(b.width,b.height)*1.65));
  geo.setAttribute('viewBox',(zoom?[cx-size/2,cy-size/2,size,size]:canada).join(' '));
  ring.setAttribute('cx',cx);ring.setAttribute('cy',cy);ring.setAttribute('r',zoom?size*.032:10);
  ring.style.display=zoom&&size<250?'none':'';
  path.parentNode.insertBefore(path,ring);
  for(const p of shapes.values()){
   p.style.stroke=p===path?'white':'';
   p.style.strokeWidth=p===path?'2':'';
  }
  $('hover').textContent=path.firstChild.textContent;
  $('quick-price').textContent=path.firstChild.textContent+' ↓';
  $('zoom').setAttribute('aria-pressed',String(zoom));$('zoom').textContent=zoom?'Show Canada':'Zoom to area';
 }
 function reading(id,key){
  const a=areas[id],b=bidders[key],s=local(a,key,groups),box=$('reading');
  box.replaceChildren(el('p',id+' · '+(b?.short||'All companies'),'eyebrow'),el('h2',a.name));
  if(s){
   box.append(el('strong',money(s.clock),'amount'),el('p','Base price for '+s.won+' newly awarded '+(s.won===1?'block':'blocks')+' of 10 MHz each. Transitioned from earlier holdings · '+s.old+'.'));
   if(s.shared)box.append(el('p',money(s.extra)+' in assignment charges apply to this area alone. At least one additional charge covers multiple areas. See the group details below. A complete local price cannot be isolated.'));
   else box.append(el('p','Add '+money(s.extra)+' for frequency assignments. The combined local price was '+money(s.total)+'.'));
  }else box.append(el('p','No listing for this company in this service area in the 2021 results. Select a company below or try another area.'));
  const summary=el('div',null,'total');
  if(b){
   const total=b.clock+b.extra,big=largest(key);
   summary.append(el('h3',b.name+' across Canada'),el('strong',money(total),'amount'),el('p',money(b.clock)+' base + '+money(b.extra)+' assignment. This was '+pct(total,national)+' of the national price.'));
   if(b.clock&&big!==id)summary.append(button('Largest base price · '+areas[big].name,()=>choose(big)));
   if(ix[key]){const p=el('p');p.append(link('See related network AS'+ix[key]+' in IX Ledger →','https://coolcode.ca/ix-ledger/?network=AS'+ix[key]+'#network'));summary.append(p,el('small','Internet exchange listings use separate dates and fees.'))}
  }else{
   const [winner,r]=rowsFor(a,'')[0];
   summary.append(el('h3','Largest base price here'),el('strong',bidders[winner].short+' · '+money(r.clock)),el('p',pct(r.clock,s.clock)+' of this area’s base charges.'),button('Trace '+bidders[winner].short+' across Canada',()=>pick(winner)));
  }
  box.append(summary);
 }
 function pick(key){who.value=key;draw();$('explore').scrollIntoView();who.focus({preventScroll:true})}
 function roster(id,key){
  const area=areas[id],rows=rowsFor(area,'');
  $('roster-title').textContent='All companies in '+area.name;
  $('roster').replaceChildren();
  for(const [code,r] of rows){
   const entry=el('article'),b=button(bidders[code].name,()=>pick(key===code?'':code)),info=el('div');
   b.setAttribute('aria-pressed',String(key===code));
   const bar=el('div',null,'bar'),fill=el('i');fill.style.width=100*r.clock/rows[0][1].clock+'%';bar.append(fill);
   info.append(el('strong',money(r.clock)+' base'),bar,el('p',r.won.length+' new · '+r.old.length+' transitioned'));
   const [,ids,extra]=groups[r.group];
   if(ids.length===1)info.append(el('small',money(extra)+' assignment · '+money(r.clock+extra)+' combined'));
   else{
    const details=el('details');details.append(el('summary',money(extra)+' assignment for '+ids.length+' areas together'));
    const p=el('p','Count this charge once across the group. ');
    ids.forEach((d,i)=>p.append(i?', ':'',link(areas[d].name,'?area='+d+'&bidder='+code)));details.append(p);info.append(details);
   }
   entry.append(b,info);$('roster').append(entry);
  }
  $('blocks').replaceChildren();
  for(const [index,letter] of [...letters].entries()){
   const low=3450+index*10;
   const found=rows.find(([,r])=>r.won.includes(letter)||r.old.includes(letter));
   const code=found?.[0],won=found?.[1].won.includes(letter);
   const item=link('', '../?mhz='+(low+5)+'#spectrum');
   item.classList.toggle('new',!!won);item.classList.toggle('active',code===key);
   item.append(el('strong',letter+' · '+(code?bidders[code].short:'ISED')),el('small',low+'–'+(low+10)+' MHz'),el('small',!code?'Unassigned':won?'New':'Transitioned'));
   $('blocks').append(item);
  }
 }
 function draw(){
  const key=who.value,id=where.value;
  const q=new URLSearchParams({area:id});if(key)q.set('bidder',key);if(zoom)q.set('zoom','1');
  const url='?'+q+location.hash;history.replaceState(null,'',url);$('share').href='?'+q;
  for(const b of $('picks').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
  map(id,key);reading(id,key);roster(id,key);
 }
 who.onchange=where.onchange=draw;
 $('zoom').onclick=()=>{zoom=!zoom;draw()};
 $('download').onclick=()=>{
  const rows=downloadRows(data,who.value);
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=link('',URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'})));
  a.download='3500-mhz-'+(who.value||'all')+'-areas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 $('loading').hidden=true;$('explore').hidden=false;draw();
}
fetch('./results.json').then(r=>{if(!r.ok)throw Error('Missing results');return r.json()}).then(start).catch(()=>{
 $('explore').hidden=true;$('loading').hidden=false;$('loading').textContent='The map could not load. See national prices and source downloads below.';
});
