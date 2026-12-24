import { css } from '../../styled-system/css';
import { cluster } from '../../styled-system/patterns';
import { tag } from '../../styled-system/recipes';

// expect: error @pandacss(no-invalid-token-paths) -- The theme has no `ghost` color.
export const outlined = css({ border: '1px solid {colors.ghost}' });

// expect: warning @pandacss(prefer-token) -- The mistyped token becomes invalid CSS.
export const mistyped = css({ color: 'acent' });

// expect: warning @pandacss(no-unsafe-token-fn-usage) -- The plain name `accent` gives the same CSS.
export const wrapped = css({ color: '{colors.accent}' });

// expect: warning @pandacss(no-deprecated) -- The theme deprecates the `brand` color.
export const branded = css({ color: 'brand' });

// expect: warning @pandacss(no-deprecated) -- The config deprecates the `tag` recipe.
export const tagged = tag();

// expect: warning @pandacss(no-deprecated) -- The config deprecates the `cluster` pattern.
export const clustered = cluster();

// Only extraction-diagnostics reports a deprecated utility.
// expect: warning @pandacss(extraction-diagnostics) -- The config deprecates `textInk`.
export const inked = css({ textInk: 'ink' });

// expect: warning @pandacss(no-debug) -- The debug outline was left in.
export const outlinedForDebug = css({ debug: true, color: 'accent' });

// Only colors have to use a token.
export const spaced = css({ color: 'accent', padding: '3px' });
