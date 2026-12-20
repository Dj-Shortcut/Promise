'use strict';
const checkFinite = require('./finite');

// Synthetic fixture. Model the two boundaries independently in milliseconds.
function checkDuration(selectionMin = 3000) {
  if (!Number.isSafeInteger(selectionMin) || selectionMin < 0)
    throw new TypeError('Expected nonnegative integer milliseconds');
  const processingMin = 3120;
  const report = checkFinite({
    labels: ['Every selected clip meets the processing minimum'],
    cases: Array.from({length:15001}, (_,i) => i),
    evaluate(ms) {
      return {checks:[ms >= selectionMin ? ms >= processingMin : null]};
    },
    snapshot: ms => ({ms, selectionMin, processingMin, shortBy:processingMin-ms})
  });
  return {domain:{unit:'ms',min:0,max:15000,step:1}, selectionMin,processingMin,...report};
}
module.exports = checkDuration;
if (require.main === module) {
  const report = checkDuration(process.argv[2] === undefined ? 3000 : Number(process.argv[2]));
  console.log(JSON.stringify(report,null,2));
  if (!report.approved) process.exitCode = 1;
}
