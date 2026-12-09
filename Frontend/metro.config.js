const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const backendRoot = path.resolve(projectRoot, '../Backend');

const config = getDefaultConfig(projectRoot);

// Permite que Metro resuelva el paquete local compartido ubicado en ../Backend.
config.watchFolders = [backendRoot];
config.resolver.unstable_enableSymlinks = true;
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];

module.exports = config;
