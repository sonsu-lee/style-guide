import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noPandaClassConflict } from './no-panda-class-conflict.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'tsx' } } });

function withPanda(code: string): string {
  return `import { css, cva, cx, sva } from '../styled-system/css';\n${code}`;
}

function conflict(properties: string): { messageId: string; data: { properties: string } } {
  return { messageId: 'classConflict', data: { properties } };
}

ruleTester.run('no-panda-class-conflict', noPandaClassConflict, {
  valid: [
    {
      name: 'joins classes that set different properties',
      code: withPanda("cx(css({ color: 'red.500' }), css({ bg: 'red.500' }), className);"),
    },
    {
      name: 'merges style objects in one css() call',
      code: withPanda("cx(css({ color: 'red.500' }, { color: 'blue.500' }), className);"),
    },
    {
      name: 'merges a style constant and a recipe with css()',
      code: withPanda(`
        const base = css.raw({ color: 'red.500' });
        const button = cva({ base: { bg: 'red.500' } });
        css(base, isActive && { color: 'blue.500' });
        css(button.raw(), { bg: 'blue.500' });
      `),
    },
    {
      name: 'joins classes that can exclude each other',
      code: withPanda(`
        cx(isActive && css({ color: 'red.500' }), !isActive && css({ color: 'blue.500' }));
        cx(isActive ? css({ color: 'red.500' }) : '', !isActive && css({ color: 'blue.500' }));
        cx(selected || css({ color: 'red.500' }), selected && css({ color: 'blue.500' }));
      `),
    },
    {
      name: 'overrides a config recipe, which is in an earlier cascade layer',
      code: `
        import { css, cx } from '../styled-system/css';
        import { button } from '../styled-system/recipes';
        cx(button({ size: 'sm' }), css({ px: '2' }));
      `,
    },
    {
      name: 'repeats the same value',
      code: withPanda(`
        const gap = '4';
        cx(css({ color: 'red.500', zIndex: 1 }), css({ color: 'red.500', zIndex: '1' }));
        cx(css({ truncate: true }), css({ truncate: true }));
        cx(css({ gap }), css({ gap }));
      `),
    },
    {
      name: 'skips values that may set nothing or that it cannot read',
      code: withPanda(`
        cx(css({ color: undefined }), css({ color: 'red.500' }));
        cx(css({ color: '' }), css({ color: 'red.500' }));
        cx(css({ truncate: false }), css({ truncate: true }));
        cx(css({ px: [undefined, '4'] }), css({ px: '2' }));
        cx(css({ zIndex: -1 }), css({ zIndex: -1 }));
        cx(css({ color: token }), css({ color: 'red.500' }));
      `),
    },
    {
      name: 'skips important values',
      code: withPanda(`
        cx(css({ color: 'red.500' }), css({ color: 'blue.500!' }));
        cx(css({ color: 'red.500' }), css({ color: 'blue.500 !important' }));
        cx(css({ color: 'red.500!' }), css({ color: 'red.500 !important' }));
      `),
    },
    {
      name: 'sets a property under different conditions',
      code: withPanda(`
        cx(css({ color: 'red.500' }), css({ _hover: { color: 'blue.500' } }));
        cx(css({ px: { base: '4', md: '6' } }), css({ px: { lg: '8' } }));
        cx(css({ _hover: { color: 'red.500' } }), css({ color: { _hover: 'blue.500' } }));
        cx(css({ _hover: { _focus: { m: '1' } } }), css({ _focus: { m: '2' } }));
      `),
    },
    {
      name: 'sets a shorthand and one of its parts',
      code: withPanda("cx(css({ p: '4' }), css({ pt: '2' }));"),
    },
    {
      name: 'sets different properties under one condition through constants',
      code: withPanda(`
        const text = { color: 'blue.500' };
        const surface = { bg: 'gray.100' };
        cx(css({ _hover: text }), css({ _hover: surface }));
      `),
    },
    {
      name: 'skips keys whose value picks the CSS properties',
      code: withPanda(`
        cx(css({ textStyle: 'note' }), css({ textStyle: 'mono' }));
        cx(css({ layerStyle: 'card' }), css({ layerStyle: 'raised' }));
        cx(css({ animationStyle: 'fade' }), css({ animationStyle: 'slide' }));
        cx(css({ hideFrom: 'md' }), css({ hideFrom: 'lg' }));
        cx(css({ hideBelow: 'md' }), css({ hideBelow: 'lg' }));
        cx(css({ rotate: 'auto', rotateY: '180deg' }), css({ rotate: '45deg' }));
      `),
    },
    {
      name: 'skips a style object with a spread or a computed key',
      code: withPanda(`
        cx(css({ color: 'red.500', ...rest }), css({ color: 'blue.500' }));
        cx(css({ color: 'red.500', [property]: '4' }), css({ color: 'blue.500' }));
      `),
    },
    {
      name: 'skips a css() call with several arguments',
      code: withPanda("cx(css({ color: 'red.500' }, styles), css({ color: 'blue.500' }));"),
    },
    {
      name: 'skips styles that a base object can replace',
      code: withPanda(`
        cx(css({ px: '4', base: { px: '2' } }), css({ px: '2' }));
        cx(css({ px: '4', base: imported }), css({ px: '2' }));
        cx(css({ px: '4', base: { ...imported } }), css({ px: '2' }));
        const box = cva({ base: { px: '4', base: imported } });
        cx(box(), css({ px: '2' }));
      `),
    },
    {
      name: 'skips recipe styles that a variant sets or replaces',
      code: withPanda(`
        const button = cva({
          base: { px: '4', gap: '1', bg: 'red.500' },
          variants: {
            size: { sm: { gap: '2', h: '8' }, lg: { px: '6', h: '10' } },
            tone: { quiet: { bg: 'gray.100' } },
          },
        });
        cx(button({ size: 'lg' }), css({ px: '3', gap: '3', h: '12', bg: 'orange.500' }));
      `),
    },
    {
      name: 'skips a recipe whose variants it cannot read',
      code: withPanda(`
        const compound = cva({ base: { m: '1' }, compoundVariants: [{ css: { m: '2' } }] });
        const spreadConfig = cva({ base: { m: '1' }, ...shared });
        const spreadAxes = cva({ base: { m: '1' }, variants: { ...axes } });
        const importedAxis = cva({ base: { m: '1' }, variants: { size: sizes } });
        const importedOption = cva({ base: { m: '1' }, variants: { size: { sm: small } } });
        const nested = cva({ base: { m: '1' }, variants: { size: { sm: { base: { m: '2' } } } } });
        cx(compound(), css({ m: '2' }));
        cx(spreadConfig(), css({ m: '2' }));
        cx(spreadAxes(), css({ m: '2' }));
        cx(importedAxis(), css({ m: '2' }));
        cx(importedOption(), css({ m: '2' }));
        cx(nested(), css({ m: '2' }));
      `),
    },
    {
      name: 'calls a recipe from another library',
      code: withPanda(`
        const button = tv({ base: { bg: 'red.500' } });
        cx(button(), css({ bg: 'orange.500' }));
      `),
    },
    {
      name: 'does not read slot recipes',
      code: withPanda(`
        const card = sva({ slots: ['root'], base: { root: { p: '4' } } });
        cx(card().root, css({ p: '2' }));
      `),
    },
    {
      name: 'puts classes on different elements of an HTML string',
      code: withPanda(`
        const header = \`<h1 class="\${css({ color: 'red.500' })}">Title</h1>\`;
        const body = \`<p class="\${css({ color: 'blue.500' })}">Text</p>\`;
        const page = \`\${header} \${body}\`;
        const card = \`<h1 class="\${css({ m: '1' })}"></h1> <p class="\${css({ m: '2' })}"></p>\`;
        const attributes = \`class=" \${css({ m: '1' })} " data-active=" \${css({ m: '2' })} "\`;
      `),
    },
    {
      name: 'uses classes in a tagged template or a selector',
      code: withPanda(`
        html\`\${css({ color: 'red.500' })} \${css({ color: 'blue.500' })}\`;
        document.querySelector(\`.\${css({ color: 'red.500' })} .\${css({ color: 'blue.500' })}\`);
        document.querySelector(\`\${css({ color: 'red.500' })} > \${css({ color: 'blue.500' })}\`);
      `),
    },
    {
      name: 'uses a library whose cx() merges styles',
      code: `
        import { css, cx } from '@emotion/css';
        cx(css({ color: 'red' }), css({ color: 'blue' }));
      `,
    },
    {
      name: 'imports a module whose path only contains styled-system/css',
      code: `
        import { css, cx } from '../styled-system/css-in-js';
        cx(css({ color: 'red' }), css({ color: 'blue' }));
      `,
    },
    {
      name: 'ignores a shadowed cx()',
      code: withPanda(`
        function join(cx: (...classes: string[]) => string) {
          return cx(css({ color: 'red.500' }), css({ color: 'blue.500' }));
        }
      `),
    },
    {
      name: 'does not follow a variable that can change or is destructured',
      code: withPanda(`
        let base = css({ color: 'red.500' });
        const { raw } = cva({ base: { color: 'red.500' } });
        cx(base, css({ color: 'blue.500' }));
        cx(raw(), css({ color: 'blue.500' }));
      `),
    },
    {
      name: 'reads the constant from the closest scope',
      code: withPanda(`
        const base = css({ color: 'red.500' });
        const Card = ({ base }) => cx(base, css({ color: 'blue.500' }));
        const Badge = () => {
          const base = css({ px: '4' });
          return cx(base, css({ color: 'blue.500' }));
        };
      `),
    },
    {
      name: 'stops at constants that refer to each other',
      code: withPanda(`
        const first = cx(second);
        const second = cx(first);
        const styles = { _hover: styles };
        cx(first, second, css(styles));
      `),
    },
  ],
  invalid: [
    {
      name: 'joins css() calls, next to each other or not',
      code: withPanda(`
        cx(css({ color: 'blue.500' }), css({ color: 'amber.500' }));
        cx(css({ color: 'blue.500' }), css({ px: '4' }), css({ color: 'amber.500' }));
        cx(css({ px: '4' }), css({ color: 'blue.500' }), css({ color: 'amber.500' }));
      `),
      errors: [conflict('color'), conflict('color'), conflict('color')],
    },
    {
      name: 'overrides a constant with a conditional class',
      code: withPanda(`
        const base = css({ color: 'gray.900', px: '4' });
        const Card = () => <p className={cx(base, isActive && css({ color: 'blue.500' }))} />;
      `),
      errors: [conflict('color')],
    },
    {
      name: 'uses a constant declared later in the file',
      code: withPanda(`
        const Card = () => cx(base, css({ color: 'blue.500' }));
        const base = css({ color: 'red.500' });
      `),
      errors: [conflict('color')],
    },
    {
      name: 'uses a constant declared inside a component',
      code: withPanda(`
        const Card = () => {
          const base = css({ color: 'red.500' });
          return cx(base, css({ color: 'blue.500' }));
        };
      `),
      errors: [conflict('color')],
    },
    {
      name: 'overrides the base styles of a cva recipe',
      code: withPanda(`
        const button = cva({ base: { bg: 'red.500' } });
        cx(button(), css({ bg: 'orange.500' }));
      `),
      errors: [conflict('bg')],
    },
    {
      name: 'overrides a base style that no variant sets',
      code: withPanda(`
        const grid = cva({
          base: { bg: 'red.500', gap: '1' },
          variants: { columns: { 1: { gap: '2' }, 2: { gap: '4' } } },
        });
        cx(grid({ columns: 2 }), css({ bg: 'orange.500', gap: '3' }));
      `),
      errors: [conflict('bg')],
    },
    {
      name: 'joins classes in a template literal',
      code: withPanda(`
        const base = css({ color: 'blue.500' });
        const card = \`card \${base} \${isActive ? css({ color: 'amber.500' }) : ''}\`;
      `),
      errors: [conflict('color')],
    },
    {
      name: 'passes a template literal to cx()',
      code: withPanda("cx(`card ${css({ color: 'red.500' })}`, css({ color: 'blue.500' }));"),
      errors: [conflict('color')],
    },
    {
      name: 'sets a property twice under the same condition',
      code: withPanda(`
        cx(css({ _hover: { color: 'red.500' } }), css({ _hover: { color: 'blue.500' } }));
        cx(css({ px: { md: '4' } }), css({ px: { md: '6' } }));
        cx(css({ '&::before': { opacity: 0 } }), css({ '&::before': { opacity: 1 } }));
      `),
      errors: [conflict('_hover.color'), conflict('px.md'), conflict('&::before.opacity')],
    },
    {
      name: 'treats a base key as the plain value',
      code: withPanda("cx(css({ px: { base: '4', md: '6' } }), css({ px: '2' }));"),
      errors: [conflict('px')],
    },
    {
      name: 'imports css and cx under other names',
      code: `
        import { css as pandaCss, cx as join } from '#styled-system/css';
        join(pandaCss({ color: 'red.500' }), pandaCss({ color: 'blue.500' }));
      `,
      errors: [conflict('color')],
    },
    {
      name: 'imports modules inside the generated directory',
      code: `
        import { css } from '#styled-system/css/index.js';
        import { cx } from 'styled-system/css/cx';
        cx(css({ color: 'red.500' }), css({ color: 'blue.500' }));
      `,
      errors: [conflict('color')],
    },
    {
      name: 'imports the generated package as a namespace',
      code: `
        import * as panda from '@acme/styled-system/css';
        panda.cx(panda.css({ color: 'red.500' }), panda.css({ color: 'blue.500' }));
      `,
      errors: [conflict('color')],
    },
    {
      name: 'reads either side of a condition',
      code: withPanda(`
        const base = css({ color: 'red.500' });
        cx(base, isActive ? css({ color: 'red.500' }) : css({ color: 'blue.500' }));
        cx(base, isActive ? css({ color: 'blue.500' }) : css({ color: 'green.500' }));
        cx(base, override ?? css({ color: 'blue.500' }));
        cx(base, css({ color: 'blue.500' }) || className);
      `),
      errors: [conflict('color'), conflict('color'), conflict('color'), conflict('color')],
    },
    {
      name: 'reports a nested cx() once',
      code: withPanda("cx(cx(css({ color: 'red.500' }), className), css({ color: 'blue.500' }));"),
      errors: [conflict('color')],
    },
    {
      name: 'reports each later class once with all its properties',
      code: withPanda(`
        cx(
          css({ color: 'red.500', px: '4' }),
          css({ px: '2', color: 'blue.500' }),
          css({ color: 'green.500' }),
        );
      `),
      errors: [
        { ...conflict('px, color'), line: 5, column: 10 },
        { ...conflict('color'), line: 6, column: 10 },
      ],
    },
    {
      name: 'reads through type assertions',
      code: withPanda(
        "cx(css({ color: 'red.500' }) as string, css({ color: 'blue.500' } as const)!);",
      ),
      errors: [conflict('color')],
    },
  ],
});
