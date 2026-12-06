export const letters='ABCDEFGHJKLMNPQRSTUV';
export const colors=['#53647b','#9fc5e7','#53d2bc','#ffe37b','#ff994e','#f45f74'];
export function color(value){
 return colors[value===null?0:value===0?1:value<1e6?2:value<1e7?3:value<1e8?4:5];
}
export function rowsFor(area,bidder){
 return Object.entries(area.members).filter(([key])=>!bidder||key===bidder).sort((a,b)=>b[1].clock-a[1].clock);
}
export function local(area,bidder,groups){
 const rows=rowsFor(area,bidder);
 if(!rows.length)return null;
 let clock=0,extra=0,shared=false,won=0,old=0;
 for(const [,row] of rows){
  clock+=row.clock;won+=row.won.length;old+=row.old.length;
  const [,ids,price]=groups[row.group];
  if(ids.length===1)extra+=price;
  else if(price>0)shared=true;
 }
 return {clock,extra,shared,won,old,total:shared?null:clock+extra};
}
export function downloadRows({areas,bidders,groups},bidder){
 const records=[['Area','Name','Company','New blocks','Transitioned blocks','Area base CAD','Assignment group ID','Whole group assignment CAD (count once per group ID)','Areas in group']];
 for(const [id,area] of Object.entries(areas)){
  for(const [key,row] of rowsFor(area,bidder)){
   const [,ids,price]=groups[row.group];
   records.push([id,area.name,bidders[key].name,row.won,row.old,row.clock,row.group+1,price,ids.join(' ')]);
  }
 }
 return records;
}
