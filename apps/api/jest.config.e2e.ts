/**
 * Jest config for the API e2e tests (`*.e2e.spec.ts`). These boot the real
 * NestJS application (including a SQLite database in a temporary storage
 * directory) via the shared TestSetup helper.
 *
 * Kept self-contained (no require of ./jest.config) because Jest's TypeScript
 * config loader cannot resolve sibling .ts imports.
 */
export default {
  displayName: 'api-e2e',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
    // ESM-only node_modules packages (e.g. @xhmikosr/* used by the plugin
    // system) must be transpiled to CJS for Jest.
    '^.+\\.m?js$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' } }]] }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(?:.*)(?:@xhmikosr|file-type|strtok3|token-types|uint8array-extras|domutils|domhandler|domelementtype|dom-serializer|entities|@tokenizer|@borewit|@sec-ant|get-stream|is-plain-obj|is-stream|peek-readable|yallist|lru-cache))',
  ],
  // 'js' first so packages shipping .d.ts resolve to their JS entry
  moduleNameMapper: {
    '^file-type$': '<rootDir>/src/__test__/file-type.stub.cjs',
  },
  moduleFileExtensions: ['js', 'ts', 'html'],
  coverageDirectory: '../../coverage/apps/api-e2e',
  testMatch: ['**/*.e2e.spec.ts'],
  setupFiles: ['<rootDir>/src/__test__/jest-env.ts'],
};
