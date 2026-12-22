const { build } = require('./package.json');
module.exports = {
  ...build,
  forceCodeSigning: true,
  mac: {
    ...build.mac,
    hardenedRuntime: true,
    notarize: true,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
    binaries: ['Contents/Resources/MahTaskNavigator', 'Contents/Resources/MahRequirementBridge.node']
  }
};
