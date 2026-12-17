const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { createHash } = require('node:crypto');
const { buildCreatorStoreProduct } = require('../src/creator-store-product');
const { saveMahOpportunity, submitMahOpportunityTask } = require('../src/mah-project');

const run = promisify(execFile);
const templates = path.join(__dirname, '..', 'src', 'creator-store');
const payload = {
  opportunity: { id: 'creator-store-launch-kit', title: 'Creator Store Launch Kit' }
};

(async () => {
  // Spaces, Unicode and shell metacharacters must survive both compression commands.
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "creator store 中文 & ' $ "));
  try {
    const saved = saveMahOpportunity(payload, { projectRoot: root });
    const calls = [];
    const receipt = await submitMahOpportunityTask(saved, {
      cli: 'unused-mah', projectRoot: root,
      run: async (cli, args) => {
        assert.equal(cli, 'unused-mah');
        calls.push(args);
        if (args[1] === 'show') return { error: { code: 'task_not_found' } };
        return { task_id: args[args.indexOf('--task-id') + 1] };
      }
    });
    assert.equal(receipt.status, 'submitted');
    const submit = calls[1];
    const attachments = submit.flatMap((arg, i) => arg === '--attach' ? [submit[i + 1]] : []);
    assert.deepEqual(attachments.map(file => path.basename(file)), [
      path.basename(saved.recordPath), 'product-delivery.json', 'START-HERE.txt', 'storefront.html'
    ]);
    const [, deliveryPath, guide, storefront] = attachments;
    const output = path.dirname(deliveryPath);
    const delivery = JSON.parse(await fs.readFile(deliveryPath, 'utf8'));
    assert.equal(delivery.version, 1);
    assert.equal(delivery.encoding, 'base64');
    assert.equal(delivery.filename, 'freelance-client-portal-kit.zip');
    const archive = Buffer.from(delivery.data, 'base64');
    assert.equal(createHash('sha256').update(archive).digest('hex'), delivery.sha256);
    assert.deepEqual(archive, await fs.readFile(path.join(output, delivery.filename)));
    // Restore solely from the task attachment, without using the original local ZIP.
    const zip = path.join(root, delivery.filename);
    await fs.writeFile(zip, archive);
    assert.equal(path.dirname(output), path.dirname(saved.recordPath));
    assert.equal(JSON.parse(await fs.readFile(attachments[0], 'utf8')).opportunity.id, payload.opportunity.id);
    assert.equal(await fs.readFile(guide, 'utf8'), await fs.readFile(path.join(templates, 'START-HERE.txt'), 'utf8'));
    const preview = await fs.readFile(storefront, 'utf8');
    for (const match of preview.matchAll(/href="([^"]+)"/g)) {
      assert.ok((await fs.stat(path.join(output, match[1]))).isFile(), `Broken local preview link: ${match[1]}`);
    }
    assert.ok(submit.includes('--no-write'));
    assert.equal(submit[submit.indexOf('--cwd') + 1], root);
    const description = submit[submit.indexOf('--description') + 1];
    assert.match(description, /user-visible artifacts/);
    assert.match(description, /sibling product\//);
    assert.match(description, /verify the decoded bytes against its sha256/);
    assert.match(description, /do not modify the source project, publish, contact customers, or charge money/);

    // Extract the real archive and compare bytes, rather than only testing its filename.
    const extracted = path.join(root, 'extracted');
    if (process.platform === 'win32') {
      await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        'Expand-Archive -LiteralPath $env:TEST_PRODUCT_ZIP -DestinationPath $env:TEST_PRODUCT_OUTPUT -ErrorAction Stop'
      ], { env: { ...process.env, TEST_PRODUCT_ZIP: zip, TEST_PRODUCT_OUTPUT: extracted }, timeout: 15000 });
    } else {
      await run('unzip', ['-q', zip, '-d', extracted], { timeout: 15000 });
    }
    assert.deepEqual((await fs.readdir(extracted)).sort(), ['START-HERE.txt', 'index.html']);
    for (const file of ['index.html', 'START-HERE.txt']) {
      assert.deepEqual(await fs.readFile(path.join(extracted, file)), await fs.readFile(path.join(templates, file)));
    }

    // A confirmed task is recovered before building or submitting anything again.
    const noBuild = async () => { throw new Error('Unexpected product build'); };
    const beforeRetry = await fs.readdir(path.dirname(saved.recordPath));
    const recovered = await submitMahOpportunityTask(saved, {
      cli: 'unused-mah', projectRoot: root, buildProduct: noBuild,
      run: async (_cli, args) => {
        assert.equal(args[1], 'show');
        assert.equal(args[2], receipt.id);
        return { ok: true, task: { task_id: receipt.id, title: receipt.title, status: 'running' } };
      }
    });
    assert.equal(recovered.status, 'running');
    assert.deepEqual(await fs.readdir(path.dirname(saved.recordPath)), beforeRetry);

    // Other opportunities still submit only their context and never build this product.
    const generic = saveMahOpportunity({ opportunity: { id: 'another-lead', title: 'Another lead' } }, { userDataPath: root });
    await submitMahOpportunityTask(generic, {
      cli: 'unused-mah', projectRoot: root, buildProduct: noBuild,
      run: async (_cli, args) => {
        if (args[1] === 'show') return { error: { code: 'task_not_found' } };
        assert.deepEqual(args.flatMap((arg, i) => arg === '--attach' ? [args[i + 1]] : []), [generic.recordPath]);
        assert.match(args[args.indexOf('--description') + 1], /smallest useful experiment/);
        return { task_id: args[args.indexOf('--task-id') + 1] };
      }
    });

    // Neither lookup nor build failures may dispatch an incomplete task.
    for (const failure of ['lookup', 'build', 'receipt']) {
      await assert.rejects(submitMahOpportunityTask(saved, {
        cli: 'unused-mah', projectRoot: root,
        buildProduct: async () => {
          assert.equal(failure, 'build');
          throw new Error('Compression failed');
        },
        run: async (_cli, args) => {
          assert.equal(args[1], 'show');
          assert.equal(args[2], receipt.id);
          if (failure === 'lookup') return { error: { code: 'offline' } };
          if (failure === 'receipt') return { ok: true, task: { task_id: 'wrong-task' } };
          return { error: { code: 'task_not_found' } };
        }
      }), failure === 'build' ? /Compression failed/ : /could not check/);
    }
    await assert.rejects(submitMahOpportunityTask(generic, {
      cli: 'unused-mah', projectRoot: root,
      run: async (_cli, args) => args[1] === 'show'
        ? { error: { code: 'task_not_found' } } : { task_id: 'wrong-task' }
    }), /did not return a task receipt/);

    // Exercise command selection and cleanup on every host, including the Windows branch.
    for (const platform of ['darwin', 'linux', 'win32']) {
      const failedRoot = path.join(root, `failed-${platform}`);
      await assert.rejects(buildCreatorStoreProduct(failedRoot, {
        platform,
        runCommand: async (command, args, options) => {
          assert.equal(options.timeout, 15000);
          assert.equal(path.basename(options.cwd), 'product');
          if (platform === 'win32') {
            assert.equal(command, 'powershell.exe');
            assert.match(args.at(-1), /Compress-Archive -LiteralPath/);
            assert.match(args.at(-1), /\$env:OPPORTUNITY_PET_PRODUCT_ZIP/);
            assert.equal(path.dirname(options.env.OPPORTUNITY_PET_PRODUCT_ZIP), path.dirname(options.cwd));
            assert.ok(!args.at(-1).includes(root), 'Paths must be passed as data, not PowerShell code.');
          } else {
            assert.equal(command, 'zip');
            assert.deepEqual(args.slice(2), ['index.html', 'START-HERE.txt']);
            assert.equal(path.dirname(args[1]), path.dirname(options.cwd));
          }
          throw new Error('Archive command unavailable');
        }
      }), /Archive command unavailable/);
      assert.deepEqual(await fs.readdir(failedRoot), [], 'Failed builds must remove partial output.');
    }
    console.log('Verified Creator Store ZIP extraction, guide, preview links, MAH attachments, task recovery, failure boundaries and platform compression commands.');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
