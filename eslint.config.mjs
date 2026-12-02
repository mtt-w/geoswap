import pluginJs from '@eslint/js'
import tsParser from '@typescript-eslint/parser'
import chakraUiPlugin from 'eslint-plugin-chakra-ui'
import reactHooks from 'eslint-plugin-react-hooks'
import unusedImportsPlugin from 'eslint-plugin-unused-imports'
import tseslint from 'typescript-eslint'

const sourceFiles = [
  'apps/extension/src/**/*.{ts,tsx}',
  'apps/web/app/**/*.{ts,tsx}',
  'apps/web/workers/**/*.{ts,tsx}',
  'packages/*/src/**/*.{ts,tsx}'
]

const recommendedConfigs = [
  { ...pluginJs.configs.recommended, files: sourceFiles },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: sourceFiles
  }))
]

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/.react-router/**',
      '**/.wrangler/**',
      '**/.wxt/**',
      '**/.output/**',
      '.agents/skills/**',
      '.claude/skills/**'
    ]
  },
  ...recommendedConfigs,
  {
    files: sourceFiles,
    plugins: {
      'chakra-ui': chakraUiPlugin,
      'unused-imports': unusedImportsPlugin
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        },
        project: [
          './apps/extension/tsconfig.json',
          './apps/web/tsconfig.json',
          './packages/core/tsconfig.json',
          './packages/db/tsconfig.json',
          './packages/ui/tsconfig.json'
        ],
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          varsIgnorePattern: '^_'
        }
      ],
      'preserve-caught-error': 'warn',
      'chakra-ui/props-order': 'error',
      'chakra-ui/props-shorthand': [
        'error',
        {
          noShorthand: true
        }
      ],
      'chakra-ui/require-specific-component': 'error'
    }
  },
  // The web app builds with React Compiler: these rules report the code it
  // skips, so removed manual memos don't silently stop being memoized.
  {
    ...reactHooks.configs.flat['recommended-latest'],
    files: ['apps/web/app/**/*.{ts,tsx}']
  }
]
