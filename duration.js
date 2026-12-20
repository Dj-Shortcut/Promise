const { call } = require("./engine");
module.exports = (minimum = 3000) => call({ action: "duration", minimum });
if (require.main === module)
  require("./cli")(["duration", ...process.argv.slice(2)]);
