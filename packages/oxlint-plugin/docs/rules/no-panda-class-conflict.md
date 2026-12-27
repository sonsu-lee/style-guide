# no-panda-class-conflict

Do not join Panda CSS class names that set the same property.

## Rule details

Panda's `cx()` only joins strings. When two joined classes set the same property, both stay on the element, and their order in the generated stylesheet decides which value applies. The order of the arguments has no effect, so an override can lose, and renaming a token can change the result.

The rule checks the arguments of `cx()` and the expressions of a template literal that is a list of classes. It reads `css()` calls and the `base` styles of `cva` recipes, follows `const` variables in the same file, and compares properties under the same conditions, such as `_hover.color`. It recognizes imports from any path that ends in `styled-system/css`, including aliases such as `#styled-system/css`, and from the modules in that folder, such as `styled-system/css/index.js`.

Examples of code that this rule reports:

```tsx
import { css, cva, cx } from '../styled-system/css';

const card = css({ color: 'gray.900', px: '4' });
const button = cva({ base: { bg: 'red.500' } });

cx(card, isActive && css({ color: 'blue.500' }));
cx(button(), css({ bg: 'orange.500' }));

const className = `${card} ${css({ px: '2' })}`;
```

Examples of code that this rule allows:

```tsx
import { css, cva, cx } from '../styled-system/css';
import { tag } from '../styled-system/recipes';

const card = css.raw({ color: 'gray.900', px: '4' });
const button = cva({ base: { bg: 'red.500' } });

// css() merges style objects, and the last value applies.
css(card, isActive && { color: 'blue.500' });
css(button.raw(), { bg: 'orange.500' });

// These classes set different properties, or cannot apply together.
cx(css({ color: 'gray.900' }), css({ px: '2' }), className);
cx(isActive && css({ color: 'blue.500' }), !isActive && css({ color: 'gray.500' }));

// A recipe from the Panda config is in an earlier cascade layer, so css() overrides it.
cx(tag(), css({ color: 'blue.500' }));
```

The rule has no options. It has no autofix, because merging can change which value applies.

## How to fix it

Merge the style objects in one `css()` call:

- Create a shared style with `css.raw()` instead of `css()`. At run time, `css()` drops a class name that is passed to it.
- Pass `recipe.raw()` for a `cva` recipe. Panda's `no-dynamic-styling` rule warns about this call, and so does the Panda build (`panda_call_unextractable`) when the config does not set `jsxFramework`, but Panda does generate its styles.
- Override only the value you mean to replace. `{ color: 'blue.500' }` also removes `color._hover` from the earlier object, and `{ color: { base: 'blue.500' } }` keeps it.

## What the rule cannot see

It does not report conflicts with these styles:

- styles and recipes imported from another file, a `className` prop, object members such as `styles.root`, `let` variables, and functions that return a class
- a constant made with `css.raw()`, and a `css()` call with several arguments, an array, or a condition
- a style object that contains a spread, a computed key, or a `base` key whose value is an object or cannot be read
- properties that a `cva` variant sets, and every `base` property under a condition, such as `_hover`, that a variant also uses
- recipes with `compoundVariants`, a spread, or a variant that cannot be read, `sva` recipes, patterns, and JSX style props
- values other than strings and numbers from 0 up, such as `-1`, `true`, template literals, conditions, and responsive arrays, and values marked `!important`
- a condition written in another way, such as `_hover: { color }` and `color: { _hover }`, or `_hover` and `&:hover`
- a shorthand and one of its parts, such as `p` and `pt`, and one property under two names, such as `bg` and `background`
- `textStyle`, `layerStyle`, `animationStyle`, and `rotate`, whose value decides which CSS properties they set, and `hideFrom` and `hideBelow`, whose value decides the breakpoint

It does not check these joins:

- `clsx`, `join()`, and `+`
- a template literal that contains `<`, `>`, `=`, or a quote, such as markup or the class `[&>svg]:p-4`, or whose expression touches other text
- two classes that both depend on a condition

It compares names and values as they are written and does not read the Panda config, so it can report classes that do not conflict:

- Two values of one utility can set different CSS properties, for example in a custom utility or for two `colorPalette` values with different shades. Both classes apply, so suppress the report.
- One style object or recipe can set a property under two names, such as `bg` and `background`. Use one name.
- Two spellings of one value, such as `0` and `'0px'`, give the same result. Use one spelling.
