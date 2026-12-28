// Configuración única de ESLint (flat config) para todo el monorepo.
// Cada workspace ejecuta `eslint .` y ESLint encuentra este archivo subiendo de carpeta.
import path from 'node:path';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import nextVitals from 'eslint-config-next/core-web-vitals';

const webDir = 'apps/web';
const webRootAbs = path.join(import.meta.dirname, webDir);

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/coverage/**',
      'deploy/**',
      'legacy/**',
      'apps/api/src/generated/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
    },
  },
  // API (NestJS): la inyección de dependencias necesita imports de valor para las clases.
  {
    files: ['apps/api/**/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },
  // Web (Next.js)
  ...nextVitals.map((config) => ({
    ...config,
    files: [`${webDir}/**/*.{ts,tsx,js,jsx,mjs}`],
    settings: { ...config.settings, next: { rootDir: webRootAbs } },
  })),
  {
    files: [`${webDir}/**/*.{ts,tsx}`],
    languageOptions: { globals: { ...globals.browser } },
  },
  // Archivos de configuración .mjs de la raíz y scripts de build
  {
    files: ['*.mjs', 'scripts/**/*.mjs'],
    rules: { 'no-console': 'off' },
  },
  prettier,
);
