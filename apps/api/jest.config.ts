export default {
  displayName: 'api',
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
  coverageDirectory: '../../coverage/apps/api',
  // unit tests only; e2e specs run via the e2e target / jest.config.e2e.ts
  testMatch: ['**/*.spec.ts', '!**/*.e2e.spec.ts'],
};
