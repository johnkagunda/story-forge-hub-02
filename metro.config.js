const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Fix Windows path resolution issue for InitializeCore in Metro worker context.
// Also exclude @expo/metro-runtime from web builds — it calls registerWebModule
// which is not available on web and causes "is not a function" crashes.
const reactNativePath = path.dirname(
  require.resolve('react-native/package.json')
);
const initializeCorePath = path.join(
  reactNativePath,
  'Libraries/Core/InitializeCore.js'
);

if (fs.existsSync(initializeCorePath)) {
  config.serializer = config.serializer || {};
  config.serializer.getModulesRunBeforeMainModule = () => {
    return [initializeCorePath];
    // NOTE: @expo/metro-runtime intentionally excluded —
    // it calls registerWebModule which crashes on web.
  };
}

// Shim expo-modules-core on web to provide the missing registerWebModule export.
// expo-font@~12.x web build imports registerWebModule but expo-modules-core@1.12.x
// does not export it, causing a "is not a function" crash on web.
const expoModulesCoreReal = path.dirname(require.resolve('expo-modules-core/package.json'));

config.resolver = config.resolver || {};
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === 'expo-modules-core') {
    return {
      filePath: path.resolve(__dirname, 'src/shims/expo-modules-core-web.js'),
      type: 'sourceFile',
    };
  }
  if (moduleName === '__expo_modules_core_real__') {
    return {
      filePath: path.join(expoModulesCoreReal, 'build/index.js'),
      type: 'sourceFile',
    };
  }
  // Fall back to default resolution
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
