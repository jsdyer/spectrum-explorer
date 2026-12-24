import {$,el,num,load,select,fail,link} from './ui.mjs';
import {mapURL,cityPreset,dialFrequency,stepFrequency} from "./tuning.mjs";
import {receiverReadout,frequencyKHz,toMHz,locate,matching,radioRange,twentyMetres,counts,bandPath,atlasURL,cityAtlasURL,cityExamples,sourceLabels,sourceRegions,sourceTotal,hasRecords,chooseSource} from './model.mjs?v=twenty-metres';
import {tune} from './receiver.mjs?v=twenty-metres';
import {examples} from './amateur.mjs?v=twenty-metres';
import {spectrum} from './spectrum.mjs?v=twenty-metres';
import {initRink} from './rink.mjs';
let display,focusBand=true,updateRinkLink;
const regions={BC:'British Columbia',NS:'Nova Scotia',AB:'Alberta',SK:'Saskatchewan',MB:'Manitoba',ON:'Ontario',QC:'Québec',NB:'New Brunswick',PE:'Prince Edward Island',NL:'Newfoundland and Labrador',YT:'Yukon',NT:'Northwest Territories',NU:'Nunavut'};
let data=[],i=0,region='BC',shapes={};
let selectedKHz,twenty;
let activeKind='terrestrial',sourceDates={};
const frequencyFormat = new Intl.NumberFormat('en-CA', {maximumSignificantDigits:15});

function selectBandStart(index) {
  i=index;
  selectedKHz=data[i].low;
  $('unit').value='MHz';
  $('freq').value=toMHz(selectedKHz);
}

function showWavelength() {
  const hz=selectedKHz*1000;
  if (!hz) {
    $('wavelength').textContent='A finite wavelength requires a frequency above 0 Hz.';
    return;
  }
  const metres=299792458/hz;
  if (!Number.isFinite(metres)) {
    $('wavelength').textContent='The wavelength exceeds the numeric range for this frequency.';
    return;
  }
  const unit=metres < .01 ? 'mm' : 'm';
  const length=unit==='mm' ? metres*1000 : metres;
  const display=length >= 1e12 ? length.toExponential(3) :
    length.toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});
  $('wavelength').textContent='299,792,458 m/s ÷ '+frequencyFormat.format(hz)+' Hz ≈ '+display+' '+unit;
}
function resetCopy() {
  $('copy-status').textContent='';
  $('copy-url').hidden=true;
  $('copy-url').value='';
}
async function copyFrequency(){
  const url=$('share').href;
  resetCopy();
  try {
    await navigator.clipboard.writeText(url);
    if ($('share').href===url) $('copy-status').textContent='Link copied';
  } catch {
    // Permissions and embedded browsers can prevent direct clipboard use.
    if ($('share').href!==url) return;
    $('copy-status').textContent='Copy the selected link below.';
    const fallback=$('copy-url');
    fallback.hidden=false;
    fallback.value=url;
    fallback.select();
  }
}
let memory=null;
const initial=new URLSearchParams(location.search);
const format=value=>value.toLocaleString('en-CA',{maximumSignificantDigits:10});

function recordCount(n){
  return num(n)+(n===1?' transmitter record':' transmitter records');
}

function comparisonCard(name,khz,kind){
  const band=data[locate(data,khz,'kHz')],state=receiverReadout(band,khz);
  const n=sourceRegions(band,kind)[region]?.[0] || 0;
  const card=el('div');
  card.append(el('strong',name+' · '+state.frequency),
    el('p',state.wavelength || 'No finite wavelength'),
    link(state.low+' – '+state.high,bandPath(band)),el('p',state.services || band.services),
    el('p',region+' · '+recordCount(n)+' across the band'),
    el('small',sourceLabels[kind]+' · '+sourceDates[kind]));
  return card;
}

function showComparison() {
  const same=memory===selectedKHz;
  $('memory').hidden=memory===null;
  $('pin').textContent=memory===null?'Compare':'A / B ↓';
  $('pin').title=memory===null?'Keep this frequency and compare it with the next one':'See both frequencies';
  if (memory===null) return;
  $('swap').disabled=same;
  const pinnedIndex=locate(data,memory,'kHz');
  const pinnedKind=chooseSource(data[pinnedIndex],$('record-source').value);
  $('pair-readings').replaceChildren(comparisonCard('A',memory,pinnedKind),comparisonCard('B',selectedKHz,activeKind));
  $('different-sources').hidden=pinnedKind===activeKind;
  const delta=Math.abs(selectedKHz-memory);
  const spacing=delta>=1000?format(toMHz(delta))+' MHz':delta>=1?format(delta)+' kHz':format(delta*1000)+' Hz';
  $('difference').textContent=same?'A is set. Tune a second frequency above to compare it here.':
    spacing+' apart · '+(pinnedIndex===i?'Same Canadian allocation':'Different Canadian allocations');
}

function tuneTo(khz){
  if(khz===null) return;
  const unit=$('unit').value;
  $('freq').value=unit==='kHz'?khz:unit==='GHz'?toMHz(toMHz(khz)):toMHz(khz);
  findBand();
}

function updateDial(band,records){
  const read=receiverReadout(band,selectedKHz);
  $('dial').value=Math.round(read.position*10);
  $('dial').setAttribute('aria-valuetext',read.frequency);
  $('dial-region').value=region;
  const preset=cityPreset(initial,region);
  const url=mapURL(region,band,activeKind,selectedKHz,preset);
  $('companion').href=$('map-band').href=url;
  $('companion').title='Map the '+band.label+' band in '+regions[region];
  $('map-band').textContent=preset?'Map near '+cityExamplesName(preset.city)+' →':'Open Atlas →';
  $('dial-source').textContent=region+' · '+recordCount(records)+' across this band · '+sourceLabels[activeKind];
  if (!$('step').dataset.manual)
    $('step').value=selectedKHz>=1e6?'1000':selectedKHz>=30000?'25':selectedKHz>=1000?'1':'.1';
  const step=Number($('step').value);
  $('decrement').disabled=stepFrequency(selectedKHz,-step,data.at(-1).high)===null;
  $('increment').disabled=stepFrequency(selectedKHz,step,data.at(-1).high)===null;
  showComparison();
}

function cityExamplesName(city){
  return city===cityExamples[region][0]?cityExamples[region][1]:city[0].toUpperCase()+city.slice(1);
}

function setupDial(){
  $('step').onchange=()=>{$('step').dataset.manual='true'; draw();};
  $('increment').onclick=()=>tuneTo(stepFrequency(selectedKHz,Number($('step').value),data.at(-1).high));
  $('decrement').onclick=()=>tuneTo(stepFrequency(selectedKHz,-Number($('step').value),data.at(-1).high));
  $('dial').oninput=()=>{
    const khz=dialFrequency(data[i],Number($('dial').value));
    selectedKHz=khz;
    $('unit').value=khz>=1000?'MHz':'kHz';
    $('freq').value=khz>=1000?toMHz(khz):khz;
    if($('notice').classList.contains('problem')){
      $('notice').classList.remove('problem');
      $('notice').textContent='';
    }
    draw();
  };
  $('dial-region').onchange=()=>{
    $('atlas-province').value=$('dial-region').value;
    $('atlas-province').dispatchEvent(new Event('change'));
  };
  $('pin').onclick=()=>{
    if(memory===null) {memory=selectedKHz;draw();}
    $('memory').scrollIntoView({block:'nearest'});
  };
  $('swap').onclick=()=>{
    const previous=memory;
    memory=selectedKHz;
    tuneTo(previous);
  };
  $('clear-memory').onclick=()=>{memory=null;draw();$('pin').focus();};
}

function showRegion(rows,chosen) {
  const band=data[i], total=rows.reduce((sum,r)=>sum+r[1],0), n=chosen[1];
  const share=total ? 100*n/total : 0;
  $('sites-title').textContent=frequencyFormat.format(toMHz(selectedKHz))+' MHz falls in the '+band.label.replace(' - ','–')+' band';
  $('allocation-summary').textContent='Canadian allocation · '+band.services;
  $('atlas-province').value=region;
  $('atlas-count').textContent=num(n)+(n===1?' transmitter record at ':' transmitter records at ')+num(chosen[2])+(chosen[2]===1?' reported location in ':' reported locations in ')+regions[region];
  $('atlas-fill').style.width=share+'%';
  const pct=share>0 && share<.1 ? 'Under 0.1%' : share.toLocaleString('en-CA',{maximumFractionDigits:1})+'%';
  $('atlas-share').textContent=total ? pct+' of '+num(total)+' Canadian '+sourceLabels[activeKind]+' records in this band.' :
    'No matching records in this source edition. Other sources may list records.';
  $('atlas-open').href=atlasURL(region,band,activeKind)+'#compare';
  $('atlas-open').textContent='Map '+regions[region]+' in Spectrum Atlas →';
  $('atlas-city').href=cityAtlasURL(region,band,activeKind);
  $('atlas-city').textContent='Map sites within 25 km of '+cityExamples[region][1];
  $('atlas-plan').hidden=$('amateur-plan').hidden;
  resetCopy();
  $('share').href='?mhz='+encodeURIComponent(toMHz(selectedKHz))+(region==='BC'?'':'&province='+region)+($('record-source').value==='auto'?'':'&kind='+activeKind)+($('amateur-plan').hidden?'':'#lookup');
  updateDial(band,n);
  const shareLink=new URL($('share').href);
  if(memory!==null){
    shareLink.searchParams.set('compare',toMHz(memory));
    shareLink.hash='memory';
  }
  const preset=cityPreset(initial,region);
  if(preset){
    shareLink.searchParams.set('city',preset.city);
    shareLink.searchParams.set('km',preset.km);
  }
  $('share').href=shareLink.search+shareLink.hash;
  $('share').textContent=memory===null?'Link to this frequency':'Link to this comparison';
  $('sites').hidden=false;
}

function mapSelection(rows,metric){
  const map=$('map');
  map.setAttribute('viewBox','0 0 '+shapes.width+' '+shapes.height);
  const info=()=>{
    $('atlas-region').href=atlasURL(region,data[i],activeKind);
    $('atlas-region').textContent='Inspect individual records in '+regions[region]+' for '+data[i].label+' in Spectrum Atlas';
    $('region-page').href='./bands/regions/'+region.toLowerCase()+'/';
    $('region-page').textContent='Compare all bands in '+regions[region];
    const chosen=rows.find(r=>r[0]===region);
    showRegion(rows,chosen);
    $('mapDetail').textContent=regions[region]+' · '+num(chosen[1])+' transmitter records · '+num(chosen[2])+' distinct coordinates';
    for(const node of map.querySelectorAll('path'))node.setAttribute('aria-pressed',String(node.dataset.region===region));
  };
  $('atlas-province').onchange=e=>{region=e.target.value;info();};
  const features=rows.map(([k,n,c])=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path'),title=document.createElementNS('http://www.w3.org/2000/svg','title');
    const v=metric?c:n, fraction=Math.sqrt(v/Math.max(1,rows[0][1+metric]));
    path.setAttribute('d',shapes.paths[k]);path.setAttribute('fill',v?'hsl(182 41% '+(88-61*fraction)+'%)':'#f3f2eb');path.setAttribute('fill-rule','evenodd');
    path.setAttribute('role','button');path.setAttribute('tabindex','0');path.dataset.region=k;
    title.textContent=regions[k]+' · '+num(n)+' TX rows · '+num(c)+' coordinates';path.setAttribute('aria-label',title.textContent);path.append(title);
    path.onclick=()=>{region=k;info();};
    path.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();region=k;info();}};return path;
  });map.replaceChildren(...features);info();
}
function populate(searchChanged=false){
  $('notice').classList.remove('problem');
  const found=matching(data,$('query').value).filter(n=>!$('record-filter').checked||hasRecords(data[n]));select('bands',found.map(n=>[String(n),data[n].label]));
  if(!found.length){$('notice').classList.add('problem');$('notice').textContent='No bands match these filters. The last selected band is displayed below.';return;}
  const range=radioRange($('query').value);
  const summary=num(found.length)+(found.length===1?' matching band':' matching bands');
  $('notice').textContent=range ? range.label+' · '+summary+'. Counts cover each entire allocation.' :
    ($('query').value.trim()||$('record-filter').checked) ? summary : '';
  const example=range && locate(data,range.example,'kHz');
  if(searchChanged && range && found.includes(example)){
    i=example;selectedKHz=range.example;focusBand=true;
    if (range.broadcast) setBroadcastSource(data[i]);
    $('unit').value=selectedKHz<1000?'kHz':'MHz';
    $('freq').value=selectedKHz<1000?selectedKHz:toMHz(selectedKHz);
  }else if(!found.includes(i))selectBandStart(found[0]);
  $('bands').value=i;draw();
}
function setBroadcastSource(band){
  $('record-source').value=chooseSource(band)==='broadcast'?'auto':'broadcast';
}
function choose(newIndex){
  selectBandStart(newIndex);$('query').value='';$('record-filter').checked=false;populate();
}
function draw(){
  display(selectedKHz,i,focusBand);
  focusBand=false;
  $('details-link').href=bandPath(data[i]);
  $('band-width').textContent='Band width · '+frequencyFormat.format(data[i].high-data[i].low)+' kHz';
  showWavelength();
  updateRinkLink?.(selectedKHz);
  const b=data[i];$('band').textContent=b.label;$('services').replaceChildren(...b.services.split(';').map(s=>el('li',s.trim())));
  activeKind=chooseSource(b,$('record-source').value);
  const metric=Number($('scale').value),rows=counts({...b,regions:sourceRegions(b,activeKind)},regions,metric);
  $('active-source').textContent=sourceLabels[activeKind]+' · ISED extract '+sourceDates[activeKind];
  $('source-breakdown').replaceChildren(...Object.entries(sourceLabels).map(([kind,label])=>{
    const tr=el('tr'),td=el('td'),button=el('button',label);
    button.type='button';button.setAttribute('aria-pressed',String(kind===activeKind));
    button.onclick=()=>{$('record-source').value=kind;draw();};
    td.append(button);tr.append(td,el('td',num(sourceTotal(b,kind))),el('td',sourceDates[kind]));return tr;
  }));
  const total=rows.reduce((a,r)=>a+r[1],0);
  tune(b,selectedKHz,total,sourceLabels[activeKind],twenty);
  if(!total && hasRecords(b)){
    const other=chooseSource(b), count=sourceTotal(b,other);
    const switchSource=el('button','Show '+num(count)+' '+(count===1?'record':'records')+' in '+sourceLabels[other]+' for this band');
    switchSource.type='button';
    switchSource.onclick=()=>{$('record-source').value=other;draw();$('record-source').focus();};
    $('follow').prepend(switchSource);
  }
  $('selection-count').textContent=num(total)+' '+sourceLabels[activeKind]+' transmitter rows across the whole selected band. '+(total?'Open the allocation for regional counts.':'Other services may still use this band.');
  const mhz=toMHz(selectedKHz);
  const range=twenty && selectedKHz>=twenty.low && selectedKHz<twenty.high
    ? toMHz(b.low).toFixed(3)+'–'+toMHz(b.high).toFixed(3)+' MHz' : b.label;
  $('reading').textContent=mhz+' MHz falls in the '+range+' band.';
  $('copy').hidden=$('share').hidden=false;
  $('tx').textContent=num(total)+(total===1?' record':' records');
  $('count-note').textContent=total
    ? 'The map counts every row whose transmit centre frequency falls anywhere in this band. This summary cannot give a count at exactly '+mhz+' MHz.'
    : 'No matching transmitter rows appear in this selected source. Switch sources below; a zero does not establish that the band is unused.';
  $('site-count').textContent=num(rows.reduce((a,r)=>a+r[2],0))+' distinct coordinate pairs, summed across provinces and territories';
  mapSelection(rows,metric);
  $('rows').replaceChildren(...rows.map(([k,n,c])=>{
    const tr=el('tr'),name=el('td',regions[k]),bar=el('span',undefined,'bar');
    bar.style.width=100*(metric?c:n)/Math.max(1,rows[0][1+metric])+'%';name.replaceChildren(link(regions[k],'./bands/regions/'+k.toLowerCase()+'/'),bar);const records=el('td',num(n));
    if(n) {
      const open=link('View records',atlasURL(k,b,activeKind));
      open.setAttribute('aria-label','View records for '+regions[k]+' in Spectrum Atlas');
      records.append(el('br'),open);
    }
    tr.append(name,records,el('td',num(c)));return tr;
  }));
  $('lower').disabled=i<=0;$('higher').disabled=i>=data.length-1;
}
function findBand(){
  const n=locate(data,$('freq').value,$('unit').value);
  if(n<0){$('notice').classList.add('problem');$('notice').textContent='Enter a frequency from 0 kHz up to, but excluding, '+frequencyFormat.format(data.at(-1).high/1e6)+' GHz. The previous results are unchanged.';return;}
  focusBand=true;i=n;selectedKHz=frequencyKHz($('freq').value,$('unit').value);
  $('query').value='';$('record-filter').checked=false;populate();
}
function revealResult(){
  const receiver=$('receiver');
  if (matchMedia('(max-width:820px)').matches && receiver.getBoundingClientRect().top<0)
    receiver.scrollIntoView({block:'start'});
}
async function start(){
 const [bands,s,geometry,auth]=await Promise.all([load('bands'),load('status'),load('regions'),load('authorizations')]);data=bands;shapes=geometry;
 if(auth.edges.length!==data.length||data.some((b,i)=>auth.edges[i][0]!==b.low||auth.edges[i][1]!==b.high))throw new Error('Authorization edition does not match allocations');
 sourceDates.terrestrial=s.edition;
 for(const [kind,source] of Object.entries(auth.sources))sourceDates[kind]=source.report.extractDate;
 data.forEach((band,i)=>{band.authorizations=Object.fromEntries(Object.entries(auth.sources).map(([kind,source])=>[kind,source.bands[i]]));});
 twenty=twentyMetres(data);
 $('copy').onclick=copyFrequency;
 select('record-source',[['auto','Automatic (first with rows)'],...Object.entries(sourceLabels)]);
 $('record-source').onchange=draw;
 display=spectrum(data,(x,k)=>{
   i=k;selectedKHz=x;
   $('unit').value='MHz';$('freq').value=toMHz(x);
   $('query').value='';$('record-filter').checked=false;populate();
 });
 $('spectrum').hidden=false;
 $('status').textContent=s.table+' allocation table · '+num(s.count)+' bands · Site extract '+s.edition+' · Checked '+s.retrieved+' UTC';
 if (s.table_url) $('allocation-file').href=s.table_url;
 const excluded=Object.values(s.skipped).reduce((sum,count)=>sum+count,0);
 const reasons=Object.entries(s.skipped).map(([reason,n])=>num(n)+' '+reason).join(', ');
 const recovered=s.recovered_width?' This includes '+num(s.recovered_width)+' rows with extra quotation marks in location or antenna text. Each had 61 fields after repair and passed the checks on key values.':'';
 $('skips').textContent='Of '+num(s.source_rows??s.assignment_count+excluded)+' rows in the source file, '+num(s.assignment_count)+' contributed to the transmitter totals.'+recovered+
   (excluded?' We excluded '+num(excluded)+' rows ('+reasons+').':'')+' Coordinate counts use distinct published pairs within each band and province or territory. ';
 $('skips').append(link('Terrestrial import totals (JSON)','./data/status.json'),document.createTextNode(' · '),link('Authorization editions, exclusions and counts (JSON)','./data/authorizations.json'));
 $('coverage').textContent='Together, the seven ISED source files have mapped transmitter rows in '+num(data.filter(hasRecords).length)+' of the '+num(data.length)+' Canadian allocation bands. Use the checkbox above to browse those bands.';
 $('record-filter').onchange=()=>populate();
 $('example-frequency').hidden=false;
 select('plan-example', [['','Choose a frequency'], ...Array.from(examples,([khz,[name]])=>[String(khz),toMHz(khz)+' · '+name.replace('national ','')])]);
 $('plan-example').options[0].disabled=true;
 $('plan-example').onchange=event=>{
   if (!event.target.value) return;
   $('unit').value='MHz';
   $('freq').value=toMHz(event.target.value);
   findBand();
   revealResult();
 };
 $('plan-picker').hidden=false;
 for(const button of document.querySelectorAll('[data-mhz]')) button.onclick=()=>{
   // A named broadcast preset must not inherit an unrelated dataset.
   if(button.dataset.radio) setBroadcastSource(data[locate(data,button.dataset.mhz,'MHz')]);
   const khz=frequencyKHz(button.dataset.mhz,'MHz');
   $('unit').value=khz<1000?'kHz':'MHz';
   $('freq').value=khz<1000?khz:button.dataset.mhz;
   findBand();
   revealResult();
 };
 const pending=()=>{resetCopy();$('rink-reverse').hidden=$('copy').hidden=$('share').hidden=true;$('notice').classList.add('problem');$('notice').textContent='Select Find band to update the results below.';};
 $('freq').oninput=pending;$('unit').onchange=pending;
 $('query').oninput=()=>populate(true);$('find').onclick=findBand;$('freq').onkeydown=e=>{if(e.key==='Enter')findBand();};
 $('bands').onchange=()=>{selectBandStart(Number($('bands').value));draw();};$('scale').onchange=draw;
 $('lower').onclick=()=>choose(i-1);$('higher').onclick=()=>choose(i+1);
 select('atlas-province',Object.entries(regions).sort((a,b)=>a[1].localeCompare(b[1])));
 select('dial-region',Object.entries(regions).sort((a,b)=>a[1].localeCompare(b[1])));
 setupDial();
 const params=initial;
 const compare=params.get('compare');
 if(params.getAll('compare').length===1 && locate(data,compare,'MHz')>=0)memory=frequencyKHz(compare,'MHz');
 if(Object.hasOwn(sourceLabels,params.get('kind')))$('record-source').value=params.get('kind');
 const province=params.get('province')?.toUpperCase();
 if(Object.hasOwn(regions,province))region=province;
 const linkedMHz = params.get('mhz');
 let badLink=false;
 if (linkedMHz !== null) {
   const frequency = $('freq');
   $('unit').value = 'MHz';
   frequency.value = linkedMHz.trim();
   if (locate(data, frequency.value, 'MHz') < 0) { badLink=true; frequency.value = frequency.defaultValue; }
 }
 updateRinkLink=initRink(data,s.table,linkedMHz===null?null:frequencyKHz(linkedMHz,'MHz'),khz=>{
   $('unit').value=khz<1000?'kHz':'MHz';
   const band=data[locate(data,khz,'kHz')];
   if(khz===590 || khz===99100) setBroadcastSource(band);
   else $('record-source').value='auto';
   tuneTo(khz);
 });
 findBand();
 if(badLink) {
   $('notice').textContent='The linked frequency was invalid. Showing the 3550 MHz example.';
   $('notice').classList.add('problem');
 }
 if (['#rink','#lookup','#spectrum','#sites','#regional-map','#details','#memory'].includes(location.hash)) $(location.hash.slice(1)).scrollIntoView();
}
start().catch(fail);
