'use strict';
const {verify} = require('./contract');
const clip = require('./contracts/clip.json');

// Preserve the original duration report for existing callers.
function checkDuration(selectionMin = 3000) {
  if (!Number.isSafeInteger(selectionMin) || selectionMin < 0)
    throw new TypeError('Expected nonnegative integer milliseconds');
  const {domain, rules} = clip;
  const processingMin = rules[0].value;
  const {count,results,approved} = verify(clip,{unit:'ms',accept: ms => ms >= selectionMin});
  const result = results[0];
  result.label = 'Every selected clip meets the processing minimum';
  if (result.example) {
    const ms = result.example.input;
    result.example = {ms,selectionMin,processingMin,shortBy:processingMin-ms};
  }
  return {domain:{...domain,step:1},selectionMin,processingMin,count,results,approved};
}
module.exports = checkDuration;
if (require.main === module) {
  const report = checkDuration(process.argv[2] === undefined ? 3000 : Number(process.argv[2]));
  console.log(JSON.stringify(report,null,2));
  if (!report.approved) process.exitCode = 1;
}
