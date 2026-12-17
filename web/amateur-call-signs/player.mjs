import {morse} from './radio.mjs';
import {$,el} from '../ui.mjs';

// Schedule the whole signal on the audio clock. Animation is only a reading aid.
export function player() {
  const button=$('listen'),speed=$('speed'),message=$('audio-note'), strip=$('code');
  let context, oscillator, frame, current, sequence=0;
  const Context=window.AudioContext || window.webkitAudioContext;
  function stop() {
    sequence++;
    if(oscillator) {
      oscillator.onended=null;
      oscillator.stop();
      oscillator.disconnect();
      oscillator=null;
    }
    cancelAnimationFrame(frame);
    for (const item of strip.children) item.classList.remove('playing');
    button.removeAttribute('data-playing');button.textContent='Play '+(current || '');
    message.textContent='';
  }
  function select(call) {
    current=call;
    stop();
    const plan=morse(call);
    strip.replaceChildren();
    $('sound-controls').hidden=!plan||!Context;
    if(!plan) {message.textContent='No Morse preview for this entry.';return;}
    for(const {letter,marks} of plan.letters) {
      const item=el('span');
      item.append(el('b',letter),el('code',marks.replaceAll('.', '•').replaceAll('-', '−')));
      item.setAttribute('aria-label',letter+' '+[...marks].map(x=>x==='.'?'dot':'dash').join(' '));
      strip.append(item);
    }
    if(!Context) message.textContent='This browser supports the written code only.';
  }
  button.onclick=async()=>{
    if(oscillator || button.textContent==='Stop') {stop();return;}
    const plan=morse(current,Number(speed.value));
    if(!plan || !Context) return;
    const run=++sequence;
    button.dataset.playing='';button.textContent='Stop';
    try {
      context??=new Context();
      await context.resume();
      if(run!==sequence)return;
      const gain=context.createGain(), start=context.currentTime+.06;
      oscillator=context.createOscillator();
      oscillator.frequency.value=600;
      oscillator.connect(gain).connect(context.destination);
      gain.gain.value=0;
      for(const {at,duration} of plan.tones) {
        const t=start+at;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.075,t+.005);
        gain.gain.setValueAtTime(.075,t+duration-.005);
        gain.gain.linearRampToValueAtTime(0,t+duration);
      }
      oscillator.onended=()=>{if(sequence===run)stop();};
      oscillator.start(start);
      oscillator.stop(start+plan.duration+.01);
      function show() {
        const index=plan.letters.filter(v=>v.start<=context.currentTime-start).length-1;
        [...strip.children].forEach((n,i)=>n.classList.toggle('playing',i===index));
        frame=requestAnimationFrame(show);
      }
      show();
    } catch {
      stop();
      message.textContent='Audio unavailable. You can follow the dots and dashes above.';
    }
  };
  speed.onchange=stop;
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {select,stop};
}
