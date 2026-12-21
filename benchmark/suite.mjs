// Fixed synthetic scenarios. All money amounts are integer cents.
const groups = [
  ["payments",25], ["coupon orders",25], ["shipping orders",20],
  ["deposits",15], ["refunds",15]
];
const euro = n => "€" + Math.floor(n/100) + "." + String(n%100).padStart(2,"0");
export function scenarios() {
  const cases=[];
  for(const [name,count] of groups) {
    for(let i=0;i<count;i++){
      const n=cases.length;
      const lo=250+(n*137)%1100, hi=5000+(n*211)%4000;
      const a=euro(lo), b=euro(hi);
      const sentence=[
        `Accept ${name} from ${a} through ${b} inclusive.`,
        `For ${name}, accept at least ${a} and at most ${b}.`,
        `Accept ${name} between ${a} and ${b}, including both limits.`,
        `Accept ${name} from ${euro(lo-1)} to ${euro(hi+1)}, excluding both limits.`,
        `For ${name}, accept more than ${euro(lo-1)} and up to ${b} inclusive.`
      ][i%5];
      cases.push({id:n,name,lo,hi,sentence,
        ambiguous:`Accept ${name} between ${a} and ${b}.`,
        split:name==="shipping orders"?"reserved":(n<50?n:n-20)%4===3?"validation":"dev"});
    }
  }
  return cases;
}
export function variants({lo,hi}){
  const valid=x=>lo<=x&&x<=hi;
  const mid=Math.floor((lo+hi)/2);
  return {correct:valid, excludeLow:x=>valid(x)&&x!==lo, excludeHigh:x=>valid(x)&&x!==hi,
    dropLow:x=>x<=hi,dropHigh:x=>x>=lo,wrongUnit:x=>valid(x*100),
    rejectAll:()=>false,onlyLow:x=>x===lo,hole:x=>valid(x)&&x!==mid,
    endpoints:x=>x===lo||x===hi,leak:x=>valid(x)||x===hi+1};
}
