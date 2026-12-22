const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { runMahCli } = require('./mah-project');
const { requirementDraft } = require('./mah-requirement');
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const hash = value => createHash('sha256').update(value).digest('hex');
const canonical = root => { try { return fs.realpathSync(root); } catch { return path.resolve(root); } };
const projectLabel = root => { try { return JSON.parse(fs.readFileSync(path.join(root, '.mah-project/project.json'), 'utf8')).display_name || path.basename(root); } catch { return path.basename(root); } };
const message = (state, title, instruction, where = '') => ({ state, title, instruction, where });
const pasteMessage = () => message('manual_paste', 'Your English draft is ready to paste', 'In MAH open Home → Propose a New Requirement. Paste into Describe your need, edit it, then choose Submit Proposal yourself. Nothing has been submitted. Use Make this happen again if you need to copy the draft again.', 'Home → Propose a New Requirement');

function progressState({ task, requirement: req, config, cases = [] }) {
  const planIds = Array.isArray(req?.planning?.plan_ids) ? req.planning.plan_ids : [];
  const refs = new Set([task && `task:${task.task_id}`, req && `requirement:${req.requirement_id}`,
    ...planIds.map(id => `plan:${id}`), ...(req?.planning?.feature_ids || []).map(id => `feature:${id}`)].filter(Boolean));
  const help = cases.map(item => item.case || item).find(item => item.status === 'open' &&
    [item.source?.scope_ref, ...(item.source?.source_refs || [])].some(ref => refs.has(ref)) &&
    item.semantic_dedupe_key !== `requirement-review:${req?.requirement_id}`);
  if (help) return { ...message('needs_input', 'MAH needs your input', 'Open Home and handle the item shown in Needs Your Help.', 'Home → Needs Your Help'), helpTitle: help.title };
  if (req) {
    if (req.status === 'pending_review') {
      if (req.planning_preview?.error_code || (Array.isArray(req.available_actions) && !req.available_actions.includes('approve'))) return message('proposal_attention', 'The proposal needs attention', 'Open this requirement and review the planning issue before approval.', 'Requirements');
      const review = cases.map(item => item.case || item).some(item => item.status === 'open' && item.semantic_dedupe_key === `requirement-review:${req.requirement_id}`);
      return message('awaiting_review', 'Your proposal is ready to review', review
        ? 'Open Home. Near the top, review this proposal in Needs Your Help. Approve it, request changes or reject it in MAH.'
        : 'Open this proposal in Requirements to review it. Approval stays in MAH.', review ? 'Home → Needs Your Help' : 'Requirements');
    }
    if (['rejected', 'archived', 'superseded'].includes(req.status)) return message('closed', `Requirement ${req.status}`, 'Review the decision in MAH, or choose another opportunity. No new work is started by the pet.', 'Requirements');
    if (req.status === 'draft') return message('proposal_draft', 'The proposal is still a draft', 'Read the preparation task in Workbench. A reviewable proposal has not been confirmed yet.', 'Workbench');
    if (req.status !== 'approved') return message('unknown', 'Check this requirement in MAH', 'Its current state is not supported by this version of the pet.', 'Requirements');
    if (!req.planning || !Array.isArray(req.planning.plan_ids)) return message('plans_unconfirmed', 'Approved; plans are not confirmed', 'Open Requirements and Plans to check whether approval and planning finished successfully.', 'Requirements → Plans');
    const delivery = req.delivery;
    if (!planIds.length) return message(delivery?.state === 'delivered' ? 'applied_without_plan' : 'no_plan', 'Approved with no implementation plan recorded', 'Review the requirement outcome in MAH. Some changes apply without creating implementation work.', 'Requirements');
    const plans = delivery?.plans;
    if (!Array.isArray(plans) || planIds.some(id => !plans.some(plan => plan.plan_id === id && plan.state !== 'missing')) || delivery.state === 'plan_missing') {
      return message('plans_unconfirmed', 'Approved; plan readback needs attention', 'Open Plans and Requirements to check the recorded plans. The pet cannot confirm they are available.', 'Plans');
    }
    if (delivery.state === 'delivered') return message('delivered', 'The planned work is delivered', 'View the delivered results in Requirements and Plans. Check Home for any remaining decisions.', 'Requirements → Plans');
    if (['blocked', 'stopped'].includes(delivery.state)) return message('execution_attention', 'The planned work needs attention', 'Open Plans to inspect the blocker or stopped work. Handle any related item in Home → Needs Your Help.', 'Plans → Home');
    if (delivery.state === 'in_progress') return message('in_progress', 'MAH is working on the approved plan', 'View work progress in Home or Plans. The pet will update when MAH reports a change.', 'Home → Work Queue / Plans');
    if (delivery.state !== 'not_started') return message('unknown', 'Plans found; check execution in MAH', 'The latest execution state could not be interpreted.', 'Plans');
    if (!config || typeof config.automation_enabled !== 'boolean') return message('automation_unconfirmed', 'Plans found; execution settings are unavailable', 'Review the plans, then inspect Automation on Home. The pet has not changed any setting.', 'Plans → Home');
    if (config.halted === true) return message('project_halted', 'Project execution is paused', 'Review the project pause in MAH before choosing how to continue.', 'Home → Automation');
    if (!config.automation_enabled || config.workflows?.implementation?.enabled === false) return message('choose_execution', 'Review your approved plans and choose how to start', 'Open Plans first. On Home, use Move a Plan Forward for a manual run, or turn on Automatic Evolution and check Round Settings → Implementation yourself.', 'Plans → Home → Automation');
    if (config.workflows?.implementation?.enabled !== true) return message('automation_unconfirmed', 'Check Implementation in MAH', 'Automatic Evolution is on, but its Implementation setting is not confirmed. Review Round Settings and plan prerequisites.', 'Home → Automation → Round Settings');
    return message('awaiting_execution', 'Automatic Evolution is on; work has not started', 'Check Plans for timing, prerequisites and blockers. Enabled automation does not mean this plan is already running.', 'Plans → Home');
  }
  if (!task) return message('submission_unconfirmed', 'Your draft is ready; submission is not confirmed', 'Review or submit it in MAH. If you already submitted or edited it, link the actual task or requirement below instead of submitting again.', 'Requirements → Propose a New Requirement');
  if (['waiting', 'queued', 'running'].includes(task.status)) return message('preparing', 'MAH is preparing your proposal', 'Open Workbench to view the preparation task. A proposal awaiting approval has not been confirmed yet.', 'Workbench');
  if (task.status === 'completed') return message('no_proposal_confirmed', 'Preparation finished; no proposal is linked yet', 'Read the task result in Workbench. It may refer to an existing requirement. Link that requirement below if appropriate.', 'Workbench → Requirements');
  return message('task_attention', 'The preparation task needs attention', 'Open the task in Workbench to inspect its status. Check Home for any request for your input.', 'Workbench → Home');
}

function createOpportunityProgress({ userDataPath, run = runMahCli, now = Date.now }) {
  const directory = path.join(userDataPath, 'mah-opportunity-progress');
  const pending = new Map();
  const cache = new Map();
  const key = (root, id) => hash(`${canonical(root)}\n${id}`);
  const file = (root, id) => path.join(directory, `${key(root, id)}.json`);
  function current(root, id) {
    if (!root || !id) return null;
    try { const record = JSON.parse(fs.readFileSync(file(root, id), 'utf8')); return record.opportunityId === id && canonical(record.projectRoot) === canonical(root) ? record : null; } catch { return null; }
  }
  function save(record) {
    fs.mkdirSync(directory, { recursive: true });
    const target = file(record.projectRoot, record.opportunityId);
    fs.writeFileSync(`${target}.tmp`, JSON.stringify(record), { mode: 0o600 });
    fs.renameSync(`${target}.tmp`, target);
  }
  function begin({ projectRoot, payload, startedAt = now(), manualPaste = false }) {
    const draft = requirementDraft(payload);
    const opportunityId = payload.opportunity.id;
    const prior = current(projectRoot, opportunityId);
    const record = prior?.draft === draft ? prior : { projectRoot: canonical(projectRoot), opportunityId, draft, startedAt };
    if (manualPaste) record.manualPaste = true;
    else { record.preparedAt = now(); delete record.manualPaste; }
    save(record);
    cache.delete(key(projectRoot, opportunityId));
    return record;
  }
  // All remote calls in this module are reads. Local linking never approves or runs work.
  async function read(cli, projectRoot, command) {
    const signature = command.slice(0, command[0] === 'evolve' ? 3 : 2).join(' ');
    if (!['task list', 'task show', 'evolve requirement list', 'evolve config show', 'evolve help-case list'].includes(signature)) throw new Error('Read-only command required');
    const result = await run(cli, [...command, '--cwd', projectRoot, '--format', 'json']);
    if (!result || result.ok === false || result.error) throw new Error('MAH state unavailable');
    const root = result.project_root || result.root_dir;
    if (root && canonical(root) !== canonical(projectRoot)) throw new Error('Project mismatch');
    return result;
  }
  async function refresh({ cli, projectRoot, opportunityId }) {
    let record = current(projectRoot, opportunityId);
    if (!record && projectRoot && opportunityId) {
      // Older versions saved drafts without a progress receipt. Recover conservatively.
      for (const root of new Set([projectRoot, canonical(projectRoot)])) {
        const legacy = path.join(userDataPath, 'mah-requirement-drafts', `${hash(`${root}\n${opportunityId}`)}.txt`);
        try {
          const draft = fs.readFileSync(legacy, 'utf8');
          if (!draft.trim()) continue;
          record = { projectRoot: canonical(projectRoot), opportunityId, draft, startedAt: fs.statSync(legacy).mtimeMs };
          save(record); break;
        } catch { /* No legacy draft for this project/opportunity. */ }
      }
    }
    if (!record) return { tracked: false, state: 'not_started' };
    const base = { tracked: true, opportunityId, projectName: projectLabel(projectRoot),
      taskId: record.taskId, requirementId: record.requirementId, checkedAt: new Date(now()).toISOString() };
    const unavailable = () => ({ ...base, ...(record.manualPaste && !record.taskId && !record.requirementId ? pasteMessage() : message('unavailable', 'MAH progress is unavailable', 'Open MAH to inspect the latest state, or refresh later. No approval or automation setting was changed.', 'MAH')),
      lastConfirmed: record.lastConfirmed && { title: record.lastConfirmed.title, checkedAt: record.lastConfirmed.checkedAt } });
    if (!cli) return unavailable();
    const results = await Promise.allSettled([
      read(cli, projectRoot, ['task', 'list']), read(cli, projectRoot, ['evolve', 'requirement', 'list']),
      read(cli, projectRoot, ['evolve', 'config', 'show']), read(cli, projectRoot, ['evolve', 'help-case', 'list', '--home'])
    ]);
    const value = index => results[index].status === 'fulfilled' ? results[index].value : null;
    const taskList = value(0), requirementList = value(1), config = value(2), help = value(3);
    if (!requirementList || !Array.isArray(requirementList.requirements)) return unavailable();
    const requirements = requirementList.requirements.filter(req => UUID.test(req.requirement_id || ''));
    const tasks = Array.isArray(taskList?.tasks) ? taskList.tasks.filter(task => UUID.test(task.task_id || '')) : [];
    let task;
    if (record.taskId) {
      task = tasks.find(item => item.task_id === record.taskId);
      if (!task) {
        try { const shown = await read(cli, projectRoot, ['task', 'show', record.taskId]); if (shown.task?.task_id === record.taskId) task = shown.task; } catch { /* Requirement readback can remain independently available. */ }
      }
    } else if (!record.requirementId) {
      const matches = tasks.filter(item => Number.isFinite(Date.parse(item.created_at)) && Date.parse(item.created_at) >= record.startedAt - 5000 && typeof item.description === 'string' && item.description.includes(record.draft));
      if (matches.length === 1) { task = matches[0]; record.taskId = task.task_id; }
    }
    if (task?.savedRequirement?.requirement_id && !record.requirementId) record.requirementId = task.savedRequirement.requirement_id;
    let requirement = record.requirementId ? requirements.find(req => req.requirement_id === record.requirementId) : null;
    if (!requirement && !record.requirementId && record.taskId) {
      const matches = requirements.filter(req => req.trace_id === record.taskId);
      if (matches.length === 1) { requirement = matches[0]; record.requirementId = requirement.requirement_id; }
    }
    const candidates = [
      ...tasks.filter(item => Date.parse(item.created_at) >= record.startedAt - 5000).map(item => ({ kind: 'task', id: item.task_id, title: String(item.title || 'Preparation task').slice(0, 240), createdAt: item.created_at })),
      ...requirements.map(req => ({ kind: 'requirement', id: req.requirement_id, title: String(req.content?.title || 'Requirement').slice(0, 240), handle: req.handle || '', status: req.status }))
    ];
    let state;
    if (record.requirementId && !requirement) state = message('requirement_missing', 'The linked requirement is unavailable', 'Open Requirements to inspect it, or choose the correct record below. The pet will not substitute another proposal.', 'Requirements');
    else if (record.taskId && !task && !requirement) return { ...unavailable(), candidates };
    else if (!record.taskId && !record.requirementId && !taskList) return unavailable();
    else state = progressState({ task, requirement, config, cases: Array.isArray(help) ? help : [] });
    if (!task && !requirement && !record.taskId && !record.requirementId) {
      if (record.manualPaste) state = pasteMessage();
      else if (!record.preparedAt) state = message('preparation_unconfirmed', 'A saved opportunity needs confirmation', 'If you submitted it in MAH, link the actual task or requirement below. Otherwise use Make this happen to prepare its draft.', 'MAH');
    }
    const result = { ...base, ...state, taskId: record.taskId, requirementId: record.requirementId,
      taskTitle: task?.title, requirementTitle: requirement?.content?.title,
      planCount: requirement?.planning?.plan_ids?.length || 0, candidates,
      partialRead: !taskList || !config || !help };
    record.lastConfirmed = { title: result.title, checkedAt: result.checkedAt };
    save(record);
    return result;
  }
  async function get(options) {
    const requestKey = key(options.projectRoot || '.', options.opportunityId || '');
    if (pending.has(requestKey)) return pending.get(requestKey);
    const saved = cache.get(requestKey);
    if (!options.force && saved && now() - saved.at < 30000) return saved.result;
    const request = refresh(options);
    pending.set(requestKey, request);
    try { const result = await request; cache.set(requestKey, { at: now(), result }); return result; }
    finally { pending.delete(requestKey); }
  }
  return {
    begin, current, refresh: get,
    async bind(options) {
      if (!['task', 'requirement'].includes(options.kind) || !UUID.test(options.id || '')) throw new Error('Choose an actual MAH task or requirement.');
      const result = await get({ ...options, force: true });
      if (!result.candidates?.some(item => item.id === options.id && item.kind === options.kind)) throw new Error('This record could not be confirmed in the current project. Refresh and try again.');
      const record = current(options.projectRoot, options.opportunityId);
      if (!record) throw new Error('Prepare this opportunity in MAH first.');
      record.taskId = options.kind === 'task' ? options.id : undefined;
      record.requirementId = options.kind === 'requirement' ? options.id : undefined;
      save(record);
      cache.delete(key(options.projectRoot, options.opportunityId));
      return get({ ...options, force: true });
    }
  };
}
module.exports = { createOpportunityProgress, progressState };
