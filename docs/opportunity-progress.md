# Next-step guidance on opportunity cards

After Make this happen prepares a draft, the card shows **Next in MAH**. It updates from MAH readback while open (every 30 seconds) and through **Refresh progress**. **Open MAH** opens the application; the owner follows the location shown on the card. Daily search controls remain available under **Daily search settings**.

## Confirmed states, not a fixed sequence

| Observed state | Guidance |
| --- | --- |
| Draft prepared, no matching submission | Review/submit in MAH, or link an already submitted record. Do not submit again just because matching is uncertain. |
| Linked preparation task waiting/queued/running | View preparation in Workbench. No reviewable proposal is assumed. |
| An open input case references this task, requirement, plan or feature | Handle the related Needs Your Help item on Home. |
| Requirement pending review | Review in Home → Needs Your Help when its open review case is confirmed; otherwise use Requirements. |
| Proposal planning is invalid or approval is unavailable | Inspect the requirement before attempting approval. |
| Requirement approved, plans missing/unreadable | Inspect Requirements and Plans; approval is not treated as proof of available plans. |
| Approved plans confirmed, work not started | Review Plans; choose a manual run or Automatic Evolution in MAH. Check Implementation settings, timing and prerequisites. |
| Automatic Evolution on, work not started | Inspect plan timing/prerequisites; do not describe it as running. |
| Work in progress, blocked/stopped, delivered | Show the corresponding state and where to inspect progress, blockers or results. |
| Approved with no recorded implementation plans | Inspect the requirement outcome; some changes need no implementation work. |
| Read failure/offline | State that current progress is unavailable; show the last confirmation with its timestamp, not as a current instruction to approve or run work. |

## Linking the correct opportunity

A successful prefill records the project, opportunity, exact draft and handoff time locally. The reader automatically links a unique task only when its description contains that exact draft and its creation time is consistent with the handoff. It then uses MAH's canonical savedRequirement reference or the requirement trace ID to follow the proposal, including a reused existing requirement.

Titles, ordering and the project's newest requirement are never sufficient to establish identity. If the user substantially edits the MAH draft, the task is already archived before linking, or matching is ambiguous, **Link the MAH record** lets the owner choose a real task or requirement from that project. Linking changes only the pet's local association. Older saved drafts without a preparation receipt are recovered conservatively and do not count as confirmed prefill/submission.

## Authority boundary

The reader calls only official read interfaces: task list/show, requirement list, config show and help-case list. It never approves/rejects a requirement, starts implementation, toggles Automatic Evolution or patches automation settings. Those decisions and actions remain in MAH. A requirement being approved does not turn automation on; automation being on does not prove a particular plan is executing.

## Verification

`test-opportunity-progress.js` checks identity, pending-review cases, absent plans, manual/automatic settings, actual execution states, blocked/delivered/no-plan paths, reuse, explicit linking, restart, offline readback and the read-only command boundary. Electron tests check the displayed next step, source-text safety, linking controls, search settings, unavailable-state wording and stale asynchronous responses during pet-choice navigation.

A real read-only check against an isolated MAH project confirmed the response shapes for all four read interfaces and correctly reported submission unconfirmed for a local test draft receipt. That receipt was a fixture; no requirement, approval or implementation was created for the check. See `verification/opportunity-progress-live-2026-12-18.json`. The review/approval/plan transitions were verified with fixtures, not by making human decisions in a real project.

## Package and publication verification — 2026-12-21

- Implementation commit: `f493b5463fda862e632207a0f413855597617507`; release tag: `mah-v0.1.7`.
- Actions run `50267876066` completed package and publish successfully, including all checks, the universal Mac build and extraction verification.
- Local universal project ZIP and extracted app passed the portable-project verifier. The extracted app contains the guidance panel, IPC bridge and read-only progress reader. Local ZIP SHA-256: `03050f65a5ddccd52bd2c6a871018983727a8353163fe1cf32d6d04801f46a65`.
- GitHub latest-release readback on 2026-12-21 confirmed `mah-v0.1.7`, with both ZIP/checksum assets uploaded. The public ZIP is 533,409,318 bytes; SHA-256: `37f27000b90aa6173ddcd64fe197d0820463f5c78b3a81f0bd5b54d8a814370f`. The public checksum file matches the asset digest.
- The latest-download URL returned HTTP 200. This completes the final public-download check previously blocked by automatic approval review's usage limit; that earlier check had not executed.
- `node scripts/test-opportunity-progress.js` passed again on 2026-12-21. Actual human approvals and execution were not performed for verification; lifecycle transitions remain fixture-tested and MAH reads were separately verified live as described above.
