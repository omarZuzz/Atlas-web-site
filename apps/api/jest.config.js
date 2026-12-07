/** @type {import('jest').Config} */
module.exports = {
  rootDir: 'src',
  testEnvironment: 'node',
  testRegex: String.raw`.*\.spec\.ts$`,
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: { [String.raw`^.+\.ts$`]: ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }] },
  // Imports relativos con extensión .js (NodeNext) -> archivo .ts
  moduleNameMapper: { [String.raw`^(\.{1,2}/.*)\.js$`]: '$1' },
  collectCoverageFrom: ['**/*.ts', '!generated/**', '!main.ts', '!seed.ts'],
  coverageDirectory: '../coverage',
};
