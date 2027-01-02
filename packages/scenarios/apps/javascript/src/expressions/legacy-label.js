export function legacyLabel(paid) {
  return paid ? 'Paid' : 'Pending';
}
export function isSettled(paid) {
  // expect: error eslint(no-unneeded-ternary) -- The ternary only repeats the condition.
  return paid ? true : false;
}
export function hasReceipt(value) {
  // expect: error eslint(no-implicit-coercion) -- A double negation hides the conversion.
  return !!value;
}
// No type information: a missing flag is indistinguishable from a disabled flag here.
export function legacyCheckout(enabled) {
  if (enabled) return 'Beta';
  return 'Classic';
}
