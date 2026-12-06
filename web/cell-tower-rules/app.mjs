import {notice,fees,homes} from './model.mjs';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const cash=n=>'$'+n.toLocaleString('en-CA');
const buttons=document.querySelectorAll('.presets button');
for(const key of ['height','shared']){
 const el=$(key),val=params.get(key);
 if(val!==null&&/^\d+$/.test(val)&&Number(val)>=+el.min&&Number(val)<=+el.max)el.value=val;
 el.oninput=render;
}
for(const b of buttons)b.onclick=()=>{$('height').value=parseInt(b.textContent,10);render()};
function render(){
 const h=+$('height').value,n=+$('shared').value;
 const {radius,paper,inside}=notice(h);
 for(const b of buttons)b.setAttribute('aria-pressed',String(parseInt(b.textContent,10)===h));
 $('metres').textContent=h+' m';
 $('height').setAttribute('aria-valuetext',h+' metres');
 $('mast').setAttribute('transform','translate(0 '+(160-160*h/60)+') scale(1 '+h/60+')');
 $('zone').setAttribute('width',2*radius);
 $('edge').setAttribute('d','M'+(60+2*radius)+' 6v154');
 [...$('homes').children].forEach((g,i)=>{
  g.style.color=inside[i]?'#93fbe1':'#aebfcc';
  g.lastElementChild.textContent=inside[i]?'Inside':'Outside';
 });
 $('radius').textContent=h+' m × 3 = '+radius+' m';
 $('homesText').textContent='Within the minimum distance · '+(homes.filter((_,i)=>inside[i]).map(d=>d+' m').join(', ')||'None of these homes');
 $('paper').textContent=paper?'Add a newspaper notice, or an effective alternative where there is no local paper.':'Below the newspaper threshold. Direct notice still applies.';
 const {fresh,total,difference}=fees(n);
 $('sites').replaceChildren(...Array.from({length:10},(_,i)=>{
  const el=document.createElement('span');el.className=i<fresh?'fresh':'';el.textContent=i<fresh?'A':'C';return el;
 }));
 $('mix').textContent=fresh+' new × $3,103 + '+n+' shared × $118';
 $('total').textContent=cash(total);
 $('difference').textContent=cash(difference)+' below the all-new application total.';
 const url=new URL(location.href);
 url.search=new URLSearchParams({height:h,shared:n});url.hash='';
 $('share').href=url;
}
render();
for(const key of ['street','portfolio','share'])$(key).hidden=false;
$('review').hidden=new Date().getUTCFullYear()<=2026;
