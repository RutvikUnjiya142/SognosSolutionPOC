// Run tests in a non-Indian timezone to prove times are always shown in IST,
// whatever timezone the customer's phone is set to.
process.env.TZ = 'America/New_York';

module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-screens|react-native-safe-area-context|@react-native-async-storage)/)',
  ],
};
