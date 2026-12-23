import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.worker } },
    rules: { 'no-empty': ['error', { allowEmptyCatch: true }] },
  },
  { files: ['*.mjs', 'test/**'], languageOptions: { globals: { ...globals.node, ...globals.browser, chrome: 'readonly' } } },
  { ignores: ['src/vendor/**', 'extension/**', 'dist/**'] },
];
