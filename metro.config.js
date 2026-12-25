const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');
const sharedDir = path.resolve(workspaceRoot, 'shared');

const config = getDefaultConfig(projectRoot);

// Permite importar tipos, validações Zod e cálculos puros diretamente de ../shared/
config.watchFolders = [sharedDir];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

module.exports = config;
