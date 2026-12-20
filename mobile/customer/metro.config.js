const path = require('path')
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config')

const root = path.resolve(__dirname, '..')

/**
 * npm workspaces: dependencies are hoisted to mobile/node_modules and the
 * shared package lives in mobile/shared, so Metro must watch the whole
 * mobile/ folder and resolve modules from there.
 */
const config = {
  watchFolders: [root],
  resolver: {
    nodeModulesPaths: [path.resolve(__dirname, 'node_modules'), path.resolve(root, 'node_modules')],
  },
}

module.exports = mergeConfig(getDefaultConfig(__dirname), config)
