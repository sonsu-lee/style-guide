// Conventional Commits with 72-column lines and required blank lines before
// the body and footer. Git's own merge, revert, fixup!, and squash! messages
// stay accepted through commitlint's default ignores.
export default {
  extends: ['@commitlint/config-conventional'],
  // A line starting with `#` is a comment in every check. `--edit` strips
  // them from the hook's copy, while git strips them only for commits written
  // in an editor: a `-m` or `-F` message keeps them. Without this the hook
  // and the push and CI checks lint different text.
  parserPreset: { parserOpts: { commentChar: '#' } },
  rules: {
    'header-max-length': [2, 'always', 72],
    'body-max-line-length': [2, 'always', 72],
    'footer-max-line-length': [2, 'always', 72],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
    'scope-case': [2, 'always', 'lower-case'],
  },
};
