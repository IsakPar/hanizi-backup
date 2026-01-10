/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  
  // Test file patterns
  testMatch: [
    '**/src/**/__tests__/**/*.test.ts',
    '**/src/**/__tests__/**/*.test.tsx',
  ],
  
  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
  ],
  
  // Module resolution
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  
  // Transform TypeScript
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        // Use looser settings for tests
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        // Allow test globals
        types: ['jest', 'node'],
      },
    }],
  },
  
  // Module name mapping (match tsconfig paths)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^expo-crypto$': '<rootDir>/src/services/metrics/__tests__/__mocks__/expo-crypto.ts',
    '^expo-sqlite$': '<rootDir>/src/services/metrics/__tests__/__mocks__/expo-sqlite.ts',
  },
  
  // Setup files
  setupFilesAfterEnv: [
    '<rootDir>/src/services/metrics/__tests__/setup.ts',
  ],
  
  // Coverage settings (optional)
  collectCoverageFrom: [
    'src/services/metrics/**/*.ts',
    '!src/services/metrics/**/__tests__/**',
  ],
  
  // Performance
  maxWorkers: '50%',
  
  // Verbose output for debugging
  verbose: true,
  
  // Timeout for slow tests (performance tests need more time)
  testTimeout: 30000,
  
  // Global mocks for React Native modules we don't need in tests
  modulePathIgnorePatterns: [
    '<rootDir>/node_modules/react-native/',
  ],
  
  // Mock problematic native modules
  transformIgnorePatterns: [
    'node_modules/(?!(expo-crypto)/)',
  ],
};

