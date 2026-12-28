const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const { verifyDistributionRoadmap } = require('../src/mah-distribution');

const publicRemote = 'https://github.com/TIEGUO-coder/opportunity-pet.git';
function git(cwd, args) {
  return execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: {
    ...process.env, GIT_AUTHOR_NAME: 'Opportunity Pet', GIT_AUTHOR_EMAIL: 'package@localhost.invalid',
    GIT_COMMITTER_NAME: 'Opportunity Pet', GIT_COMMITTER_EMAIL: 'package@localhost.invalid'
  }, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function buildProject({ sourceRoot, appPath, output, beta = false, templateRoot = path.join(__dirname, '../distribution/mah-project') }) {
  verifyDistributionRoadmap(templateRoot);
  sourceRoot = fs.realpathSync(sourceRoot);
  appPath = fs.realpathSync(appPath);
  if (!fs.existsSync(path.join(appPath, 'Contents/MacOS/Opportunity Pet'))) throw new Error('A built macOS Opportunity Pet.app is required.');
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'opportunity-pet-package-'));
  const root = path.join(scratch, 'OpportunityPet');
  try {
    fs.cpSync(templateRoot, root, { recursive: true });
    fs.mkdirSync(path.join(root, 'components'), { recursive: true });
    const component = path.join(root, 'components/app');
    execFileSync('git', ['clone', '--quiet', '--depth', '1', pathToFileURL(sourceRoot).href, component], { stdio: 'pipe' });
    const sourceCommit = git(component, ['rev-parse', 'HEAD']);
    git(component, ['update-ref', 'refs/heads/main', sourceCommit]);
    git(component, ['symbolic-ref', 'HEAD', 'refs/heads/main']);
    git(component, ['update-ref', 'refs/remotes/origin/main', sourceCommit]);
    git(component, ['config', 'branch.main.remote', 'origin']);
    git(component, ['config', 'branch.main.merge', 'refs/heads/main']);
    git(component, ['remote', 'set-url', 'origin', publicRemote]);
    fs.rmSync(path.join(component, '.git/logs'), { recursive: true, force: true });
    if (fs.existsSync(path.join(component, '.git/objects/info/alternates'))) throw new Error('Component must not depend on the build machine object store.');
    fs.mkdirSync(path.join(root, 'runtime'), { recursive: true });
    const packagedApp = path.join(root, 'runtime/Opportunity Pet.app');
    const signedRelease = process.env.REQUIRE_NOTARIZED_RELEASE === '1';
    if (beta && signedRelease) throw new Error('An unnotarized beta cannot be labelled as a notarized release.');
    if (signedRelease) require('./verify-mac-release').verifyMacRelease(appPath);
    // Preserve the original Developer ID signature and stapled ticket. Never re-sign a copied app.
    execFileSync('/usr/bin/ditto', ['--rsrc', '--extattr', appPath, packagedApp], { stdio: 'pipe' });
    if (signedRelease) require('./verify-mac-release').verifyMacRelease(packagedApp);
    if (beta) {
      // A beta uses only ad-hoc integrity signatures, not a Developer ID identity.
      for (const binary of ['MahTaskNavigator', 'MahRequirementBridge.node']) {
        execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', path.join(packagedApp, 'Contents/Resources', binary)], { stdio: 'pipe' });
      }
      execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', '--identifier', 'com.tieguocoder.opportunitypet', packagedApp], { stdio: 'pipe' });
      execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', packagedApp], { stdio: 'pipe' });
    }
    if (beta) fs.copyFileSync(path.join(sourceRoot, 'docs/beta-first-open.md'), path.join(root, 'runtime/FIRST_OPEN.md'));
    const { extractFile } = require('@electron/asar');
    const archive = path.join(appPath, 'Contents/Resources/app.asar');
    const builtPackage = JSON.parse(extractFile(archive, 'package.json').toString());
    const sourcePackage = JSON.parse(fs.readFileSync(path.join(component, 'package.json'), 'utf8'));
    if (builtPackage.version !== sourcePackage.version) throw new Error('Built app and source versions differ. Rebuild the app from the selected source commit.');
    const sourceMainHash = createHash('sha256').update(fs.readFileSync(path.join(component, 'src/main.js'))).digest('hex');
    if (createHash('sha256').update(extractFile(archive, 'src/main.js')).digest('hex') !== sourceMainHash) throw new Error('Built app and source entry differ.');
    fs.writeFileSync(path.join(root, 'bundle-manifest.json'), JSON.stringify({ schema_version: 1,
      distribution: { channel: beta ? 'beta' : signedRelease ? 'stable' : 'development', notarized: signedRelease },
      version: builtPackage.version, source_commit: sourceCommit, platform: 'darwin', arch: 'universal',
      app_path: 'runtime/Opportunity Pet.app', source_main_sha256: sourceMainHash }, null, 2) + '\n');
    git(root, ['init', '--quiet', '--initial-branch=main']);
    const seed = path.join(path.dirname(templateRoot), 'mah-project-seed.bundle');
    git(root, ['fetch', '--quiet', seed, 'refs/heads/main:refs/remotes/seed/main',
      'refs/mah/remotes/origin/coordination:refs/mah/remotes/origin/coordination']);
    git(root, ['update-ref', 'refs/heads/main', 'refs/remotes/seed/main']);
    git(root, ['reset', '--mixed', '--quiet', 'main']);
    git(root, ['update-ref', '-d', 'refs/remotes/seed/main']);
    if (git(root, ['status', '--porcelain'])) throw new Error('Project template does not match its officially initialized seed.');
    git(root, ['init', '--bare', '--quiet', '--initial-branch=main', '.project-origin.git']);
    git(root, ['remote', 'add', 'origin', '.project-origin.git']);
    git(root, ['push', '--quiet', '--set-upstream', 'origin', 'main']);
    git(root, ['push', '--quiet', 'origin', 'refs/mah/remotes/origin/coordination:refs/mah/coordination']);
    fs.rmSync(path.join(root, '.git/logs'), { recursive: true, force: true });
    fs.rmSync(path.join(root, '.git/FETCH_HEAD'), { force: true });
    fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
    execFileSync('/usr/bin/ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', root, path.resolve(output)], { stdio: 'pipe' });
    const sha256 = createHash('sha256').update(fs.readFileSync(output)).digest('hex');
    fs.writeFileSync(`${output}.sha256`, `${sha256}  ${path.basename(output)}\n`);
    return { output: path.resolve(output), sha256, sourceCommit };
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

module.exports = { buildProject };
if (require.main === module) {
  const args = process.argv.slice(2);
  const option = (key, fallback) => args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
  try {
    const sourceRoot = option('--source', path.resolve(__dirname, '..'));
    console.log(JSON.stringify(buildProject({ sourceRoot,
      appPath: option('--app', path.join(sourceRoot, 'release/mac-universal/Opportunity Pet.app')),
      beta: args.includes('--beta'),
      output: option('--out', path.join(sourceRoot, 'release/OpportunityPet.zip')) }), null, 2));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
