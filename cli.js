const e=require('./engine');
const fs=require('node:fs');
const [file,format]=process.argv.slice(2);
const {contract,bugs}=JSON.parse(fs.readFileSync(file||'candidate.json','utf8'));
if(!contract||!bugs) throw Error('Incomplete candidate');
const r=e.verify(contract,bugs);
const json=JSON.stringify(r,null,2);
console.log(format==='--html' ? '<!doctype html><meta charset=utf-8><title>VibeCheck</title><h1>'+
  (r.approved?'Approved':'Blocked')+'</h1><pre>'+json.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>':json);
if(!r.approved)process.exitCode=1;
