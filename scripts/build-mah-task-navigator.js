const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const execFile = promisify(require('node:child_process').execFile);

async function build(arch = process.arch) {
  if (process.platform !== 'darwin') return null;
  if (!['arm64', 'x64'].includes(arch)) throw new Error('Unsupported Mac architecture');
  const source = path.join(__dirname, '../src/native/mah-task-navigator.swift');
  const target = path.join(__dirname, '../work/native', arch, 'MahTaskNavigator');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target) || fs.statSync(source).mtimeMs > fs.statSync(target).mtimeMs) {
    await execFile('/usr/bin/swiftc', ['-Onone', '-module-cache-path', path.join(path.dirname(target), 'module-cache'), '-target', `${arch === 'x64' ? 'x86_64' : arch}-apple-macos11.0`, source, '-o', target], { timeout: 180000 });
  }
  return target;
}
async function buildBridge(arch = process.arch) {
  if (process.platform !== 'darwin') return null;
  if (!['arm64', 'x64'].includes(arch)) throw new Error('Unsupported Mac architecture');
  const source = path.join(__dirname, '../src/native/mah-requirement-bridge.mm');
  const target = path.join(__dirname, '../work/native', arch, 'MahRequirementBridge.node');
  const include = path.join(__dirname, '../src/native/node-api');
  const inputs = [source, ...fs.readdirSync(include).map(name => path.join(include, name))];
  if (fs.existsSync(target) && inputs.every(file => fs.statSync(file).mtimeMs <= fs.statSync(target).mtimeMs)) return target;
  let developerRoot = '';
  try { developerRoot = require('node:child_process').execFileSync('/usr/bin/xcode-select', ['--print-path'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch { /* Compilation is optional in source mode. */ }
  const compiler = [path.join(developerRoot, 'usr/bin/clang++'), path.join(developerRoot, 'Toolchains/XcodeDefault.xctoolchain/usr/bin/clang++')].find(file => developerRoot && fs.existsSync(file));
  if (!compiler) throw new Error('Automatic prefill needs Xcode Command Line Tools. The source app can copy the draft instead.');
  const { stdout: sdkPath } = await execFile('/usr/bin/xcrun', ['--sdk', 'macosx', '--show-sdk-path']);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await execFile(compiler, ['-isysroot', sdkPath.trim(), '-std=c++17', '-fobjc-arc', '-O1', '-bundle', '-undefined', 'dynamic_lookup',
    '-target', `${arch === 'x64' ? 'x86_64' : arch}-apple-macos11.0`, '-framework', 'Cocoa', '-framework', 'ApplicationServices',
    '-I', include, source, '-o', target], { timeout: 180000 });
  return target;
}
// electron-builder hook: compile for the package's architecture, not the build host.
module.exports = async context => {
  if (context.electronPlatformName === 'darwin') {
    const arch = require('builder-util').Arch[context.arch];
    await build(arch);
    await buildBridge(arch);
  }
};
module.exports.build = build;
module.exports.buildBridge = buildBridge;
if (require.main === module) build().then(file => console.log(file || 'Mac navigation helper skipped.')).catch(error => { console.error(error.message); process.exitCode = 1; });
