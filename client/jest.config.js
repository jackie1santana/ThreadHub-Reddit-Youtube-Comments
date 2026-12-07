/** @type {import('ts-jest/dist/types').InitialOptionsTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  moduleNameMapper: { '\\.css$': '<rootDir>/src/__test__/config/styleMock.js' },
  setupFilesAfterEnv: ['./src/__test__/config/importJestDOM.ts'],
};
