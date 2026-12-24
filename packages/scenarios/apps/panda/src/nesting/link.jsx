import { css } from '../../styled-system/css';

export const link = css({
  // expect: error @pandacss(no-invalid-nesting) -- Without `&`, Panda emits a CSS property.
  ':focus': { color: 'accent' },
  // expect: warning @pandacss(no-descendant-selectors) -- The style reaches into the icon markup.
  '& svg': { color: 'accent' },
  // expect: warning @pandacss(no-important) -- A merged style object does not need it.
  color: 'ink!',
  _hover: { color: 'accent' },
});
