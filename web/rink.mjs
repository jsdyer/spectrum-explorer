import {$, el, link} from './ui.mjs';
import {bandPath, locate, toMHz} from './model.mjs?v=twenty-metres';
import {examples, iceMetres, distance, rinkScale, wavePath} from './rink-model.mjs';

const pretty = n => n >= 1e8 ? n.toExponential(2) : n.toLocaleString('en-CA',{maximumFractionDigits:2});
const frequency = khz => khz < 1000 ? khz+' kHz' : toMHz(khz)+' MHz';

function drawIce({mode, count, span, wavelength}) {
  const close = mode === 'close';
  $('rink-wave').setAttribute('d',close ? '' : wavePath(count));
  $('rink-slice').style.display = close ? '' : 'none';
  if (close) {
    const half = 400*span/iceMetres;
    $('rink-window').setAttribute('x',400-half);
    $('rink-window').setAttribute('width',2*half);
    $('rink-mark').setAttribute('d','M'+(383-half)+' 157l12 13-12 13M'+(417+half)+' 157l-12 13 12 13');
  }
  $('rink-inset').hidden = mode === 'ice';
  $('rink-mini').replaceChildren();
  if (mode === 'ice') return;
  $('rink-span').textContent = close ? distance(span)+' at centre ice' : 'One wave · '+distance(span);
  $('rink-detail').setAttribute('d',wavePath(span/wavelength));
  if (mode === 'wide' && count >= 1/24) {
    // Leave the fractional length beyond the last whole rink visible.
    const width = count*800;
    for (let i=0; (i+1)*width <= 800; i++) {
      const r = document.createElementNS('http://www.w3.org/2000/svg','rect');
      const height = Math.min(104,width*85/200);
      for (const [key,value] of Object.entries({x:width*i,y:-height/2,width,height,rx:height*.28,stroke:'#a6dfe7','stroke-width':3, fill:'#16495b'}))
        r.setAttribute(key,value);
      $('rink-mini').append(r);
    }
  }
}

function rinkURL(khz) {
  const url = new URL(location.pathname,location.origin);
  url.searchParams.set('mhz',toMHz(khz));
  url.hash = 'rink';
  return url.href;
}

export function initRink(bands, table, linkedKHz, tune) {
  const panel = $('rink');
  let current;
  for (const example of examples) {
    const item = el('button',example.name);
    item.type = 'button';
    item.dataset.rink = example.khz;
    item.append(el('small',frequency(example.khz)));
    item.onclick = () => show(example.khz);
    $('rink-choices').append(item);
    if ($('rink-sources').childElementCount) $('rink-sources').append(' · ');
    $('rink-sources').append(link(example.name+' ('+example.source+')',example.url));
  }
  function show(khz) {
    const scale = rinkScale(khz);
    const band = bands[locate(bands,khz,'kHz')];
    if (!scale || !band) return false;
    current = khz;
    $('rink-fallback').hidden = true;
    const {count,wavelength,mode} = scale;
    const example = examples.find(e=>e.khz === khz);
    for (const item of $('rink-choices').children) item.setAttribute('aria-pressed',Number(item.dataset.rink) === khz);
    drawIce(scale);
    $('rink-frequency').textContent = (example ? example.name+' · ' : '')+frequency(khz);
    $('rink-result').textContent = '≈ '+pretty(mode === 'wide' ? 1/count : count);
    $('rink-units').textContent = mode === 'wide' ? 'rink lengths in one wavelength' : 'wavelengths along the rink';
    $('rink-metres').textContent = distance(wavelength);
    $('rink-story').textContent = example?.note || 'Try another frequency in the tuner below. Higher frequencies bring the peaks closer together.';
    $('rink-tune').textContent = 'Tune '+frequency(khz)+' ↓';
    $('rink-band').textContent = 'Canadian band · '+band.label;
    const clue = band.services === 'BROADCASTING' ? 'Look for “Broadcasting” in the Canadian table. The record count covers the whole band, including other stations.' :
      khz===1575420 && band.services.includes('RADIONAVIGATION-SATELLITE') ? 'Look for “Radionavigation-satellite” in the Canadian table. That includes signals travelling from space to Earth.' :
      khz===2412000 ? 'Why doesn’t the table say Wi-Fi? Canada groups signals by service. Wi-Fi is a technology that uses part of this band.' :
      'Follow the band link to see how Canada groups frequencies. The record counts cover the entire band.';
    $('rink-hint').textContent = 'ISED '+table+' · '+clue;
    $('rink-band').href = bandPath(band);
    $('rink-share').href = rinkURL(khz);
    const ratio = mode === 'wide' ? [wavelength,iceMetres] : [iceMetres,wavelength];
    $('rink-math').textContent = 'At '+frequency(khz)+', '+distance(ratio[0])+' ÷ '+distance(ratio[1])+' ≈ '+
      pretty(ratio[0]/ratio[1])+(mode === 'wide' ? ' rink lengths' : ' wavelengths')+'. Values are rounded for display.';
    return true;
  }

  $('rink-tune').onclick = () => {
    tune(current);
    $('freq').focus({preventScroll:true});
    $('lookup').scrollIntoView();
  };
  if (!show(linkedKHz)) {
    show(99100);
    $('rink-fallback').hidden = linkedKHz === null;
  }
  panel.hidden = false;
  panel.open = location.hash === '#rink' || (!location.search && !location.hash);
  const reverse = $('rink-reverse');
  return khz => {
    reverse.hidden = !rinkScale(khz);
    if (reverse.hidden) return;
    reverse.href = rinkURL(khz);
    reverse.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(khz);
      panel.open = true;
      panel.querySelector('summary').focus({preventScroll:true});
      panel.scrollIntoView();
    };
  };
}
