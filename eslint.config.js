import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-local', 'cdk.out', 'test-results', 'playwright-report']),
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: { ...globals.browser, __LOCAL_BACKEND__: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Las respuestas correctas viven en backend/ y no deben llegar al navegador.
      'no-restricted-imports': ['error', { patterns: ['**/backend/**'] }],
    },
  },
  {
    files: ['*.js', 'backend/**/*.js', 'infrastructure/**/*.js', 'scripts/**/*.{js,mjs}', 'tests/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.node, document: 'readonly', window: 'readonly' } },
  },
])
