const path = require('node:path');
const { execFileSync } = require('node:child_process');
function command(file, args) {
  try { return execFileSync(file, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch { throw new Error(`Release verification failed: ${path.basename(file)} ${args[0] || ''}`); }
}
function verifyMacRelease(appPath, { run = command, expectedTeam = process.env.APPLE_TEAM_ID } = {}) {
  run('/usr/bin/codesign', ['--verify', '--deep', '--strict', appPath]);
  // codesign writes signing details to stderr even on success.
  let detail;
  if (run === command) {
    try { const result = require('node:child_process').spawnSync('/usr/bin/codesign', ['-dv', '--verbose=4', appPath], { encoding: 'utf8' });
      if (result.status !== 0) throw new Error(); detail = result.stderr; }
    catch { throw new Error('Could not read the app signing identity.'); }
  } else detail = run('/usr/bin/codesign', ['-dv', '--verbose=4', appPath]);
  if (!/^Authority=Developer ID Application:/m.test(detail) || /Signature=adhoc/.test(detail)) throw new Error('Release must use a Developer ID Application certificate.');
  if (!/^Identifier=com\.tieguocoder\.opportunitypet$/m.test(detail)) throw new Error('Release bundle identifier does not match Opportunity Pet.');
  const team = detail.match(/^TeamIdentifier=([A-Z0-9]+)$/m)?.[1];
  if (!team || (expectedTeam && team !== expectedTeam)) throw new Error('Signing Team ID is missing or does not match the configured team.');
  if (!/flags=.*\bruntime\b/.test(detail)) throw new Error('Release must enable Hardened Runtime.');
  run('/usr/bin/xcrun', ['stapler', 'validate', appPath]);
  // Gatekeeper writes its verdict to stderr, so use spawnSync for this command too.
  let verdict;
  if (run === command) {
    const result = require('node:child_process').spawnSync('/usr/sbin/spctl', ['--assess', '--type', 'execute', '--verbose=2', appPath], { encoding: 'utf8' });
    if (result.status !== 0) throw new Error('Gatekeeper rejected the packaged application.');
    verdict = result.stdout + result.stderr;
  } else verdict = run('/usr/sbin/spctl', ['--assess', '--type', 'execute', '--verbose=2', appPath]);
  if (!/source=Notarized Developer ID/.test(verdict)) throw new Error('Gatekeeper did not confirm Apple notarization.');
  return { verified: true, identifier: 'com.tieguocoder.opportunitypet', teamId: team, notarized: true };
}
module.exports = { verifyMacRelease };
if (require.main === module) {
  try { if (!process.argv[2]) throw new Error('Pass the path to Opportunity Pet.app.'); console.log(JSON.stringify(verifyMacRelease(path.resolve(process.argv[2])), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
