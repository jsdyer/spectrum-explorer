import {$,el} from './ui.mjs';
import {lanes,viewport,atFraction,bandPath,locate} from './model.mjs';

const fmt=n=>n.toLocaleString('en-CA',{maximumSignificantDigits:14});
const units=span=>span>=1e6?['GHz',1e6]:span>=1000?['MHz',1000]:span>=1?['kHz',1]:['Hz',.001];
const svgNode=(tag,attrs)=>{
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  return node;
};
export function spectrum(data,onPick) {
  const maximum=data.at(-1).high;
  const full=[0,maximum];
  const tracks=[['All bands',null,'#567184'],...lanes,['Licence rows',null,'#496c35']];
  const flags=data.map(b=>[true,...lanes.map(([,re])=>re.test(b.services)),Object.values(b.regions).some(([n])=>n>0)]);
  let view=full,selected=0,index=0,drag=null;
  const span=()=>view[1]-view[0];
  const scale=(x,[a,b])=>1000*(x-a)/(b-a);
  const measure=x=>{const [unit,factor]=units(x);return fmt(x/factor)+' '+unit;};
  const lookup=x=>locate(data,x,'kHz');
  function axis(id,range) {
    const [lo,hi]=range,[unit,factor]=units(hi-lo);
    $(id).replaceChildren(...[0,.25,.5,.75,1].map(t=>el('span',fmt((lo+(hi-lo)*t)/factor))));
    $(id+'-unit').textContent=unit;
  }
  function paint(id,range,overview) {
    const svg=$(id),height=overview?32:tracks.length*30;
    svg.setAttribute('viewBox','0 0 1000 '+height);
    const layers=[];
    tracks.forEach(([, ,colour],j)=>{
      if (overview && j) return;
      layers.push(svgNode('rect',{x:0,y:j*30,width:1000,height:26,fill:'#edf2f4'}));
      data.forEach((b,k)=>{
        if (!flags[k][j] || b.high<=range[0] || b.low>=range[1]) return;
        const x=scale(Math.max(b.low,range[0]),range),end=scale(Math.min(b.high,range[1]),range);
        layers.push(svgNode('rect',{x,y:j*30,width:end-x,height:26,fill:colour,opacity:(j||k%2) ? .98 : .64,stroke:'#fff','stroke-width':Math.min(.8,(end-x)*.08)}));
      });
    });
    if (overview) layers.push(svgNode('rect',{x:scale(view[0],full),y:1,width:Math.max(1,1000*span()/maximum),height:28,fill:'#ffd455','fill-opacity':.36,stroke:'#172d36','stroke-width':2}));
    else {
      const b=data[index],x=scale(Math.max(range[0],b.low),range),end=scale(Math.min(range[1],b.high),range);
      if(end>x) layers.push(svgNode('rect',{x,y:0,width:end-x,height,fill:'#ffce37','fill-opacity':.15,stroke:'#795517','stroke-width':1.4}));
    }
    const x=scale(selected,range);
    if (x>=0&&x<=1000) for(const [stroke,width] of [['white',6],['#142335',3]]) layers.push(svgNode('line',{x1:x,x2:x,y1:0,y2:height,stroke,'stroke-width':width}));
    svg.replaceChildren(...layers);
  }
  function readout(x) {
    const b=data[lookup(x)];
    if (b) $('probe').textContent=measure(x)+' · '+b.label+' · '+b.services;
  }
  function render() {
    const b=data[index];
    const narrow=span()/Math.max(1,view[1])<.00001;
    $('detail-axis').classList.toggle('precise',narrow);
    paint('overview',full,true);paint('detail',view,false);
    axis('overview-axis',full);axis('detail-axis',view);
    $('range-title').textContent=measure(view[0])+' to '+measure(view[1]);
    $('selection').textContent=measure(selected)+' · '+b.label;
    $('band-page').href=bandPath(b);
    $('band-page').textContent='Open the '+b.label+' allocation';
    $('zoom-out').disabled=span()>=maximum;
    $('zoom-in').disabled=span()<=.001001;
    $('sweep').value=String(index);
    $('sweep').setAttribute('aria-valuetext',b.label);
    $('visible-bands').replaceChildren(...data.flatMap((row,k)=>row.high>view[0]&&row.low<view[1]?[new Option(row.label,k)]:[]));
    $('visible-bands').value=String(index);
    readout(selected);
  }
  function pick(x) {
    const k=lookup(x);
    if(k>=0) onPick(x,k);
  }
  $('lanes').replaceChildren(...tracks.map(([label])=>el('span',label)));
  $('sweep').max=data.length-1;
  $('sweep').oninput=()=>pick(data[Number($('sweep').value)].low);
  $('visible-bands').onchange=()=>pick(data[Number($('visible-bands').value)].low);
  $('zoom-in').onclick=()=>{view=viewport(selected,span()/4,maximum);render();};
  $('zoom-out').onclick=()=>{view=viewport(selected,span()*4,maximum);render();};
  $('zoom-band').onclick=()=>{const b=data[index];view=viewport((b.low+b.high)/2,3*(b.high-b.low),maximum);render();};
  $('reset-range').onclick=()=>{view=full;render();};
  for(const id of ['overview','detail']) {
    const svg=$(id);
    const fraction=e=>{const box=svg.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-box.left)/box.width));};
    const range=()=>id==='overview'?full:view;
    const clear=()=>{drag=null;$('brush').hidden=true;readout(selected);};
    svg.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      svg.setPointerCapture(e.pointerId);drag={id,start:fraction(e),x:e.clientX};
    };
    svg.onpointermove=e=>{
      const t=fraction(e);
      if(drag?.id===id && Math.abs(e.clientX-drag.x)>5) {
        const mark=$('brush');svg.parentNode.append(mark);mark.hidden=false;
        mark.style.left=100*Math.min(t,drag.start)+'%';mark.style.width=100*Math.abs(t-drag.start)+'%';
      }
      readout(atFraction(range(),t));
    };
    svg.onpointerup=e=>{
      if(drag?.id!==id||!e.isPrimary)return;
      const t=fraction(e),x=atFraction(range(),t),start=atFraction(range(),drag.start);
      if(Math.abs(e.clientX-drag.x)>5) {
        view=viewport((start+x)/2,Math.abs(x-start),maximum);clear();pick((start+x)/2);
      } else {
        clear();pick(x);
      }
    };
    svg.onpointercancel=clear;
    svg.onpointerleave=()=>{if(!drag)readout(selected);};
  }
  return (x,k,focus=false)=>{
    selected=x;index=k;
    const b=data[k];
    if(focus) view=viewport((b.low+b.high)/2,3*(b.high-b.low),maximum);
    else if(x<view[0]||x>=view[1])view=viewport(x,span(),maximum);
    render();
  };
}
