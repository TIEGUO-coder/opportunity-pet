const assert = require('node:assert/strict');
const { checkPrerequisites } = require('./check-mac-release-prereqs');
const { verifyMacRelease } = require('./verify-mac-release');
const idCredentials = { APPLE_ID: 'test@example.invalid', APPLE_APP_SPECIFIC_PASSWORD: 'fixture', APPLE_TEAM_ID: 'TESTTEAM01' };
assert(checkPrerequisites({ env: {}, platform: 'darwin' }).length >= 2);
assert.equal(checkPrerequisites({ env: idCredentials, platform: 'darwin', identities: 'Developer ID Application: Fixture' }).length, 0);
assert(checkPrerequisites({ env: { ...idCredentials, CSC_LINK: 'fixture' }, platform: 'darwin' }).some(item => item.includes('CSC_KEY_PASSWORD')));
assert.equal(checkPrerequisites({ env: { CSC_LINK: 'fixture', CSC_KEY_PASSWORD: 'fixture', APPLE_KEYCHAIN: '/fixture.keychain', APPLE_KEYCHAIN_PROFILE: 'fixture' }, platform: 'darwin' }).length, 0);
assert(checkPrerequisites({ env: { ...idCredentials, CSC_LINK: 'fixture', CSC_KEY_PASSWORD: 'fixture' }, platform: 'linux' }).some(item => item.includes('macOS')));
const good = 'Identifier=com.tieguocoder.opportunitypet\nAuthority=Developer ID Application: Fixture\nTeamIdentifier=TESTTEAM01\nCodeDirectory v=20500 flags=0x10000(runtime)';
function fixture(detail = good, verdict = 'accepted\nsource=Notarized Developer ID', fail = '') {
  return (file, args) => {
    if (file.includes(fail) && fail) throw new Error('rejected');
    if (args[0] === '-dv') return detail;
    if (file.endsWith('/spctl')) return verdict;
    return '';
  };
}
assert.equal(verifyMacRelease('/fixture.app', { run: fixture(), expectedTeam: 'TESTTEAM01' }).notarized, true);
for (const detail of [good.replace('Authority=Developer ID Application: Fixture', 'Signature=adhoc'), good.replace('TESTTEAM01', 'OTHERTEAM1'), good.replace('flags=0x10000(runtime)', 'flags=0x0'), good.replace('com.tieguocoder.opportunitypet', 'other.app')]) {
  assert.throws(() => verifyMacRelease('/fixture.app', { run: fixture(detail), expectedTeam: 'TESTTEAM01' }));
}
assert.throws(() => verifyMacRelease('/fixture.app', { run: fixture(good, 'source=Developer ID') }));
for (const failed of ['/codesign', '/xcrun', '/spctl']) assert.throws(() => verifyMacRelease('/fixture.app', { run: fixture(good, undefined, failed) }));
console.log('Mac release guards: missing credentials, wrong identity/team, ad-hoc signatures, missing Hardened Runtime, ticket failures and Gatekeeper rejection all block publication.');
