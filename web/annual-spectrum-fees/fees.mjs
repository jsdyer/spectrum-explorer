import {estimate,schedules} from './model.mjs';
const $ = id => document.getElementById(id);
const money = n => '$'+n.toLocaleString('en-CA',{minimumFractionDigits:Math.abs(n-Math.round(n))>0.001?2:0,maximumFractionDigits:2});
const count = n => n.toLocaleString('en-CA');
const inputs = ['mhz','people','other'].map($);
const now = new Date().toLocaleDateString('sv-SE',{timeZone:'America/Toronto'});
const year = Number(now.slice(0,4)) - Number(now.slice(5,7)<'04');
const latest = Math.max(...Object.keys(schedules));
$('year').value = String(Object.hasOwn(schedules,year) ? year : latest);
$('expired').hidden = year <= latest;
function draw(){
  const valid = inputs.every(input=>input.validity.valid);
  $('error').hidden = valid;
  $('results').hidden = !valid;
  document.querySelectorAll('[data-example]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.example===inputs.map(i=>i.value).join(',')));
  });
  if(!valid) return;
  const y = $('year').value;
  const v = estimate(y,...inputs.map(i=>i.valueAsNumber));
  $('amount').textContent = money(v.fee);
  $('alone').textContent = money(v.alone);
  $('difference').textContent = v.fee===v.alone ? 'Both scenarios cost the same.' :
    money(v.fee-v.alone)+' more for the same licence.';
  $('math').textContent = count(v.units)+' MHz-pop on this licence × $'+v.rate.toFixed(8)+' per MHz-pop = '+money(v.raw)+'. '+
    (v.raw<v.minimum?'The ':'This clears the ')+money(v.minimum)+' annual minimum'+(v.raw<v.minimum?' applies.':'.');
  $('total').textContent = count(v.total)+' MHz-pop across the group';
  $('blend').textContent = money(v.sum)+' across the tiers ÷ '+count(v.total)+' MHz-pop gives the group rate of $'+v.rate.toFixed(8)+' per MHz-pop. Each licence then gets its own minimum check.';
  for(const [i,row] of [...$('tiers').children].entries()){
    row.querySelector('small').textContent = money(schedules[y].rates[i]/100)+' per million MHz-pop';
    row.querySelector('span').textContent = count(v.portions[i])+' MHz-pop';
    row.querySelector('strong').textContent = money(v.charges[i]);
    row.querySelector('i').style.width = (100*v.charges[i]/v.sum)+'%';
  }
}
$('controls').addEventListener('input',draw);
for(const button of document.querySelectorAll('[data-example]')){
  button.addEventListener('click',()=>{
    button.dataset.example.split(',').forEach((value,i)=>inputs[i].value=value);
    draw();
  });
}
$('controls').hidden=false;
draw();
