'use strict';
const Engine = (() => {
  const run = typeof module !== 'undefined' ? require('./finite') : checkFinite;
  const catalog = [
    ['Midnight Frequencies',2499],['Artificial Memories',3499],
    ['Afterhours',5000],['Warehouse Sessions',1999],['Sampler',1000]
  ];
  const labels = ['Non-negative total','Discount cap','Free shipping','Shipping fee','Empty cart blocked'];
  const faults = ['Stack discounts without cap','Use pre-discount shipping','Exclude exact threshold','Round cap up','Allow empty checkout','Shift threshold by €1'];
  const original = [true,true,true,false,false,false];
  const standard = {cap:50,threshold:5000,fee:499};
  function validate(c,b) {
    if (![c.cap,c.threshold,c.fee].every(Number.isSafeInteger) ||
        c.cap<0 || c.cap>100 || c.threshold<0 || c.threshold>1000000 ||
        c.fee<0 || c.fee>10000 || b.length!==6 || !Array.from(b).every(x=>typeof x==='boolean'))
      throw Error('Unsupported settings');
  }
  // Shared by the storefront and the exhaustive checker.
  function checkout(q,m,c,b) {
    const gross = q.reduce((s,n,i)=>s+n*catalog[i][1],0);
    const requested = Math.floor(gross*30*((m&1)+(m>>1))/100);
    const limit = (b[3]?Math.ceil:Math.floor)(gross*c.cap/100);
    const discount = b[0]?requested:Math.min(requested,limit);
    const net = gross-discount;
    const base = b[1]?gross:net;
    const threshold = c.threshold+(b[5]?100:0);
    const free = b[2]?base>threshold:base>=threshold;
    const shipping = free || !gross ? 0 : c.fee;
    return {gross,discount,net,shipping,total:net+shipping,allowed:b[4]||gross>0};
  }
  function verify(c=standard,b=original) {
    validate(c,b);
    const targets = [0,10000,c.threshold,6000,0];
    function* carts() {
      for (let i=0; i<6**catalog.length; i++) {
        const q = catalog.map((_,j) => Math.floor(i/6**j)%6);
        const gross = q.reduce((sum,n,j) => sum+n*catalog[j][1],0);
        for (let m=0; m<4; m++) yield {q,m,gross};
      }
    }
    const report = run({
      labels, cases:carts(),
      evaluate({q,m,gross}) {
        const out = checkout(q,m,c,b);
        const net = gross-out.discount;
        return {output:out, checks:[
          out.total >= 0,
          out.discount*100 <= gross*c.cap,
          gross && net>=c.threshold ? out.shipping===0 : null,
          gross && net<c.threshold ? out.shipping===c.fee : null,
          !gross ? !out.allowed : null
        ]};
      },
      rank:({gross},out,i) => Math.abs(gross-targets[i]),
      snapshot:({q,m},out) => ({q:q.slice(),m,out})
    });
    return {contract:{...c},bugs:b.slice(),catalog,...report};
  }
  return {verify,checkout,catalog,labels,faults,original,standard,validate};
})();
if(typeof module!=='undefined') module.exports=Engine;
