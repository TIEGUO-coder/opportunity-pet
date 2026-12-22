const { build } = require('./package.json');
module.exports = {
  ...build,
  forceCodeSigning: false,
  mac: { ...build.mac, identity: null, notarize: false }
};
