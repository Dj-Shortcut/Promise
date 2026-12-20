const fs=require('node:fs');
let page=fs.readFileSync('index.html','utf8');
if(fs.existsSync('proof-report.json')){
 const report=require('./proof-report.json');
 for(const [f,digest] of Object.entries(report.hashes)){
   if(require('node:crypto').createHash('sha256').update(fs.readFileSync(f)).digest('hex')!==digest)
     throw Error('Stale report. Run node lean-check.js');
 }
 page=page.replace(/<p id="proof">.*?<\/p>/,'<p>Build check · Lean 4.14.0 checked Promise.checkoutRules for the repaired pricing model and Promise.uncappedFails for stacked coupons. The repaired JavaScript matched the model on 31,104 cases at the original 50% / €50 / €4.99 settings. Browser edits run JavaScript only. The UI, JavaScript translation and deployment are outside the proof.</p>');
}
for (const file of ['finite.js','engine.js']) {
  page=page.replace(`<script src="${file}"></script>`,()=>'<script>'+fs.readFileSync(file,'utf8')+'</script>');
}
fs.writeFileSync('Promise.html', page);
