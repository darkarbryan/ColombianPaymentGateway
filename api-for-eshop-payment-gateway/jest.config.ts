import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

// Path aliases (e.g. the ones added by `nest g library`) live in tsconfig.json,
// so they are read from there instead of being duplicated here.
const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.json',
  ts.sys.readFile,
);
const paths = tsconfig?.compilerOptions?.paths ?? {};

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { useESM: true, tsconfig: './tsconfig.spec.json' }],
  },
  moduleNameMapper: pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    '!src/main.ts',
    '!src/shared/http/configure-app.ts',
    '!src/shared/http/configure-openapi.ts',
    '!src/shared/http/api-error.response.ts',
    '!src/**/*.module.ts',
    '!src/**/*.entity.ts',
    '!src/shared/persistence/base.entity.ts',
    '!src/shared/persistence/migrations.ts',
    '!src/shared/persistence/migrations/**',
    '!src/shared/persistence/seed/**',
    '!src/shared/persistence/data-source.ts',
    '!src/shared/persistence/load-env.ts',
    '!src/shared/persistence/run-migrations.ts',
    '!src/shared/persistence/run-seed.ts',
    '!src/shared/persistence/reset-database.ts',
    '!src/shared/persistence/deploy-database.ts',
    '!src/shared/persistence/bigint.transformer.ts',
    'libs/**/*.(t|j)s',
    'apps/**/*.(t|j)s',
  ],
  coverageDirectory: './coverage',
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  testEnvironment: 'node',
};

export default config;
