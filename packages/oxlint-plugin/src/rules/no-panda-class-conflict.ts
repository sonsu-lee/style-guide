import type { ESTree, Rule } from '@oxlint/plugins';

import { constInitializer } from '../utils/const-initializer.ts';
import { unwrapExpression } from '../utils/expression-wrappers.ts';
import { importedName } from '../utils/imported-name.ts';

// Projects also use an alias, such as `#styled-system/css`, or a module inside the generated
// directory, such as `styled-system/css/index.js`.
const pandaCssSource = /styled-system\/css(?:\/[\w.]+)?$/u;

// The value of these keys picks which CSS properties they set, so two values need not compete.
const bundleKeys: Readonly<Record<string, true>> = {
  textStyle: true,
  layerStyle: true,
  animationStyle: true,
  hideFrom: true,
  hideBelow: true,
  rotate: true,
};

/** Style values by key; `null` marks a value the rule cannot read. */
type Styles = Map<string, Styles | string | null>;

/** A value that a class sets for a property under its conditions. */
interface Declaration {
  property: string;
  value: string;
  /** Whether a condition decides that the class applies. */
  optional: boolean;
}

function declarationsOf(styles: Styles, path: string[] = []): Declaration[] {
  // An object under `base` replaces the properties next to it, and an unreadable value can be one.
  if (styles.has('base') && typeof styles.get('base') !== 'string') return [];
  return [...styles].flatMap(([key, value]) => {
    if (value === null || Object.hasOwn(bundleKeys, key)) return [];
    if (value instanceof Map) return declarationsOf(value, [...path, key]);
    // `{ base: '4' }` declares the same property as a plain '4'.
    let property = [...path, key].join('.');
    if (key === 'base' && path.length > 0) property = path.join('.');
    return [{ property, value, optional: false }];
  });
}

function asOptional(declarations: Declaration[]): Declaration[] {
  return declarations.map((declaration) => ({ ...declaration, optional: true }));
}

/** True when the stylesheet order decides between the values of two joined classes. */
function competes(first: Declaration, second: Declaration): boolean {
  // Two optional classes can exclude each other, so one of them has to apply always.
  if (first.optional && second.optional) return false;
  return first.property === second.property && first.value !== second.value;
}

/** True when every expression is a whole entry of a whitespace-separated class list. */
function isClassList(template: ESTree.TemplateLiteral): boolean {
  if (template.parent.type === 'TaggedTemplateExpression') return false;
  const texts = template.quasis.map(({ value }) => value.raw);
  // Quotes, `=`, and angle brackets mean markup, whose expressions can sit on different elements.
  if (texts.some((text) => /[<>"'=]/u.test(text))) return false;
  const entries = texts.join('<').split(/\s+/u);
  return entries.every((entry) => entry === '<' || !entry.includes('<'));
}

function staticKey(property: ESTree.ObjectPropertyKind): string | null {
  if (property.type !== 'Property') return null;
  const { key } = property;
  if (key.type === 'Identifier' && !property.computed) return key.name;
  if (key.type !== 'Literal') return null;
  if (typeof key.value !== 'string' && typeof key.value !== 'number') return null;
  return String(key.value);
}

export const noPandaClassConflict: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow joining Panda CSS classes that set the same property',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-panda-class-conflict.md',
    },
    messages: {
      classConflict:
        'Joining class names does not merge styles, so the stylesheet order decides which value of {{properties}} applies. Merge the style objects in one css() call, with recipe.raw() for a cva recipe.',
    },
    schema: [],
  },
  createOnce(context) {
    let sources: string[] = [];
    const following = new Set<ESTree.Node>();

    /** The name of a callee in the generated `styled-system/css` module. */
    function pandaName(callee: ESTree.Expression): string | null {
      for (const source of sources) {
        const name = importedName(context, callee, source);
        if (name !== null) return name;
      }
      return null;
    }

    /** Reads an expression through type assertions and same-file constants. */
    function follow<T>(node: ESTree.Node, read: (node: ESTree.Node) => T, unreadable: T): T {
      const expression = unwrapExpression(node);
      if (expression.type !== 'Identifier') return read(expression);
      const init = constInitializer(context, expression);
      // Constants can refer to each other, so stop on a cycle.
      if (!init || following.has(init)) return unreadable;
      following.add(init);
      const result = follow(init, read, unreadable);
      following.delete(init);
      return result;
    }

    function readValue(node: ESTree.Node): Styles | string | null {
      return follow<Styles | string | null>(
        node,
        (expression) => {
          if (expression.type === 'ObjectExpression') return readStyles(expression);
          if (expression.type !== 'Literal') return null;
          const { value } = expression;
          // `null` and `false` can leave the property unset, so read only strings and numbers.
          if (typeof value !== 'string' && typeof value !== 'number') return null;
          // An empty value sets nothing, and an important one beats a normal one in any order.
          if (value === '' || /!(?:\s*important)?\s*$/iu.test(String(value))) return null;
          return String(value);
        },
        null,
      );
    }

    /** Reads a style object, or nothing when a spread or a computed key can set any property. */
    function readStyles(node: ESTree.Node): Styles | null {
      return follow<Styles | null>(
        node,
        (expression) => {
          if (expression.type !== 'ObjectExpression') return null;
          const styles: Styles = new Map();
          for (const property of expression.properties) {
            const key = staticKey(property);
            if (key === null || property.type !== 'Property') return null;
            styles.set(key, readValue(property.value));
          }
          return styles;
        },
        null,
      );
    }

    /** The `base` styles of a same-file `cva` recipe that none of its variants can replace. */
    function readRecipeBase(callee: ESTree.Expression): Styles | null {
      if (callee.type !== 'Identifier') return null;
      const init = constInitializer(context, callee);
      const definition = init && unwrapExpression(init);
      if (definition?.type !== 'CallExpression' || pandaName(definition.callee) !== 'cva')
        return null;
      const [config] = definition.arguments;
      const recipe = config && readStyles(config);
      if (!recipe || recipe.has('compoundVariants')) return null;
      const base = recipe.get('base');
      let axes = recipe.get('variants');
      if (!recipe.has('variants')) axes = new Map();
      if (!(base instanceof Map) || !(axes instanceof Map)) return null;

      const styles: Styles = new Map(base);
      for (const options of axes.values()) {
        if (!(options instanceof Map)) return null;
        for (const option of options.values()) {
          if (!(option instanceof Map) || option.has('base')) return null;
          for (const key of option.keys()) styles.delete(key);
        }
      }
      return styles;
    }

    function readCall(call: ESTree.CallExpression): Declaration[] {
      const name = pandaName(call.callee);
      if (name === 'cx') return call.arguments.flatMap((argument) => readClass(argument));
      let styles: Styles | null = null;
      if (name === 'css') {
        // With more arguments, one can replace the values of another.
        const [argument, ...others] = call.arguments;
        if (argument && others.length === 0) styles = readStyles(argument);
      } else {
        styles = readRecipeBase(call.callee);
      }
      if (!styles) return [];
      return declarationsOf(styles);
    }

    /** Reads what a class name expression sets, or nothing when it cannot be read. */
    function readClass(node: ESTree.Node): Declaration[] {
      return follow<Declaration[]>(
        node,
        (expression) => {
          switch (expression.type) {
            case 'CallExpression':
              return readCall(expression);
            case 'TemplateLiteral':
              if (!isClassList(expression)) return [];
              return expression.expressions.flatMap((entry) => readClass(entry));
            case 'LogicalExpression':
              if (expression.operator === '&&') return asOptional(readClass(expression.right));
              return asOptional([...readClass(expression.left), ...readClass(expression.right)]);
            case 'ConditionalExpression':
              return asOptional([
                ...readClass(expression.consequent),
                ...readClass(expression.alternate),
              ]);
            default:
              return [];
          }
        },
        [],
      );
    }

    function check(classes: ESTree.Node[]): void {
      const earlier: Declaration[] = [];
      for (const node of classes) {
        const declarations = readClass(node);
        const conflicts = declarations.filter((declaration) =>
          earlier.some((other) => competes(other, declaration)),
        );
        if (conflicts.length > 0) {
          const properties = [...new Set(conflicts.map(({ property }) => property))].join(', ');
          context.report({ node, messageId: 'classConflict', data: { properties } });
        }
        earlier.push(...declarations);
      }
    }

    return {
      Program(node) {
        sources = node.body.flatMap((statement) => {
          if (statement.type !== 'ImportDeclaration') return [];
          if (!pandaCssSource.test(statement.source.value)) return [];
          return [statement.source.value];
        });
      },
      CallExpression(node) {
        if (sources.length > 0 && pandaName(node.callee) === 'cx') check(node.arguments);
      },
      TemplateLiteral(node) {
        if (sources.length > 0 && isClassList(node)) check(node.expressions);
      },
    };
  },
};
