import expo from 'eslint-config-expo/flat.js';

export default [
  { ignores: ['**/node_modules/**', '**/ios/**', '**/android/**', '**/.expo/**', '**/dist/**', '**/*.generated.ts', 'replica/**'] },
  ...expo,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
];
