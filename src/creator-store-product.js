const { execFile } = require('node:child_process');
const { copyFile, mkdir, mkdtemp, rm } = require('node:fs/promises');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const templates = path.join(__dirname, 'creator-store');

async function buildCreatorStoreProduct(outputRoot, { platform = process.platform, runCommand = run } = {}) {
  const root = path.resolve(outputRoot);
  await mkdir(root, { recursive: true });
  const output = await mkdtemp(path.join(root, 'Client Portal Kit '));
  try {
    const product = path.join(output, 'product');
    const storefront = path.join(output, 'storefront.html');
    const zip = path.join(output, 'freelance-client-portal-kit.zip');
    const guide = path.join(product, 'START-HERE.txt');
    await mkdir(product);
    await Promise.all([
      copyFile(path.join(templates, 'index.html'), path.join(product, 'index.html')),
      copyFile(path.join(templates, 'START-HERE.txt'), guide),
      copyFile(path.join(templates, 'storefront.html'), storefront)
    ]);

    if (platform === 'win32') {
      await runCommand('powershell.exe', [
        '-NoProfile', '-NonInteractive', '-Command',
        'Compress-Archive -LiteralPath @("index.html", "START-HERE.txt") -DestinationPath $env:OPPORTUNITY_PET_PRODUCT_ZIP -ErrorAction Stop'
      ], { cwd: product, timeout: 15000, env: { ...process.env, OPPORTUNITY_PET_PRODUCT_ZIP: zip } });
    } else {
      await runCommand('zip', ['-q', zip, 'index.html', 'START-HERE.txt'], { cwd: product, timeout: 15000 });
    }
    return { output, storefront, zip, guide };
  } catch (error) {
    await rm(output, { recursive: true, force: true });
    throw error;
  }
}

module.exports = { buildCreatorStoreProduct };
