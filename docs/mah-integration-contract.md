# MAH Integration Contract

Opportunity Pet presents opportunities and prepares editable requirement drafts. MAH owns research schedules, proposal submission and subsequent work.

## Current user-facing launch contract

A pet shows an opportunity. **Make this happen** saves its context locally, opens the bound MAH project’s **Propose a New Requirement** form and fills its text. The user edits it or chooses **Submit Proposal**. The pet must not submit a task, requirement or proposal at this boundary.

On macOS, the native Accessibility adapter checks the selected project, opens the form, preserves nonmatching existing draft text, fills an empty form, reads back the exact text and verifies that Submit Proposal is enabled. The receipt acknowledges a prepared draft, never a submitted requirement. An application launch alone is insufficient. No invented `mah://` requirement route or unsupported query parameter is used.

If MAH is missing, the download page opens and the opportunity stays saved. Missing Accessibility permission, an unopened project, a conflicting draft and failed navigation remain retryable states. See [requirement handoff](requirement-handoff.md) for current behavior and verification.

The adapter API examples below are historical exploration and are not the current Make this happen implementation.

### Automatic launch on this Mac

The installed MAH entry schema has no autostart field and no MAH source checkout was found locally. The local integration therefore uses `scripts/mah-pet-bridge.swift`: a user-session `NSWorkspace.didLaunchApplicationNotification` listener for bundle ID `bot.mah.desktop`. It starts this managed project's pet when MAH launches; the listener also checks for an already-running MAH when it starts. It does not poll, create tasks, or restart a pet the user closes during the same MAH session. The pet's single-instance lock prevents duplicate windows.

`npm run mah:autostart -- enable` compiles and installs the bridge in `~/Library/Application Support/opportunity-pet/mah-autostart/` and registers `~/Library/LaunchAgents/com.tieguocoder.opportunitypet.mah-bridge.plist`. `status` checks the service; `disable` unloads it and retains the plist with a `.disabled` suffix. This setting is local to the current macOS user and bound component path; it is not a vendor MAH startup plugin, not a project-switch hook, and is not yet included in public desktop downloads. Moving the project requires re-enabling it from the new component path.

Verified 2026-10-16: quit both the pet and MAH, confirmed neither was running, then opened MAH alone. The pet reappeared with `fromMah=1`; the native bridge process was its direct parent. Existing automatic checks also passed.

The installed MAH 0.1.1896 parser rejects `mah://import/opportunity` and query parameters. Do not use that invented route as the default. Once a real opportunity import endpoint is supplied, set `OPPORTUNITY_PET_MAH_DEEP_LINK`; that explicit integration receives `source` and a base64url JSON `handoff` containing the idempotency key, opportunity and preferences. `OPPORTUNITY_PET_MAH_WEB_URL` is likewise only for a confirmed web import receiver, not the general website. `OPPORTUNITY_PET_MAH_DOWNLOAD_URL` overrides the download page if needed.

The repository does not guess unpublished MAH CLI commands. Until the production Skill and CLI are available, the app previews the same resource boundaries locally and labels every resource as non-live.

## Why the boundary is explicit

A single `createWorkflow(plan)` call would repeat the original clipboard problem in code: the pet would still hand one opaque plan to MAH and know nothing about the native resources underneath. The adapter therefore exposes the user intent in MAH-shaped operations.

## Adapter boundary

Set `OPPORTUNITY_PET_MAH_ADAPTER` to an absolute JavaScript module path. The module must export an adapter object, or a `createAdapter(context)` function returning one, with these methods:

```js
module.exports.createAdapter = ({ userDataPath }) => ({
  async getStatus() {
    return { connected: true, mode: 'production', label: 'MAH production' };
  },

  async registerProjectEntry({ key, title, launchSurfaces }) {
    // Register one MAH project entry shared by the MAH and desktop launch surfaces.
    return entry;
  },

  async createOpportunityRoutemap({ idempotencyKey, opportunity }) {
    // Create the native MAH project/routemap and its initial resources.
    return projectSnapshot;
  },

  async getProjectSnapshot(projectId) {
    // Read the native routemap, tasks, schedules, checkpoints, events, and result.
    return projectSnapshot;
  },

  async submitCheckpointDecision({ projectId, checkpointId, decision }) {
    // Send a publish/stop/resume decision back to MAH.
    return acknowledgement;
  }
});
```

The production adapter translates these operations into the official MAH formats. It must preserve the provided idempotency key so reopening the pet or retrying a slow request does not create a second routemap.

## Required project snapshot

```json
{
  "project": {
    "id": "mah-project-id",
    "entryId": "mah-entry-id",
    "isLive": true
  },
  "routemap": {
    "id": "mah-routemap-id",
    "status": "product_build",
    "statusLabel": "Building the first sellable package",
    "phases": [
      { "key": "accepted", "label": "Opportunity accepted", "state": "complete" },
      { "key": "product_build", "label": "Product tasks delegated", "state": "active" }
    ]
  },
  "tasks": [
    { "id": "mah-task-id", "kind": "build_product", "label": "Build the product package", "state": "active" }
  ],
  "schedules": [
    { "id": "mah-schedule-id", "kind": "store_monitor", "label": "Monitor the connected storefront", "state": "active" }
  ],
  "checkpoints": [
    { "id": "mah-checkpoint-id", "kind": "publish_approval", "label": "Approve publishing", "state": "waiting" }
  ],
  "events": [
    { "type": "task.started", "source": "mah", "taskId": "mah-task-id" }
  ],
  "result": {
    "isIllustrative": false,
    "presentation": {
      "title": "Weekend store result",
      "revenue": "$203",
      "customer": "Freelance Client Portal Kit",
      "stats": [["Orders", "7"], ["Refunds", "0"]],
      "ledger": [["Fri 8:10 PM", "Gumroad order", "+$29"]]
    }
  },
  "isLive": true
}
```

## Native resource mapping

| Opportunity Pet event | Native MAH resource |
| --- | --- |
| Open from MAH or desktop | Shared project entry |
| Owner accepts a lead | Project + routemap |
| Research/build/listing work | Delegated tasks |
| Daily opportunity search | Scheduled task |
| Store order and revenue check | Scheduled task |
| Publish/stop/resume decision | Approval checkpoint |
| Task progress or sale detected | Project event returned to the pet |
| Task failure | MAH retry, fallback, and agent routing |

The pet UI must not implement these reliability mechanisms itself. It invokes native MAH resources and presents their returned state in business language.

## Personal pet task navigation (2026-12-11)

The Create my pet in MAH button uses the existing idempotent pet-task receipt, then a macOS Accessibility helper shipped with Mac packages. The helper selects an already-open project by full path, waits for Workbench/task-list loading, selects the saved task and confirms the selected project plus exact Current task ID. Only that acknowledgement sets `taskOpened: true`. No MAH bundle/private state is changed and no follow-up or image-generation work is submitted. Missing permission, closed projects, changed UI and timeouts remain explicit retry states in the existing card. This adapter is specific to pet-task entry; it does not establish opportunity-roadmap import. A public MAH task-navigation receiver remains preferable when available.

## Daily scout result reader (2026-12-14)

The desktop reads the existing daily scout schedule using public CLI projections only. `src/mah-scout.js` owns selection, completed-run validation, user-document reads, source URL normalization and a project/schedule-scoped durable last-good batch. It never inspects Scheduler databases or mutates MAH state. The renderer refreshes at startup, every five minutes and on demand. A connected empty or blocked batch never falls back to example cards. Currently open and pending handoffs remain stable across refreshes; the next card uses the current batch. Evidence, producing Agent identity, original source and check date survive task handoff. Real leads do not expose sample revenue previews.

The existing managed-project binding is reused; standalone users can select their MAH project from the card. The unique exact daily-scout title can establish the first schedule binding; a saved UUID owns subsequent reads. Connect daily scout also allows explicit selection and replacement of an unavailable schedule. Missing/ambiguous schedules produce an actionable status. Explicit Refresh reads results only and never runs the paid scout again. Offline results are marked as cached with their original date. Cached data is local to the selected project and schedule.
