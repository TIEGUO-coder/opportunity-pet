const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { promisify } = require('node:util');
const { execFile } = require('node:child_process');
const execute = promisify(execFile);
const SOURCE_REMOTE = 'https://github.com/TIEGUO-coder/opportunity-pet.git';
const SETUP_KIND = 'opportunity-pet-source';
function read(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }
function save(file, value) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 }); }
function canonicalDestination(value) {
  let parent = path.resolve(value); const suffix = [];
  while (!fs.existsSync(parent)) { suffix.unshift(path.basename(parent)); const next = path.dirname(parent); if (next === parent) break; parent = next; }
  return path.join(fs.realpathSync(parent), ...suffix);
}
async function command(file, args, options = {}) {
  try { return (await execute(file, args, { maxBuffer: 8 * 1024 * 1024, timeout: 120000, ...options })).stdout; }
  catch (error) { throw new Error(`${path.basename(file)} ${args.slice(0, 2).join(' ')} failed. ${String(error.stderr || error.stdout || error.message).slice(-1200)}`); }
}
async function setupSource({ sourceRoot = path.resolve(__dirname, '..'), projectRoot = path.join(os.homedir(), 'Projects', 'OpportunityPet'),
  nodePath = process.execPath, npmScript = process.env.npm_execpath, mahCli = process.env.MAH_CLI || '/Applications/MAH.app/Contents/Resources/bin/mah',
  platform = process.platform, nodeVersion = process.versions.node, run = command, log = console.log } = {}) {
  if (platform !== 'darwin') throw new Error('This setup currently supports macOS.');
  if (Number(nodeVersion.split('.')[0]) < 22 || (Number(nodeVersion.split('.')[0]) === 22 && Number(nodeVersion.split('.')[1]) < 12)) throw new Error('Node.js 22.12 or newer is required.');
  if (!fs.existsSync(mahCli)) throw new Error('Install MAH from https://mah.bot/download and sign in first.');
  sourceRoot = fs.realpathSync(sourceRoot); projectRoot = canonicalDestination(projectRoot);
  if (projectRoot === sourceRoot || sourceRoot.startsWith(projectRoot + path.sep) || projectRoot.startsWith(sourceRoot + path.sep)) throw new Error('Choose a project folder outside the source checkout.');
  const stateFile = path.join(projectRoot, '.mah/opportunity-pet-source/setup.json');
  let state = read(stateFile);
  if (fs.existsSync(projectRoot) && (!state || state.kind !== SETUP_KIND)) throw new Error('The destination already exists and was not created by this setup. Choose a new path that does not exist; existing files are never replaced.');
  const scope = ['--cwd', projectRoot, '--format', 'json'];
  const mah = async args => {
    const output = JSON.parse(await run(mahCli, args, { timeout: 120000 }));
    if (output.ok === false || output.status === 'failed') throw new Error(`MAH could not complete ${args.slice(0, 3).join(' ')}: ${output.error?.code || 'see MAH'}`);
    return output;
  };
  const gitEnv = { ...process.env, GIT_AUTHOR_NAME: 'Opportunity Pet setup', GIT_AUTHOR_EMAIL: 'setup@localhost.invalid', GIT_COMMITTER_NAME: 'Opportunity Pet setup', GIT_COMMITTER_EMAIL: 'setup@localhost.invalid' };
  const git = (cwd, args) => run('git', ['-C', cwd, ...args], { env: gitEnv });
  const pushLocal = async cwd => {
    const remote = (await git(cwd, ['remote', 'get-url', 'origin'])).trim();
    if (!path.isAbsolute(remote) || !canonicalDestination(remote).startsWith(canonicalDestination(state.remoteRoot) + path.sep)) throw new Error('Setup only pushes to its own local Git remote.');
    await git(cwd, ['push', '--quiet', 'origin', 'main']);
  };
  if (!state) {
    await run('git', ['--version']);
    fs.mkdirSync(path.dirname(projectRoot), { recursive: true });
    const remoteRoot = path.join(path.dirname(projectRoot), '.opportunity-pet-remotes', randomUUID());
    log('Creating an independent MAH project with local Git remotes…');
    const created = await mah(['project', 'create', projectRoot, '--display-name', 'Opportunity Pet', '--component-id', 'app', '--component-remote-root', remoteRoot, '--reason', 'Initialize source-based Opportunity Pet; no agent tasks', '--yes', '--format', 'json']);
    state = { kind: SETUP_KIND, version: 1, projectId: created.project_id, remoteRoot, populated: false, ready: false };
    save(stateFile, state);
  }
  const descriptor = read(path.join(projectRoot, '.mah-project/project.json'));
  if (!descriptor || descriptor.project_id !== state.projectId || descriptor.components?.find(item => item.component_id === 'app')?.path !== 'components/app') throw new Error('The saved setup does not match this project. No files were changed.');
  // MAH create defaults can allow Evolution. Disable them before exposing a launcher.
  if (!state.ready) {
    const patch = path.join(projectRoot, '.mah/opportunity-pet-source/automation-off.json');
    save(patch, { automation_enabled: false, auto_release_between_rounds: false });
    await mah(['evolve', 'config', 'patch-automation', '--payload-file', patch, ...scope]);
    const config = await mah(['evolve', 'config', 'show', ...scope]);
    if (config.automation_enabled !== false || config.auto_release_between_rounds !== false) throw new Error('Could not confirm Automatic Evolution and automatic release are off. Setup stopped before launch.');
  }
  const appRoot = path.join(projectRoot, 'components/app');
  if (!state.populated) {
    log('Installing a clean application source snapshot…');
    const archive = path.join(projectRoot, '.mah/opportunity-pet-source/source.tar');
    try {
      // A Git checkout exports only committed files, never local photos, tasks or node_modules.
      const repositoryRoot = (await git(sourceRoot, ['rev-parse', '--show-toplevel'])).trim();
      if (!repositoryRoot || fs.realpathSync(repositoryRoot) !== sourceRoot) throw new Error('Source archive is not a standalone Git checkout.');
      state.sourceRevision = (await git(sourceRoot, ['rev-parse', 'HEAD'])).trim();
      await git(sourceRoot, ['archive', '--format=tar', '--output', archive, 'HEAD']);
      await run('/usr/bin/tar', ['-xf', archive, '-C', appRoot]);
      fs.rmSync(archive, { force: true });
    } catch (error) {
      if (fs.existsSync(path.join(sourceRoot, '.git'))) throw error;
      // Official GitHub source archives have no .git. Copy only the application directories.
      for (const name of ['src', 'assets', 'skills', 'scripts', 'docs', 'build', 'package.json', 'package-lock.json', 'README.md', 'LICENSE', '.gitignore', 'distribution', 'electron-builder.beta.cjs', 'electron-builder.signed.cjs']) {
        const input = path.join(sourceRoot, name);
        if (fs.existsSync(input)) fs.cpSync(input, path.join(appRoot, name), { recursive: true, filter: file => !['.git', 'node_modules', 'release', 'work', '.mah', '.source-setup'].includes(path.basename(file)) });
      }
    }
    await git(appRoot, ['add', '--all']);
    const changes = (await git(appRoot, ['status', '--porcelain'])).trim();
    if (changes) await git(appRoot, ['-c', 'core.hooksPath=/dev/null', 'commit', '-m', 'Install Opportunity Pet source']);
    await pushLocal(appRoot);
    state.populated = true; save(stateFile, state);
  } else log('Existing project found; keeping its application source and user choices.');
  log('Installing locked dependencies and the official single-architecture Electron runtime…');
  const installEnv = { ...process.env, PATH: path.dirname(nodePath) + path.delimiter + (process.env.PATH || '') };
  delete installEnv.ELECTRON_RUN_AS_NODE;
  if (npmScript && fs.existsSync(npmScript)) await run(nodePath, [npmScript, 'ci', '--no-audit', '--no-fund'], { cwd: appRoot, env: installEnv, timeout: 600000 });
  else await run('npm', ['ci', '--no-audit', '--no-fund'], { cwd: appRoot, env: installEnv, timeout: 600000 });
  await run(nodePath, [path.join(appRoot, 'node_modules/electron/install.js')], { cwd: appRoot, env: installEnv, timeout: 600000 });
  const electron = require(path.join(appRoot, 'node_modules/electron'));
  if (!fs.existsSync(electron)) throw new Error('Electron did not finish downloading. Check network access, then rerun setup.');
  const launcher = path.join(projectRoot, '.mah/opportunity-pet-source/open-iron.js');
  const launchConfig = path.join(projectRoot, '.mah/opportunity-pet-source/launch.json');
  save(launchConfig, { nodePath, path: process.env.PATH || '' });
  fs.writeFileSync(launcher, `const path=require('node:path');\nconst root=path.resolve(__dirname,'../..');\nconst config=require('./launch.json');\nrequire(path.join(root,'components/app/scripts/launch-from-mah.js')).launchFromMah({appRoot:path.join(root,'components/app'),projectRoot:root,launchPath:config.path,nodePath:config.nodePath}).catch(error=>{console.error(error.message);process.exitCode=1;});\n`);
  const quote = value => "'" + value.replace(/'/g, "'\\''") + "'";
  save(path.join(projectRoot, '.mah/opportunity-pet-source/package.json'), { private: true, scripts: { start: `exec ${quote(nodePath)} ${quote(launcher)}` } });
  const listed = await mah(['project', 'entry', 'list', '--project-root', projectRoot, '--format', 'json']);
  const entries = Array.isArray(listed) ? listed : listed.entries || [];
  const mode = entries.some(entry => entry.id === 'opportunity-pet') ? 'update' : 'register';
  await mah(['project', 'entry', mode, 'opportunity-pet', '--project-root', projectRoot, '--label', 'Open Iron', '--kind', 'cli', '--target', 'npm', `--arg=--prefix=${path.dirname(launcher)}`, '--arg=run', '--arg=start', '--open-mode', 'external', '--launch-mode', 'detached', '--component-id', 'app', '--description', 'Open the desktop opportunity pet. Research starts only after Start scouting.', '--enabled', '--priority', '100', '--reason', 'Use the local Node.js and official Electron runtime', '--yes', '--format', 'json']);
  if (!state.ready) {
    const changed = (await git(projectRoot, ['status', '--porcelain', '--', '.mah-project/project-entries.json'])).trim();
    if (changed) {
      await git(projectRoot, ['add', '.mah-project/project-entries.json']);
      await git(projectRoot, ['-c', 'core.hooksPath=/dev/null', 'commit', '--only', '.mah-project/project-entries.json', '-m', 'Add Open Iron source launcher']);
      await pushLocal(projectRoot);
    }
    await mah(['project', 'repair-local', '--project-root', projectRoot, '--reason', 'Confirm unused source project queue anchor without starting tasks', '--yes', '--format', 'json']);
  }
  const validated = await mah(['project', 'validate', '--project-root', projectRoot, '--format', 'json']);
  if (validated.ok !== true) throw new Error('MAH project validation did not pass.');
  state.ready = true; state.nodePath = nodePath; save(stateFile, state);
  log(`Ready. In MAH choose Open Project → ${projectRoot}, then click Open Iron.`);
  log('No search task or Automatic Evolution was started. Future launches use the MAH sidebar; no terminal is needed.');
  log('The official Electron runtime is used unchanged. macOS or administrator policies can still require confirmation.');
  return { projectRoot, appRoot, nodePath, electron, projectId: state.projectId, entryKind: 'cli', fresh: !entries.length };
}
module.exports = { setupSource };
if (require.main === module) setupSource({ projectRoot: process.argv[2] || undefined }).catch(error => { console.error(error.message); process.exitCode = 1; });
