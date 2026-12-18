import {morse} from './radio.mjs?v=cw2';
import {$,el} from '../ui.mjs';

// The strip and the oscillator use the same timings. Animation is only a reading aid.
export function player() {
  const button=$('listen'),speed=$('speed'),message=$('audio-note'),strip=$('code'),track=$('track');
  const Context=window.AudioContext || window.webkitAudioContext;
  let context, oscillator, frame, current, sequence=0, plan;
  function stop() {
    sequence++;
    if(oscillator) {
      oscillator.onended=null;
      oscillator.stop();
      oscillator.disconnect();
      oscillator=null;
    }
    cancelAnimationFrame(frame);
    for(const item of strip.children)item.classList.remove('playing');
    track.style.removeProperty('--cursor');
    button.removeAttribute('data-playing');
    button.textContent='Play '+(current || '');
    message.textContent='';
  }
  function timing() {
    plan=morse(current,Number(speed.value));
    if(!plan)return;
    const ms=n=>Math.round(n*1000);
    $('timing').textContent=ms(plan.unit)+' ms dot · '+ms(plan.unit*3)+' ms dash · '+plan.duration.toFixed(1)+' s total';
  }
  function select(call) {
    current=call;
    stop();
    timing();
    strip.replaceChildren();
    track.replaceChildren();
    track.parentElement.hidden=!plan;
    $('sound-controls').hidden=$('hint').hidden=!plan||!Context;
    if(!plan) {message.textContent='No Morse preview for this entry.';return;}
    for(const [i,{letter,marks}] of plan.letters.entries()) {
      const item=el(Context?'button':'span');
      item.append(el('b',letter),el('code',marks.replaceAll('.', '•').replaceAll('-', '−')));
      const spoken=letter+', '+[...marks].map(x=>x==='.'?'dot':'dash').join(' ');
      if(Context) {
        item.type='button';
        item.setAttribute('aria-label','Play '+spoken);
        item.onclick=()=>play(i);
      } else {
        item.setAttribute('role','img');
        item.setAttribute('aria-label',spoken);
      }
      strip.append(item);
    }
    for(const {at,duration} of plan.tones) {
      const bar=el('i');
      bar.style.left=(100*at/plan.duration)+'%';
      bar.style.width=(100*duration/plan.duration)+'%';
      track.append(bar);
    }
    if(!Context)message.textContent='This browser supports the written code only.';
  }
  async function play(index) {
    if(!plan || !Context)return;
    stop();
    const letter=plan.letters[index];
    const part=letter ? morse(letter.letter,Number(speed.value)) : plan;
    const offset=letter?.start ?? 0;
    const run=sequence;
    button.dataset.playing='';
    button.textContent='Stop';
    try {
      context??=new Context();
      await context.resume();
      if(run!==sequence)return;
      const gain=context.createGain(), start=context.currentTime+.06;
      oscillator=context.createOscillator();
      oscillator.frequency.value=600;
      oscillator.connect(gain).connect(context.destination);
      gain.gain.value=0;
      for(const {at,duration} of part.tones) {
        const t=start+at;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.075,t+.005);
        gain.gain.setValueAtTime(.075,t+duration-.005);
        gain.gain.linearRampToValueAtTime(0,t+duration);
      }
      oscillator.onended=()=>{if(sequence===run)stop();};
      oscillator.start(start);
      oscillator.stop(start+part.duration+.01);
      function show() {
        const elapsed=context.currentTime-start;
        if(elapsed>=0) {
          const cursor=offset+Math.min(elapsed,part.duration);
          const active=index ?? plan.letters.filter(v=>v.start<=cursor).length-1;
          [...strip.children].forEach((n,i)=>n.classList.toggle('playing',i===active));
          track.style.setProperty('--cursor',(100*cursor/plan.duration)+'%');
        }
        frame=requestAnimationFrame(show);
      }
      show();
    } catch {
      if(run!==sequence)return;
      stop();
      message.textContent='Audio unavailable. You can follow the dots and dashes above.';
    }
  }
  button.onclick=()=>button.hasAttribute('data-playing') ? stop() : play();
  speed.onchange=()=>{stop();timing();};
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  return {select,stop};
}
