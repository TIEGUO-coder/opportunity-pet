const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { extractFile } = require('@electron/asar');
const { findMahProjectRoot } = require('../src/mah-project');
const { verifyDistributionRoadmap, verifyCoordinationSnapshot } = require('../src/mah-distribution');

const root = fs.realpathSync(process.argv[2]);
const json = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).trim();
const manifest = json('bundle-manifest.json');
const descriptor = json('.mah-project/project.json');
const roadmap = verifyDistributionRoadmap(root);
if (process.env.OPPORTUNITY_PET_BETA === '1') {
  assert.equal(manifest.distribution?.channel, 'beta');
  assert.equal(manifest.distribution.notarized, false);
  const guide = fs.readFileSync(path.join(root, 'runtime/FIRST_OPEN.md'), 'utf8');
  assert.match(guide, /not Developer ID signed or notarized by Apple/);
  assert.match(guide, /Privacy & Security/);
  assert.match(guide, /Open Anyway/);
}

const entries = json('.mah-project/project-entries.json').entries;
const entry = entries.find(e => e.id === 'opportunity-pet');
assert.equal(entry.kind, 'file');
assert.equal(entry.target, manifest.app_path);
assert.equal(entry.component_id, 'app');
assert.equal(entry.enabled, true);
assert.equal(json('.mah-project/evolution/automation.json').automation_enabled, false);
assert.equal(json('.mah-project/evolution/automation.json').auto_release_between_rounds, false);
assert.equal(json('.mah-project/sharing.json').changed_by_account_id, 'project-bootstrap');
const component = path.join(root, descriptor.components[0].path);
assert.equal(git(component, 'remote', 'get-url', 'origin'), 'https://github.com/TIEGUO-coder/opportunity-pet.git');
assert.equal(descriptor.components[0].git.remote, git(component, 'remote', 'get-url', 'origin'));
assert.equal(git(component, 'rev-parse', 'HEAD'), manifest.source_commit);
assert.equal(git(root, 'remote', 'get-url', 'origin'), '.project-origin.git');
assert.equal(git(root, 'rev-list', '--count', 'main'), '1', 'The download contains one clean snapshot, not seed-construction or author project history.');
assert.equal(git(root, 'ls-remote', 'origin', 'HEAD').split(/\s/)[0], git(root, 'rev-parse', 'HEAD'));
const coordination = git(root, 'rev-parse', 'refs/mah/remotes/origin/coordination');
assert.equal(git(root, 'ls-remote', 'origin', 'refs/mah/coordination').split(/\s/)[0], coordination);
verifyCoordinationSnapshot(root);
assert.equal(fs.existsSync(path.join(root, '.mah')), false, 'No personal runtime or task history is bundled.');
assert.equal(fs.existsSync(path.join(component, '.git/objects/info/alternates')), false);
const app = path.join(root, manifest.app_path);
if (process.env.OPPORTUNITY_PET_BETA === '1') execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', app], { stdio: 'pipe' });
assert.equal(findMahProjectRoot(path.join(app, 'Contents/Resources/app.asar')), root, 'Bundled app binds to the extracted project without a machine-specific path.');
const architectures = execFileSync('/usr/bin/lipo', ['-archs', path.join(app, 'Contents/MacOS/Opportunity Pet')], { encoding: 'utf8' });
assert.match(architectures, /arm64/);
assert.match(architectures, /x86_64/);
if (process.env.REQUIRE_NOTARIZED_RELEASE === '1') require('./verify-mac-release').verifyMacRelease(app);
for (const binary of ['MahTaskNavigator', 'MahRequirementBridge.node']) {
  const archs = execFileSync('/usr/bin/lipo', ['-archs', path.join(app, 'Contents/Resources', binary)], { encoding: 'utf8' });
  assert.match(archs, /arm64/); assert.match(archs, /x86_64/);
}
const archive = path.join(app, 'Contents/Resources/app.asar');
assert.equal(JSON.parse(extractFile(archive, 'package.json').toString()).version, manifest.version);
assert.equal(createHash('sha256').update(extractFile(archive, 'src/main.js')).digest('hex'), manifest.source_main_sha256);
const renderer = extractFile(archive, 'src/renderer.js').toString();
assert.match(renderer, /defaultIronProfile/);
assert.match(renderer, /bridge.startMahScout/);
assert.match(extractFile(archive, 'src/mah-scout-setup.js').toString(), /0 9 \* \* \*/);
assert.match(renderer, /if \(!scoutPreferences \|\| !scoutSetupReady\)/);
assert.equal(extractFile(archive, 'assets/teiguo/idle/idle_001.png').length > 0, true);
console.log(JSON.stringify({ ok: true, version: manifest.version, sourceCommit: manifest.source_commit,
  entry: entry.label, universal: true, portableProjectBinding: true, personalRuntimeIncluded: false, roadmap }, null, 2));
