const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function verifyCoordinationSnapshot(root) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  const ref = 'refs/mah/remotes/origin/coordination';
  const anchor = git('show', '-s', '--format=%B', ref).match(/^MAH-Coordination-Main: ([a-f0-9]{40,64})$/m)?.[1];
  assert(anchor, 'An official coordination snapshot must name its main anchor.');
  // Official domain writers advance main without changing an empty Work Queue snapshot.
  // Native MAH accepts that unchanged snapshot when its declared main is an ancestor.
  git('merge-base', '--is-ancestor', anchor, 'HEAD');
  assert.equal(git('ls-tree', '-r', '--name-only', ref), '.mah-project/coordination/work-queue/anchors/g0.json', 'The distributed coordination ref must contain only its empty queue anchor.');
  return { anchor, emptyQueue: true };
}

function verifyDistributionRoadmap(root) {
  const read = relative => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
  assert.equal(fs.existsSync(path.join(root, '.mah')), false, 'Do not bundle personal MAH runtime or Tasks.');
  const evolution = '.mah-project/evolution';
  for (const folder of ['tasks', 'schedules', 'members']) {
    assert.equal(fs.existsSync(path.join(root, '.mah-project', folder)), false, `Do not bundle author ${folder}.`);
  }
  for (const folder of ['change-requests', 'change-request-deliveries', 'implementation-activations', 'help-cases', 'requirements', 'proposals', 'continuous-rounds']) {
    assert.equal(fs.existsSync(path.join(root, evolution, folder)), false, `Do not bundle author ${folder}.`);
  }
  const automation = read(`${evolution}/automation.json`);
  assert.equal(automation.automation_enabled, false);
  assert.equal(automation.auto_release_between_rounds, false);
  const plansRoot = path.join(root, evolution, 'plans');
  const plans = fs.readdirSync(plansRoot).filter(name => name.endsWith('.json')).map(name => read(`${evolution}/plans/${name}`));
  assert.equal(plans.length, 9, 'Bundle four core plans and five Later directions.');
  const core = plans.filter(plan => plan.status !== 'later');
  const later = plans.filter(plan => plan.status === 'later');
  assert.equal(core.length, 4);
  assert.equal(later.length, 5);
  assert(later.some(plan => plan.title === 'Personalized Pet — Build Your Own'));
  assert(core.some(plan => plan.title === 'Fixed Iron Desktop Companion'));
  assert(core.some(plan => plan.title === 'Daily Opportunity Scout'));
  assert(core.some(plan => plan.title === 'Continue Opportunities in MAH'));
  const planIds = new Set(plans.map(plan => plan.plan_id));
  const laterIds = new Set(later.map(plan => plan.plan_id));
  for (const plan of plans) {
    assert(['ready', 'later'].includes(plan.status), 'A clean download contains no started or delivered plans.');
    assert(!plan.step_states || Object.keys(plan.step_states).length === 0, 'Do not export step claims or delivery history.');
    const { contract } = read(`${evolution}/plans/contracts/${plan.plan_id}.json`);
    for (const dependency of contract.depends_on) {
      assert(planIds.has(dependency), 'Every prerequisite must exist in this copy.');
      if (!laterIds.has(plan.plan_id)) assert(!laterIds.has(dependency), 'No core plan may depend on a Later extension.');
    }
  }
  const featuresRoot = path.join(root, evolution, 'features');
  const features = fs.readdirSync(featuresRoot).filter(name => /^[a-f0-9-]{36}\.json$/i.test(name))
    .map(name => read(`${evolution}/features/${name}`));
  assert.equal(features.length, 5, 'A fresh download must have a populated Features catalog.');
  assert(features.every(feature => feature.verification_step), 'Catalog entries must retain unfinished verification.');
  for (const feature of features) {
    assert(planIds.has(feature.verification_step.plan_id));
    assert(feature.plans.every(link => planIds.has(link.plan_id) && link.role !== 'unspecified'));
    assert.equal(feature.requirement_ids.length, 0, 'No author approval lineage belongs in the template.');
  }
  const personal = features.find(feature => feature.title === 'Personalized Pet — Build Your Own');
  assert(personal && personal.plans.every(link => laterIds.has(link.plan_id)), 'Personalization belongs only to Later.');
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.(json|md)$/.test(entry.name)) {
        const content = fs.readFileSync(file, 'utf8');
        assert(!/[\u3400-\u9fff]/u.test(content), `Template content must be English: ${path.relative(root, file)}`);
        assert(!/\b(?:task|request|work):[0-9a-f-]{36}\b/i.test(content), 'Do not bundle author work references.');
        assert(!/\/(?:Users|private\/tmp)\//.test(content), 'No author machine paths belong in the template.');
      }
    }
  };
  walk(path.join(root, '.mah-project'));
  if (fs.existsSync(path.join(root, 'docs'))) walk(path.join(root, 'docs'));
  assert(fs.existsSync(path.join(root, 'docs/architecture/product-roadmap.md')));
  return { plans: plans.length, features: features.length, later: later.length, authorTasksIncluded: false, language: 'en' };
}

module.exports = { verifyDistributionRoadmap, verifyCoordinationSnapshot };
