/** @type {import('jest').Config} */
module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: String.raw`\.e2e-spec\.ts$`,
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    [String.raw`^.+\.ts$`]: ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }],
    // sanitize-html depende de htmlparser2 y sus dependencias, que solo se publican como ESM.
    // Node >= 20.19 los carga con require(); Jest no, así que se pasan a CommonJS en las pruebas.
    [String.raw`^.+\.js$`]: ['ts-jest', { tsconfig: { allowJs: true, module: 'commonjs' } }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(htmlparser2|domhandler|domutils|domelementtype|dom-serializer|entities)/)',
  ],
  moduleNameMapper: { [String.raw`^(\.{1,2}/.*)\.js$`]: '$1' },
};
