// English controlled language for a single eligibility decision, in EUR cents.
export type Band = Readonly<{low:number; high:number}>;
const amount = "(€(?:0|[1-9][0-9]{0,2})\\.[0-9]{2})";
const subject = "(?:payments|coupon orders|shipping orders|deposits|refunds)";
const patterns = [
  [`Accept ${subject} from @ through @ inclusive`,0,0],
  [`For ${subject}, accept at least @ and at most @`,0,0],
  [`Accept ${subject} between @ and @, including both limits`,0,0],
  [`Accept ${subject} from @ to @, excluding both limits`,1,-1],
  [`For ${subject}, accept more than @ and up to @ inclusive`,1,0],
] as const;
function match(text:string,pattern:string) {
  const re=new RegExp("^"+pattern.replaceAll("@",amount)+"\\.?$","iu");
  const parts=re.exec(text.trim());
  if(!parts)return null;
  const [low,high]=parts.slice(1).map(s=>Number(s.slice(1).replace(".","")));
  if(low>high||high>10000)return null;
  return {low,high};
}
export function ambiguous(text:string){
  return match(text,`Accept ${subject} between @ and @`);
}
export function parse(text:string,mode="expanded"):Band|null {
  if(!["seed","expanded"].includes(mode))throw Error("Unknown grammar");
  for(const [pattern,start,end] of patterns.slice(0,mode==="seed"?1:patterns.length)){
    const pair=match(text,pattern);
    if(pair){
      const low=pair.low+start, high=pair.high+end;
      return low<=high?{low,high}:null;
    }
  }
  return null;
}
export function compare(band:Band,accept:(x:number)=>boolean){
  if(![band.low,band.high].every(Number.isSafeInteger)||band.low<0||band.high>10000||band.low>band.high)
    throw Error("Invalid cent range");
  let failures=0;
  let example:{cent:number;expected:boolean;observed:boolean}|null=null;
  for(let cent=0;cent<=10000;cent++){
    const expected=band.low<=cent&&cent<=band.high;
    const observed=accept(cent);
    if(typeof observed!=="boolean") throw Error("Invalid decision");
    if(expected!==observed){
      failures++;
      example??={cent,expected,observed};
    }
  }
  return {approved:failures===0,failures,example};
}

// Distinguishing inputs only. Never resolve an ambiguous sentence automatically.
export function contrasts(text:string) {
  const limits=ambiguous(text);
  if(!limits)return null;
  const {low,high}=limits;
  const inputs=[...new Set([low-1,low,low+1,high-1,high,high+1])]
    .filter(x=>x>=0&&x<=10000).sort((a,b)=>a-b);
  return inputs.map(cent=>({
    cent,
    closed:cent>=low&&cent<=high,
    open:cent>low&&cent<high,
    lowerOnly:cent>=low&&cent<high,
    upperOnly:cent>low&&cent<=high
  }));
}
