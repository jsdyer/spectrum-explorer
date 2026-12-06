// Rates in hundred-millionths of a Canadian dollar per MHz-pop.
// Keep integers through the eight-place blend, then round each licence to cents.
export const schedules = {
  2026: {rates: [50000, 1100000, 2200000], minimum: 250},
  2027: {rates: [51400, 1130800, 2261600], minimum: 257}
};
const round = (n,d) => (n + d/2n) / d;
const tier = 900000000n;
export function estimate(year, mhz, people, otherMillions) {
  const schedule = schedules[year];
  if (!schedule || ![mhz,people,otherMillions].every(Number.isSafeInteger)
      || mhz < 1 || mhz > 1000 || people < 1 || people > 50000000
      || otherMillions < 0 || otherMillions > 100000) throw new RangeError('Outside example range');
  const units = BigInt(mhz)*BigInt(people);
  const total = units + BigInt(otherMillions)*1000000n;
  function blend(total) {
    const portions = [total < tier ? total : tier,
      total <= tier ? 0n : total < 2n*tier ? total-tier : tier,
      total > 2n*tier ? total-2n*tier : 0n];
    const charges = portions.map((n,i)=>n*BigInt(schedule.rates[i]));
    const sum = charges.reduce((a,b)=>a+b);
    const rate = round(sum,total);
    return {portions,charges,sum,rate};
  }
  const {portions,charges,sum,rate} = blend(total);
  const dollars = n => Number(round(n,1000000n))/100;
  const raw = dollars(units*rate);
  const alone = Math.max(schedule.minimum,dollars(units*blend(units).rate));
  return {units:Number(units),total:Number(total),portions:portions.map(Number),
    charges:charges.map(dollars),sum:dollars(sum),rate:Number(rate)/1e8,raw,alone,
    fee:Math.max(schedule.minimum,raw),minimum:schedule.minimum};
}
