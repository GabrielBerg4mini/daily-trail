// @ts-check
const eslint = require('@eslint/js');
const { defineConfig, globalIgnores } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = defineConfig([
  // Gerado por `npm run api:types` a partir do contrato; não se edita nem se revisa à mão.
  globalIgnores(['src/app/shared/models/api.generated.ts']),
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      // Type-aware rules: no-unsafe-* stops an `any` (typically from JSON) from spreading.
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    processor: angular.processInlineTemplates,
    rules: {
      // Angular's Validators.required/email are static methods meant to be passed as values.
      // Static ones are safe; instance methods still lose `this` when detached, so keep checking those.
      '@typescript-eslint/unbound-method': ['error', { ignoreStatic: true }],
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          // `attribute` is allowed for wrappers of native elements, e.g. button[app-button].
          type: ['element', 'attribute'],
          prefix: 'app',
          style: 'kebab-case',
        },
      ],

      // Segurança (convenção C-03): um XSS consegue ler o token guardado em localStorage.
      // Por isso é proibido injetar HTML ou desligar a sanitização do Angular.
      'no-restricted-properties': [
        'error',
        ...[
          'bypassSecurityTrustHtml',
          'bypassSecurityTrustStyle',
          'bypassSecurityTrustScript',
          'bypassSecurityTrustUrl',
          'bypassSecurityTrustResourceUrl',
        ].map((property) => ({
          property,
          message: 'Proibido: desliga a sanitização do Angular (C-03).',
        })),
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'AssignmentExpression[left.property.name=/^(innerHTML|outerHTML)$/]',
          message: 'Proibido atribuir innerHTML/outerHTML (C-03). Use bindings e texto.',
        },
        {
          selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
          message: 'Proibido insertAdjacentHTML (C-03).',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      // Segurança (C-03): nada de [innerHTML] nem innerHTML="..." nos templates.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'BoundAttribute[name=/^(innerHTML|outerHTML)$/]',
          message: 'Proibido [innerHTML]/[outerHTML] (C-03).',
        },
        {
          selector: 'TextAttribute[name=/^(innerHTML|outerHTML)$/]',
          message: 'Proibido innerHTML/outerHTML (C-03).',
        },
      ],
    },
  },
]);
