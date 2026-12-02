/* eslint-env jest */

// In-memory AsyncStorage for tests.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);
