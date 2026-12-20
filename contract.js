const { call } = require("./engine");
function validate(contract) {
  const copy = call({ action: "validate", contract });
  Object.freeze(copy.domain);
  copy.rules.forEach(Object.freeze);
  Object.freeze(copy.rules);
  return Object.freeze(copy);
}
function verify(input, adapter) {
  const contract = validate(input);
  const { unit, min, max } = contract.domain;
  if (!adapter || adapter.unit !== unit || typeof adapter.accept !== "function")
    throw new TypeError(
      "Expected an adapter with matching unit and accept function",
    );
  const answers = [];
  for (let x = min; x <= max; x++) {
    const accepted = adapter.accept(x);
    if (typeof accepted !== "boolean")
      throw new TypeError("Expected a boolean decision");
    answers.push(accepted);
  }
  return call({ action: "decisions", contract, unit, answers });
}
module.exports = { validate, verify };
