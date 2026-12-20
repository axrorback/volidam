module.exports = {
  preset: '@react-native/jest-preset',
  rootDir: __dirname,
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|@react-native-firebase|@tanstack)/)',
  ],
}
