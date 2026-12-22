const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { requirementDraft, saveRequirementDraft, copyRequirementDraft, openMahRequirement } = require('../src/mah-requirement');
const payload = { opportunity: { id: 'real-request', title: 'A public design request', summary: 'The owner needs a landing page.', smallestExperiment: 'A scoped first-page prototype', risk: 'Confirm payment and usage rights.', provenance: { sourceUrl: 'https://example.com/original', checkedAt: '2026-12-18T01:00:00Z', status: 'Needs verification', budgetEvidence: '$100 advertised' } }, scoutingPreferences: { role: 'designer', interests: ['services'] } };
(async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-requirement-test-'));
  try {
    const draft = saveRequirementDraft(payload, { userDataPath: directory, projectRoot: '/project with spaces' });
    const content = fs.readFileSync(draft.draftPath, 'utf8');
    assert.match(content, /A scoped first-page prototype/);
    assert.match(content, /https:\/\/example.com\/original/);
    assert.match(content, /\$100 advertised/);
    assert.match(content, /Confirm payment and usage rights/);
    assert.match(content, /prepare a requirement proposal for me to review/);
    let copied = '';
    assert.equal(copyRequirementDraft(draft, value => { copied = value; }).draftCopied, true);
    assert.equal(copied, content, 'manual fallback copies the complete English draft');
    assert.throws(() => copyRequirementDraft({ ...draft, digest: 'incorrect' }, () => assert.fail('must not copy a changed draft')));
    assert.equal(saveRequirementDraft(payload, { userDataPath: directory, projectRoot: '/project with spaces' }).draftPath, draft.draftPath);
    assert.notEqual(saveRequirementDraft(payload, { userDataPath: directory, projectRoot: '/other project' }).draftPath, draft.draftPath);
    assert.match(requirementDraft({ opportunity: { id: 'example', title: 'Example' } }), /example idea, not a verified public request/);
    const options = { applicationPath: '/Applications/MAH.app', projectRoot: '/project with spaces', ...draft, packaged: true, resourcesPath: '/app/Resources', platform: 'darwin' };
    const result = await openMahRequirement({ ...options, nativePrepare: async (applicationPath, projectRoot, actualContent) => {
      assert.equal(applicationPath, options.applicationPath);
      assert.equal(projectRoot, options.projectRoot);
      assert.equal(actualContent, content);
      return { requirementPrepared: true, verifiedDraftSHA256: draft.digest, submitted: false };
    } });
    assert.equal(result.requirementPrepared, true);
    for (const output of [{ requirementPrepared: true, verifiedDraftSHA256: 'wrong', submitted: false }, { requirementPrepared: true, verifiedDraftSHA256: draft.digest, submitted: true }, { requirementPrepared: false, reason: 'draft_has_text' }, { requirementPrepared: false, reason: 'accessibility_required' }]) {
      assert.equal((await openMahRequirement({ ...options, nativePrepare: async () => output })).requirementPrepared, false);
    }
    assert.equal((await openMahRequirement({ ...options, platform: 'win32', nativePrepare: () => assert.fail('must not run') })).reason, 'unsupported_platform');
    assert.equal((await openMahRequirement({ ...options, draftPath: 'relative', nativePrepare: () => assert.fail('must not run') })).reason, 'invalid_target');
    const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
    const handler = main.split('async function handOffOpportunity')[1].split("ipcMain.handle('mah:open-opportunity'")[0];
    assert.doesNotMatch(handler, /submitMahOpportunityTask|task.*submit|requirement.*publish/);
    console.log('Requirement draft: sourced/editable context, example labels, per-project isolation, exact content acknowledgement, user-submit boundary and permission/error recovery passed.');
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
