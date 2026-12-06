export const homes=[40,90,150];
export function notice(height){
 if(!Number.isInteger(height)||height<10||height>60)throw new RangeError('Height outside example');
 const radius=3*height;
 return {radius,paper:height>=30,inside:homes.map(d=>d<=radius)};
}
export function fees(shared){
 if(!Number.isInteger(shared)||shared<0||shared>10)throw new RangeError('Site count outside example');
 const fresh=10-shared,total=3103*fresh+118*shared;
 return {fresh,total,difference:31030-total};
}
