import {$,link} from './ui.mjs';
import {receiverReadout} from './model.mjs?v=receiver';
export function tune(band,khz,total){
  const state=receiverReadout(band,khz);
  $('receiver').hidden=!state;
  if(!state)return;
  $('display').textContent=state.frequency;
  $('wave-value').textContent=state.wavelength;
  $('needle').style.left=state.position+'%';
  $('left-edge').textContent=state.low;
  $('right-edge').textContent=state.high;
  $('use').textContent=state.services;
  for(const button of document.querySelectorAll('[data-mhz]'))
    button.setAttribute('aria-pressed', String(Number(button.dataset.mhz)*1000===khz));
  const follow=$('follow');
  follow.replaceChildren();
  let message;
  if(khz===145800){
    message='145.800 MHz is a direct voice downlink from the ISS during scheduled contacts. A pass alone does not mean anyone will be speaking.';
    follow.append(link('Plan an ISS pass over Surrey, BC →','https://coolcode.ca/satpasses/?site=surrey&norad=25544&view=radio'),
      link('Check ARISS station status','https://www.ariss.org/current-status-of-iss-stations.html'));
  }else if(/amateur/i.test(band.services)){
    message='This band includes amateur radio. An allocation tells you what services are listed here. It cannot tell you who is on the air.';
    follow.append(link('Look up Canadian club calls →','./amateur-call-signs/'));
    if(khz>=3000&&khz<30000) {
      message+=' Geomagnetic storms can affect HF propagation.';
      follow.append(link('Compare two coasts during a 2024 storm →','https://coolcode.ca/auroratrace/?night=2024-10-10&utc=2024-10-10T23%3A25Z#signals'));
    }
  }else if(total){
    message='The terrestrial file has '+total.toLocaleString('en-CA')+(total===1?' transmitter record':' transmitter records')+' across this whole band. The count cannot tell you which transmitters are operating.';
    follow.append(link('Map this band by province →','#sites'));
  }else{
    message='No matching rows in the terrestrial licence file. Other services use different records, so this band could still be busy.';
    if(khz>=88000&&khz<108000)message+=' This file does not list FM broadcast stations.';
    follow.append(link('See the published allocation →','#details'));
  }
  $('interpret').textContent=message;
}
