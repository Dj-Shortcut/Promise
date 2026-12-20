// Exercise the inline UI handlers with a minimal DOM stub. No rendering.
const assert=require('node:assert/strict'), vm=require('node:vm');
const elements={};
const run=vm.createContext({TextEncoder,TextDecoder,atob,document:{getElementById:id=>elements[id]??={scrollIntoView(){},reset(){}}}});
for(const [,s] of require('fs').readFileSync('Promise.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(s,run);
elements.verify.onclick();
assert.match(elements.report.innerHTML,/2\/5/);
for(let i=1;i<=3;i++){
 vm.runInContext('replay('+i+')',run);
 console.log(elements.explain.textContent);
 assert.ok(elements.explain.textContent);
}
elements.fix.onclick();
assert.match(elements.report.innerHTML,/5\/5/);
elements.reset.onclick();
assert.match(elements.report.innerHTML,/Awaiting/);
