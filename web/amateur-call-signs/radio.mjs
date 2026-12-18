// International Morse code, ITU-R M.1677-1. The PARIS standard has 50 units per word.
const codes = ['.-','-...','-.-.','-..','.','..-.','--.','....','..','.---','-.-','.-..','--','-.','---','.--.','--.-','.-.','...','-','..-','...-','.--','-..-','-.--','--..',
  '-----','.----','..---','...--','....-','.....','-....','--...','---..','----.','-..-.'];
const key = new Map([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/'].map((c,i)=>[c,codes[i]]));
export function morse(call, speed=12) {
  if(!/^[A-Z0-9/]{1,16}$/.test(call) || ![6,12,18].includes(speed)) return null;
  const unit = 1.2 / speed, tones=[], letters=[];
  let cursor=0;
  for(const letter of call) {
    const marks=key.get(letter);
    letters.push({letter,marks,start:cursor*unit});
    for (const mark of marks) {
      const length=mark==='.'?1:3;
      tones.push({at:cursor*unit,duration:length*unit});
      cursor+=length+1;
    }
    cursor+=2;
  }
  return {unit,letters,tones,duration:(cursor-3)*unit};
}

export const fold=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
export const event=r=>r[1]==='Special event';
export function dateOK(date) {
  if(!/^\d{4}-\d\d-\d\d$/.test(date))return false;
  const time=Date.parse(date);
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date;
}
export const validRange=r=>event(r)&&dateOK(r[5])&&dateOK(r[6])&&r[5]<=r[6];
export function prettyDate(date) {
  return dateOK(date) ? new Date(date).toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}) : 'Date unavailable';
}
export function selectRows(rows,query,kind,on) {
  const terms=fold(query).split(/\s+/).filter(Boolean);
  const cityQuery=kind==='Sponsored club' && terms.length>1 &&
    rows.some(r=>!event(r)&&fold(r[3]+' '+r[4])===fold(query));
  const results=rows.filter(r=>(!kind||r[1]===kind)&&(!on||(validRange(r)&&r[5]<=on&&on<=r[6]))&&
    (cityQuery?fold(r[3]+' '+r[4])===fold(query):terms.every(t=>fold(r.join(' ')).includes(t))));
  const exact=fold(query);
  return results.sort((a,b)=>Number(fold(b[0])===exact)-Number(fold(a[0])===exact)
    || Number(event(a))-Number(event(b)) || b[5].localeCompare(a[5]) || a[0].localeCompare(b[0]));
}
