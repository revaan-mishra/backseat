import globals from 'globals';
export default [{ files: ['src/**/*.js', 'scripts/**/*.mjs', 'tests/**/*.js'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser, ...globals.node, BACKSEAT_DATA: 'readonly' } }, rules: { 'no-undef': 'error', 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }], 'no-redeclare': 'error' } }];
