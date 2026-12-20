const { spawnSync } = require("node:child_process");
module.exports = (args) => {
  const binary = process.platform === "win32" ? "promise.exe" : "promise";
  const result = spawnSync(
    require("node:path").join(__dirname, "target", "release", binary),
    args,
    { stdio: "inherit" },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 2;
};
if (require.main === module) module.exports(process.argv.slice(2));
