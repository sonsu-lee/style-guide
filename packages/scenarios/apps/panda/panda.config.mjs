// Panda v2 adds no preset by itself, so this defines what the fixtures use. A utility that is not
// listed, such as `width`, still works, but Panda does not check its values.
export default {
  include: ['src/**/*.jsx'],
  jsxFramework: 'react',
  jsxMatchTag: [{ tag: 'Callout', ignore: true }],
  conditions: { hover: '&:hover' },
  theme: {
    tokens: {
      colors: {
        accent: { value: '#2563eb' },
        ink: { value: '#0f172a' },
        brand: { value: '#facc15', deprecated: 'Use accent.' },
      },
      spacing: { 2: { value: '0.5rem' } },
    },
    recipes: {
      tag: { className: 'tag', deprecated: true, base: { color: 'ink' } },
    },
  },
  patterns: {
    cluster: { deprecated: true, transform: () => ({ display: 'flex' }) },
  },
  utilities: {
    color: { className: 'c', values: 'colors' },
    padding: { className: 'p', values: 'spacing' },
    textInk: { className: 'ti', deprecated: true, transform: (color) => ({ color }) },
  },
};
