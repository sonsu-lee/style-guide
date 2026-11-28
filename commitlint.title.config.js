import base from './commitlint.config.js';

// A pull request title becomes the squash subject, so it gets the header rules
// without commitlint's default ignores: `Revert "..."` and `fixup!` are only
// exempt for messages Git writes, never for a title somebody typed.
export default { ...base, defaultIgnores: false };
