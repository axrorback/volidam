const shared = require('../shared/jest.config')

module.exports = { ...shared, rootDir: __dirname, setupFiles: [require.resolve('../shared/jest.setup.js')] }
