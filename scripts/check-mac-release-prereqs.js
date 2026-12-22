const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
function checkPrerequisites({ env = process.env, platform = process.platform, identities = '', exists = fs.existsSync } = {}) {
  const missing = [];
  if (platform !== 'darwin') missing.push('A macOS build machine');
  if (!env.CSC_LINK && !/Developer ID Application:/.test(identities)) missing.push('A Developer ID Application certificate with its private key (Keychain or CSC_LINK)');
  if (env.CSC_LINK && !env.CSC_KEY_PASSWORD) missing.push('CSC_KEY_PASSWORD for the exported signing certificate');
  const appleId = env.APPLE_ID && env.APPLE_APP_SPECIFIC_PASSWORD && env.APPLE_TEAM_ID;
  const apiKey = env.APPLE_API_KEY && exists(env.APPLE_API_KEY) && env.APPLE_API_KEY_ID && env.APPLE_API_ISSUER;
  const keychain = env.APPLE_KEYCHAIN_PROFILE;
  if (!appleId && !apiKey && !keychain) missing.push('Apple notarization credentials: Apple ID/app-specific password/Team ID, API key file/ID/issuer, or an APPLE_KEYCHAIN_PROFILE');
  return missing;
}
if (require.main === module) {
  let identities = '';
  if (process.platform === 'darwin' && !process.env.CSC_LINK) {
    try { identities = execFileSync('/usr/bin/security', ['find-identity', '-v', '-p', 'codesigning'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch { /* Report missing prerequisites without exposing credentials. */ }
  }
  const missing = checkPrerequisites({ identities });
  if (missing.length) { console.error('Signed release is blocked:\n' + missing.map(item => `- ${item}`).join('\n') + '\nSee docs/macos-release.md. Do not paste passwords or private keys into chat.'); process.exitCode = 1; }
  else console.log('macOS signing/notarization prerequisites found; certificates and notarization still require verification by the build.');
}
module.exports = { checkPrerequisites };
