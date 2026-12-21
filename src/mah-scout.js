const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { runMahCli } = require('./mah-project');

const SCOUT_TITLE = 'Opportunity Pet: Daily Opportunity Scout';
const LEGACY_SCOUT_TITLE = '机会宠物：每日真实需求侦察';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = value => typeof value === 'string' ? value.trim().slice(0, 6000) : '';
function publicUrl(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid source URL');
  url.hash = '';
  return url.href;
}
function sourceKey(value) {
  const url = new URL(publicUrl(value));
  // V2EX mirrors represent the same original topic.
  if ((url.hostname === 'v2ex.com' || url.hostname.endsWith('.v2ex.com')) && /^\/t\/\d+\/?$/.test(url.pathname)) {
    return `https://www.v2ex.com${url.pathname.replace(/\/$/, '')}`;
  }
  return url.href;
}
function date(value, now) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value) || !Number.isFinite(Date.parse(value)) || Date.parse(value) > now) {
    throw new Error('Invalid checked date');
  }
  return value;
}
function describe(value) {
  if (typeof value === 'string') return text(value);
  if (Array.isArray(value)) return value.map(describe).filter(Boolean).join('\n');
  if (value && typeof value === 'object') return Object.entries(value).map(([key, item]) => `${key}: ${describe(item)}`).join('\n');
  return '';
}
function normalizeBatch(document, { taskId, scheduleId, now = Date.now() }) {
  if (!document || !['success', 'partial', 'blocked'].includes(document.search_status) ||
      !Array.isArray(document.opportunities) || !Array.isArray(document.sources_checked) ||
      !Array.isArray(document.limitations) || document.opportunities.length > 100) throw new Error('Invalid scout document');
  const checkedAt = date(document.checked_at, now);
  if (document.search_status === 'blocked' && document.opportunities.length) throw new Error('Blocked batch contains leads');
  const seen = new Set();
  const opportunities = document.opportunities.map(item => {
    if (!item || !text(item.title) || !text(item.fit_rationale) || !text(item.suggested_deliverable) ||
        !text(item.status) || item.budget_evidence == null || item.risks == null) throw new Error('Incomplete lead');
    const sourceUrl = publicUrl(item.source_url);
    const key = sourceKey(sourceUrl);
    const observedAt = date(item.checked_at, now);
    if (seen.has(key)) return null;
    seen.add(key);
    const provenance = {
      sourceUrl, checkedAt: observedAt, publishedAt: text(item.published_at), status: text(item.status),
      budgetEvidence: item.budget_evidence, screeningIdentity: item.screening_identity || document.screening_identity || { agent_id: 'unknown', model_id: 'unknown' },
      taskId, scheduleId
    };
    return {
      id: `scout-${createHash('sha256').update(key).digest('hex').slice(0, 24)}`,
      title: text(item.title), type: 'Public demand', summary: text(item.fit_rationale),
      evidence: `${sourceUrl}\n${observedAt}\n${describe(item.budget_evidence)}`,
      risk: describe(item.risks), v1: text(item.suggested_deliverable),
      roles: [], interests: [], recommendedDirection: [text(item.suggested_deliverable)],
      routemapChecks: ['Recheck that the source is still open and confirm eligibility, scope and payment before proceeding.'],
      provenance, evidenceSources: [{ url: sourceUrl, observedAt }]
    };
  }).filter(Boolean);
  return { checkedAt, searchStatus: document.search_status, opportunities,
    limitations: document.limitations.map(describe), taskId, scheduleId };
}

function validCachedBatch(batch, scheduleId, now) {
  try {
    if (!batch || batch.scheduleId !== scheduleId || !UUID.test(batch.taskId) ||
        !['success', 'partial', 'blocked'].includes(batch.searchStatus) ||
        !Array.isArray(batch.opportunities) || !Array.isArray(batch.limitations)) return false;
    date(batch.checkedAt, now);
    return batch.opportunities.every(lead => {
      date(lead.provenance.checkedAt, now);
      publicUrl(lead.provenance.sourceUrl);
      return typeof lead.id === 'string' && typeof lead.title === 'string' &&
        Array.isArray(lead.evidenceSources) && lead.evidenceSources.every(source => {
          publicUrl(source.url);
          date(source.observedAt, now);
          return true;
        });
    });
  } catch { return false; }
}

function createMahScout({ userDataPath, run = runMahCli, now = Date.now, libraryPath = '' }) {
  let pending;
  let pendingKey;
  const root = path.join(userDataPath, 'mah-scout');
  function read(file) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }
  function save(file, value) {
    fs.mkdirSync(root, { recursive: true });
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(value), { mode: 0o600 });
    fs.renameSync(`${file}.tmp`, file);
  }
  function library(projectRoot) {
    const batches = [];
    try {
      const catalog = read(libraryPath);
      if (catalog?.version === 1) for (const entry of catalog.batches || []) {
        try { batches.push(normalizeBatch(entry.document, { ...entry, now: now() })); } catch { /* Ignore invalid imports. */ }
      }
    } catch { /* The library is optional. */ }
    const file = path.join(root, `${createHash('sha256').update(path.resolve(projectRoot || '.')).digest('hex')}.library.json`);
    const saved = read(file);
    for (const batch of saved?.batches || []) if (validCachedBatch(batch, batch.scheduleId, now())) batches.push(batch);
    const bySource = new Map();
    for (const batch of batches.sort((a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt))) {
      for (const lead of batch.opportunities) {
        const key = sourceKey(lead.provenance.sourceUrl);
        if (!bySource.has(key)) bySource.set(key, lead);
      }
    }
    return { state: 'library', connected: true, fromLibrary: true, opportunities: [...bySource.values()].slice(0, 100),
      limitations: ['Collected by daily scouting. Recheck source availability before proceeding.'] };
  }
  async function refresh({ cli, projectRoot, scheduleId: explicitId, initialTaskId, initialTaskSince, selectSchedule } = {}) {
    if (!projectRoot) return { state: 'unconfigured', connected: false, opportunities: [] };
    const file = path.join(root, `${createHash('sha256').update(path.resolve(projectRoot)).digest('hex')}.json`);
    const stored = read(file);
    let scheduleId = explicitId || stored?.scheduleId;
    let cached = stored?.scheduleId === scheduleId && validCachedBatch(stored?.batch, scheduleId, now()) ? stored.batch : null;
    const fallback = state => ({ state, connected: Boolean(scheduleId), cached: Boolean(cached), ...(cached || { opportunities: [] }) });
    if (initialTaskSince && cached && Date.parse(cached.checkedAt) < Date.parse(initialTaskSince)) cached = null;
    if (!cli) return fallback('unavailable');
    const scope = ['--cwd', projectRoot, '--format', 'json'];
    try {
      const list = await run(cli, ['task', 'schedule', 'list', ...scope]);
      if (list.ok !== true || !Array.isArray(list.schedules)) throw new Error('Schedule unavailable');
      if (selectSchedule) {
        const selected = await selectSchedule(list.schedules);
        if (selected) scheduleId = selected;
        if (scheduleId !== stored?.scheduleId) cached = null;
      }
      if (!scheduleId) {
        const matches = list.schedules.filter(item => [SCOUT_TITLE, LEGACY_SCOUT_TITLE].includes(item.title));
        if (!selectSchedule && matches.length === 1) scheduleId = matches[0].scheduled_task_id;
        if (!scheduleId) return { state: matches.length ? 'ambiguous' : 'no-schedule', connected: false, opportunities: [] };
      }
      if (!UUID.test(scheduleId)) throw new Error('Invalid schedule');
      const schedule = list.schedules.find(item => item.scheduled_task_id === scheduleId);
      if (!schedule) return { ...fallback('missing-schedule'), connected: true };
      // Persist identity before the first successful batch so offline errors never show examples.
      save(file, { scheduleId, batch: cached });
      const history = await run(cli, ['task', 'schedule', 'runs', '--id', scheduleId, ...scope]);
      if (!history.ok || !Array.isArray(history.runs)) throw new Error('History unavailable');
      const runs = history.runs.filter(item => item.status !== 'skipped' && (!initialTaskSince || Date.parse(item.scheduled_for || item.enqueued_at) >= Date.parse(initialTaskSince))).sort((a, b) =>
        Date.parse(b.scheduled_for || b.enqueued_at) - Date.parse(a.scheduled_for || a.enqueued_at));
      const latest = runs[0];
      let state = !latest ? 'waiting' : latest.status === 'completed' ? 'ready'
        : ['running', 'queued'].includes(latest.status) ? 'running' : 'failed';
      const complete = runs.find(item => item.status === 'completed');
      let firstReady = false;
      if (!complete && initialTaskId) {
        if (!UUID.test(initialTaskId)) throw new Error('Invalid first search');
        const first = await run(cli, ['task', 'show', initialTaskId, ...scope]);
        firstReady = first.ok === true && first.task?.task_id === initialTaskId && first.task.status === 'completed';
        state = firstReady && latest ? state : first.ok && first.task?.task_id === initialTaskId
          ? first.task.status === 'completed' ? 'ready'
            : ['waiting', 'queued', 'running', 'yielded'].includes(first.task.status) ? 'running' : 'failed'
          : first.error?.code === 'task_not_found' ? 'waiting' : 'unavailable';
      }
      if (!complete && !firstReady) return { ...fallback(state), connected: true, nextFireAt: schedule.next_fire_at, scheduleStatus: schedule.status };
      const taskId = complete?.scheduler_task_id || initialTaskId;
      if (!UUID.test(taskId)) throw new Error('Invalid task');
      let batch = cached;
      if (!batch || batch.taskId !== taskId) {
        const task = await run(cli, ['task', 'show', taskId, ...scope]);
        if (task.ok !== true || task.task?.task_id !== taskId || task.task.status !== 'completed') throw new Error('Task not complete');
        const result = await run(cli, ['task', 'context', taskId, '--read', 'artifacts/opportunities.json', ...scope]);
        if (result.ok === false || result.content_role !== 'user_document' || typeof result.content !== 'string') return { ...fallback('invalid-result'), connected: true };
        try { batch = normalizeBatch(JSON.parse(result.content), { taskId, scheduleId, now: now() }); }
        catch { return { ...fallback('invalid-result'), connected: true }; }
        save(file, { scheduleId, batch });
        if (libraryPath) {
          const archive = file.replace(/\.json$/, '.library.json');
          const prior = read(archive)?.batches || [];
          save(archive, { batches: [batch, ...prior.filter(item => item.taskId !== batch.taskId)].slice(0, 30) });
        }
      }
      return { state, connected: true, ...batch, cached: state !== 'ready',
        stale: now() - Date.parse(batch.checkedAt) > 36 * 3600000,
        nextFireAt: schedule.next_fire_at, scheduleStatus: schedule.status };
    } catch {
      return { ...fallback('unavailable'), connected: Boolean(scheduleId) };
    }
  }
  return {
    library,
    refresh(options = {}) {
      const key = `${options.projectRoot}\n${options.scheduleId || ''}\n${options.initialTaskId || ''}`;
      if (pending && pendingKey === key) return pending;
      pendingKey = key;
      const request = refresh(options);
      pending = request;
      request.finally(() => { if (pending === request) pending = null; });
      return request;
    }
  };
}

module.exports = { createMahScout, normalizeBatch, publicUrl, sourceKey, SCOUT_TITLE, LEGACY_SCOUT_TITLE };
