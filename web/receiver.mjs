import {$,link} from './ui.mjs';
import {receiverReadout,frequencyKHz,toMHz} from './model.mjs?v=band-plans';
import {amateurGuide,examples,scheduleURL} from './amateur.mjs';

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

export function tune(band,khz,total,source){
  const state=receiverReadout(band,khz);
  $('receiver').hidden=!state;
  if(!state)return;
  $('display').textContent=state.frequency;
  $('wave-value').textContent=state.wavelength;
  $('needle').style.left=state.position+'%';
  $('left-edge').textContent=state.low;
  $('right-edge').textContent=state.high;
  const guide=amateurGuide(khz);
  showPlan(guide,khz);
  $('use').textContent='ISED allocation · '+(guide && !/amateur/i.test(band.services) ? band.services : state.services);
  for(const button of document.querySelectorAll('[data-mhz]'))
    button.setAttribute('aria-pressed', String(frequencyKHz(button.dataset.mhz,'MHz')===khz));
  const follow=$('follow');
  follow.replaceChildren();
  let message;
  if(khz===145800){
    message='145.800 MHz is a direct voice downlink from the ISS during scheduled contacts. A pass alone does not mean anyone will be speaking.';
    follow.append(link('Plan an ISS pass over Surrey, BC →','https://coolcode.ca/satpasses/?site=surrey&norad=25544&view=radio'),
      link('Check ARISS station status','https://www.ariss.org/current-status-of-iss-stations.html'));
  }else if(guide || /amateur/i.test(band.services)){
    message='Transmitter records show filings across the whole allocation. They cannot confirm activity or your authority to transmit.';
    follow.append(link('Find Canadian club calls →','./amateur-call-signs/'));
    if(khz>=3000&&khz<30000) {
      message+=' Geomagnetic storms can affect HF propagation.';
      follow.append(link('Compare two coasts during a 2024 storm →','https://coolcode.ca/auroratrace/?night=2024-10-10&utc=2024-10-10T23%3A25Z#signals'));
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
