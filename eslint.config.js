const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  globalIgnores(['.expo/*', 'android/*', 'dist/*', 'coverage/*']),
  expoConfig,
  prettierConfig,
  {
    // The maths must stay testable without a phone, so nothing from React or Expo gets in.
    files: ['src/domain/**'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(react|expo|@expo|@react-native|@/(?!domain/))',
              message: 'src/domain is pure. It may import only other domain modules and zod.',
            },
          ],
        },
      ],
    },
  },
]);
