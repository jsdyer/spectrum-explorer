import {$,link} from './ui.mjs';
import {receiverReadout,frequencyKHz,toMHz} from './model.mjs?v=twenty-metres';
import {amateurGuide,examples,scheduleURL} from './amateur.mjs?v=twenty-metres';

function showTwentyMetres(range,khz) {
  const plot=$('twenty-metres');
  plot.hidden=!range || khz<range.low || khz>=range.high;
  if (plot.hidden) return;
  const split=toMHz(range.split).toFixed(3);
  plot.style.setProperty('--boundary',range.splitPercent+'%');
  $('twenty-marker').style.left=100*(khz-range.low)/(range.high-range.low)+'%';
  $('twenty-edge').textContent=split;
  $('twenty-wavelength').textContent=$('wavelength').textContent;
  $('twenty-description').textContent='The amateur-satellite allocation ends at '+split+' MHz. Compare the two voice examples. The operator requirements stay the same.';
}

function showPlan(guide,khz) {
  $('plan-example').value=examples.has(khz) ? String(khz) : '';
  $('amateur-plan').hidden=!guide;
  if (!guide) return;
  const {title,tip,plan,planURL,item,low,high,qualifications,bandwidth,condition}=guide;
  $('plan-title').textContent=title;
  $('plan-tip').textContent=tip;
  $('plan-source').textContent='RAC · '+plan;
  $('plan-source').href=planURL;
  $('rule-condition').textContent=condition;
  $('two-metre-split').hidden=item!==18;
  const range=high===null ? toMHz(low)+' MHz centre' : low<1000 ? low+'–'+high+' kHz'
    : low>=1e6 ? low/1e6+'–'+high/1e6+' GHz' : toMHz(low)+'–'+toMHz(high)+' MHz';
  const limit=bandwidth ? 'Max. bandwidth '+bandwidth : 'Bandwidth unspecified in this row';
  $('rule-values').textContent=range+' · '+qualifications+' · '+limit;
  $('rule-source').textContent='RBR-4 · Schedule I, item '+item;
  $('rule-source').href=scheduleURL;
}

export function tune(band,khz,total,source,twenty){
  const state=receiverReadout(band,khz);
  $('receiver').hidden=!state;
  if(!state)return;
  $('display').textContent=state.frequency;
  $('wave-label').hidden=!state.wavelength;
  $('wave-value').textContent=state.wavelength;
  $('needle').style.left=state.position+'%';
  $('left-edge').textContent=state.low;
  $('right-edge').textContent=state.high;
  const guide=amateurGuide(khz);
  showPlan(guide,khz);
  showTwentyMetres(twenty,khz);
  $('use').textContent='ISED allocation · '+(guide && !/amateur/i.test(band.services) ? band.services : state.services);
  for(const button of document.querySelectorAll('[data-mhz]'))
    button.setAttribute('aria-pressed', String(frequencyKHz(button.dataset.mhz,'MHz')===khz));
  const follow=$('follow');
  follow.replaceChildren();
  let message;
  if(khz===145800){
    message='145.800 MHz is a direct voice downlink from the ISS during scheduled contacts. A pass alone does not mean anyone will be speaking.';
    follow.append(link('Plan an ISS pass over Surrey, BC →','https://coolcode.ca/satpasses/?site=surrey&norad=25544&view=radio&pass=high'),
      link('Check ARISS station status','https://www.ariss.org/current-status-of-iss-stations.html'));
  }else if(guide || /amateur/i.test(band.services)){
    const count=total.toLocaleString('en-CA')+(total===1?' transmitter record':' transmitter records');
    message=source+' · '+count+' across the whole allocation. These filings cannot tell you how many amateurs are on the air at '+state.frequency.replace(' ', '\u00a0')+'.';
    follow.append(link('Hear VE7SAR in Morse →','./amateur-call-signs/?q=VE7SAR#station'));
    if(khz>=3000&&khz<30000) {
      follow.append(link('Compare two coasts during a 2024 storm →','https://coolcode.ca/auroratrace/?night=2024-10-10&utc=2024-10-10T23%3A25Z&view=hour#signals'));
    }
  }else if(total){
    message='The '+source+' source has '+total.toLocaleString('en-CA')+(total===1?' transmitter record':' transmitter records')+' across this whole band. The count cannot tell you which transmitters are operating.';
    follow.append(link('Map this band by province →','#sites'));
  }else{
    message='No matching rows in the selected '+source+' source. Other services use different records, so this band could still be busy.';
    follow.append(link('See the published allocation →','#details'));
  }
  $('interpret').textContent=message;
}
